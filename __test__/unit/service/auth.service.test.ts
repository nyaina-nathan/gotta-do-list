import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/libs/AppError";
import { hashRefreshToken, REFRESH_ROTATE_THRESHOLD_SECONDS, REFRESH_TOKEN_TTL_SECONDS } from "@/libs/auth";

const prismaMock = vi.hoisted(() => ({
  users: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  refresh_tokens: {
    create: vi.fn(),
    findUnique: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

const bcryptMock = vi.hoisted(() => ({
  hash: vi.fn(),
  compare: vi.fn(),
}));

vi.mock("@/libs/prisma", () => ({ prisma: prismaMock }));
vi.mock("bcryptjs", () => ({ default: bcryptMock }));

import {
  getUserById,
  issueRefreshToken,
  loginUser,
  refreshSession,
  registerUser,
  revokeAllRefreshTokens,
} from "@/service/auth.service";

const user = {
  id: "user-1",
  username: "Alice",
  email: "alice@example.com",
  profile_picture_url: "https://example.com/a.png",
  password_hash: "hashed-password",
};

const userDto = {
  id: "user-1",
  username: "Alice",
  email: "alice@example.com",
  profile_picture_url: "https://example.com/a.png",
};

async function expectAuthError(
  promise: Promise<unknown>,
  expected: { status: number; origin: string; message: string }
) {
  const error = await promise.catch((caught) => caught);
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject({
    status: expected.status,
    origin: expected.origin,
    message: expected.message,
  });
}

describe("auth.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(async (operations: Promise<unknown>[]) =>
      Promise.all(operations)
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("registerUser", () => {
    it.each([
      ["missing username", { email: "a@b.co", password: "password" }, "username is required"],
      ["blank username", { username: "   ", email: "a@b.co", password: "password" }, "username is required"],
      [
        "username longer than 255",
        { username: "a".repeat(256), email: "a@b.co", password: "password" },
        "username must be at most 255 characters",
      ],
      ["missing email", { username: "A", password: "password" }, "email is required"],
      [
        "email longer than 255",
        { username: "A", email: `${"a".repeat(251)}@b.co`, password: "password" },
        "email must be at most 255 characters",
      ],
      ["invalid email", { username: "A", email: "not-an-email", password: "password" }, "email is not valid"],
      ["missing password", { username: "A", email: "a@b.co" }, "password is required"],
      ["short password", { username: "A", email: "a@b.co", password: "1234567" }, "password must be at least 8 characters"],
      [
        "long password",
        { username: "A", email: "a@b.co", password: "a".repeat(73) },
        "password must be at most 72 characters",
      ],
    ])("rejects %s", async (_label, input, message) => {
      await expectAuthError(registerUser(input), { status: 400, origin: "validation", message });
      expect(prismaMock.users.findUnique).not.toHaveBeenCalled();
    });

    it("trims username, lowercases email, hashes the password, and returns a DTO", async () => {
      prismaMock.users.findUnique.mockResolvedValue(null);
      bcryptMock.hash.mockResolvedValue("hashed-password");
      prismaMock.users.create.mockResolvedValue(user);

      const result = await registerUser({
        username: "  Alice  ",
        email: "  ALICE@Example.COM ",
        password: "password",
        profile_picture_url: "https://example.com/a.png",
      });

      expect(prismaMock.users.findUnique).toHaveBeenCalledWith({
        where: { email: "alice@example.com" },
      });
      expect(bcryptMock.hash).toHaveBeenCalledWith("password", 10);
      expect(prismaMock.users.create).toHaveBeenCalledWith({
        data: {
          username: "Alice",
          email: "alice@example.com",
          password_hash: "hashed-password",
          profile_picture_url: "https://example.com/a.png",
        },
      });
      expect(result).toEqual(userDto);
      expect(result).not.toHaveProperty("password_hash");
    });

    it("omits an empty profile picture URL and stores null", async () => {
      prismaMock.users.findUnique.mockResolvedValue(null);
      bcryptMock.hash.mockResolvedValue("hashed-password");
      prismaMock.users.create.mockResolvedValue({ ...user, profile_picture_url: null });

      await registerUser({
        username: "Alice",
        email: "alice@example.com",
        password: "password",
        profile_picture_url: "",
      });

      expect(prismaMock.users.create).toHaveBeenCalledWith({
        data: {
          username: "Alice",
          email: "alice@example.com",
          password_hash: "hashed-password",
          profile_picture_url: null,
        },
      });
    });

    it("ignores non-string profile picture URLs", async () => {
      prismaMock.users.findUnique.mockResolvedValue(null);
      bcryptMock.hash.mockResolvedValue("hashed-password");
      prismaMock.users.create.mockResolvedValue({ ...user, profile_picture_url: null });

      await registerUser({
        username: "Alice",
        email: "alice@example.com",
        password: "password",
        profile_picture_url: 123,
      });

      expect(prismaMock.users.create.mock.calls[0][0].data.profile_picture_url).toBeNull();
    });

    it("rejects an already registered email before hashing the password", async () => {
      prismaMock.users.findUnique.mockResolvedValue(user);

      await expectAuthError(registerUser({
        username: "Alice",
        email: "alice@example.com",
        password: "password",
      }), {
        status: 409,
        origin: "auth",
        message: "Email already registered",
      });

      expect(bcryptMock.hash).not.toHaveBeenCalled();
      expect(prismaMock.users.create).not.toHaveBeenCalled();
    });
  });

  describe("loginUser", () => {
    it.each([
      ["missing email", { password: "password" }, "email is required"],
      ["invalid email", { email: "nope", password: "password" }, "email is not valid"],
      ["missing password", { email: "a@b.co" }, "password is required"],
    ])("rejects %s", async (_label, input, message) => {
      await expectAuthError(loginUser(input), { status: 400, origin: "validation", message });
    });

    it("normalizes email, compares the password, and returns a DTO", async () => {
      prismaMock.users.findUnique.mockResolvedValue(user);
      bcryptMock.compare.mockResolvedValue(true);

      const result = await loginUser({ email: "  ALICE@Example.COM ", password: "password" });

      expect(prismaMock.users.findUnique).toHaveBeenCalledWith({
        where: { email: "alice@example.com" },
      });
      expect(bcryptMock.compare).toHaveBeenCalledWith("password", "hashed-password");
      expect(result).toEqual(userDto);
    });

    it("returns the same unauthorized error for unknown email and wrong password", async () => {
      prismaMock.users.findUnique.mockResolvedValue(null);
      await expectAuthError(loginUser({ email: "a@b.co", password: "password" }), {
        status: 401,
        origin: "auth",
        message: "Invalid email or password",
      });

      prismaMock.users.findUnique.mockResolvedValue(user);
      bcryptMock.compare.mockResolvedValue(false);
      await expectAuthError(loginUser({ email: "a@b.co", password: "wrong" }), {
        status: 401,
        origin: "auth",
        message: "Invalid email or password",
      });
    });
  });

  describe("getUserById", () => {
    it("returns a DTO for an existing user", async () => {
      prismaMock.users.findUnique.mockResolvedValue(user);

      await expect(getUserById("user-1")).resolves.toEqual(userDto);
      expect(prismaMock.users.findUnique).toHaveBeenCalledWith({ where: { id: "user-1" } });
    });

    it("throws unauthorized for a missing user", async () => {
      prismaMock.users.findUnique.mockResolvedValue(null);

      await expectAuthError(getUserById("missing"), {
        status: 401,
        origin: "auth",
        message: "Authentication required",
      });
    });
  });

  describe("issueRefreshToken", () => {
    it("stores the token hash with a three-day expiry and returns the raw token", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-02T15:00:00.000Z"));
      prismaMock.refresh_tokens.create.mockResolvedValue({});

      const token = await issueRefreshToken("user-1");

      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(prismaMock.refresh_tokens.create).toHaveBeenCalledWith({
        data: {
          id_user: "user-1",
          token_hash: hashRefreshToken(token),
          expires_at: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
        },
      });
    });
  });

  describe("refreshSession", () => {
    const now = new Date("2026-01-02T15:00:00.000Z");

    function storedToken(overrides: Record<string, unknown> = {}) {
      return {
        id: "rt-1",
        id_user: "user-1",
        token_hash: hashRefreshToken("raw-token"),
        expires_at: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
        revoked_at: null,
        created_at: now,
        ...overrides,
      };
    }

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(now);
    });

    it("requires a raw refresh token", async () => {
      await expectAuthError(refreshSession(undefined), {
        status: 401,
        origin: "auth",
        message: "Refresh token is required",
      });
      await expectAuthError(refreshSession(""), {
        status: 401,
        origin: "auth",
        message: "Refresh token is required",
      });
      expect(prismaMock.refresh_tokens.findUnique).not.toHaveBeenCalled();
    });

    it("rejects an unknown token", async () => {
      prismaMock.refresh_tokens.findUnique.mockResolvedValue(null);

      await expectAuthError(refreshSession("raw-token"), {
        status: 401,
        origin: "auth",
        message: "Invalid refresh token",
      });
      expect(prismaMock.refresh_tokens.findUnique).toHaveBeenCalledWith({
        where: { token_hash: hashRefreshToken("raw-token") },
      });
    });

    it("deletes a revoked token and rejects it", async () => {
      prismaMock.refresh_tokens.findUnique.mockResolvedValue(
        storedToken({ revoked_at: now })
      );
      prismaMock.refresh_tokens.delete.mockResolvedValue({});

      await expectAuthError(refreshSession("raw-token"), {
        status: 401,
        origin: "auth",
        message: "Refresh token has been revoked",
      });
      expect(prismaMock.refresh_tokens.delete).toHaveBeenCalledWith({ where: { id: "rt-1" } });
    });

    it("deletes an expired token, including one expiring exactly now", async () => {
      prismaMock.refresh_tokens.findUnique.mockResolvedValue(
        storedToken({ expires_at: now })
      );
      prismaMock.refresh_tokens.delete.mockResolvedValue({});

      await expectAuthError(refreshSession("raw-token"), {
        status: 401,
        origin: "auth",
        message: "Refresh token has expired",
      });
      expect(prismaMock.refresh_tokens.delete).toHaveBeenCalledWith({ where: { id: "rt-1" } });
    });

    it("reuses the token when at least 24 hours remain", async () => {
      prismaMock.refresh_tokens.findUnique.mockResolvedValue(
        storedToken({
          expires_at: new Date(now.getTime() + REFRESH_ROTATE_THRESHOLD_SECONDS * 1000),
        })
      );

      await expect(refreshSession("raw-token")).resolves.toEqual({ userId: "user-1" });
      expect(prismaMock.refresh_tokens.delete).not.toHaveBeenCalled();
      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it("rotates the token when less than 24 hours remain", async () => {
      prismaMock.refresh_tokens.findUnique.mockResolvedValue(
        storedToken({
          expires_at: new Date(now.getTime() + REFRESH_ROTATE_THRESHOLD_SECONDS * 1000 - 1),
        })
      );
      prismaMock.refresh_tokens.delete.mockResolvedValue({});
      prismaMock.refresh_tokens.create.mockResolvedValue({});

      const result = await refreshSession("raw-token");

      expect(result.userId).toBe("user-1");
      expect(result.refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
      expect(prismaMock.refresh_tokens.delete).toHaveBeenCalledWith({ where: { id: "rt-1" } });
      expect(prismaMock.refresh_tokens.create).toHaveBeenCalledWith({
        data: {
          id_user: "user-1",
          token_hash: hashRefreshToken(result.refreshToken!),
          expires_at: new Date(now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000),
        },
      });
    });
  });

  it("revokeAllRefreshTokens deletes every token for the user", async () => {
    prismaMock.refresh_tokens.deleteMany.mockResolvedValue({ count: 2 });

    await revokeAllRefreshTokens("user-1");

    expect(prismaMock.refresh_tokens.deleteMany).toHaveBeenCalledWith({
      where: { id_user: "user-1" },
    });
  });
});
