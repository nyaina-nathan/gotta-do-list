import { afterAll, describe, expect, it } from "vitest";
import {
  getUserById,
  issueRefreshToken,
  loginUser,
  refreshSession,
  registerUser,
  revokeAllRefreshTokens,
} from "@/service/auth.service";
import { REFRESH_TOKEN_TTL_SECONDS, hashRefreshToken } from "@/libs/auth";
import { createProject, createTask, createUser, prisma, uniqueEmail } from "./support/db";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("auth.service with PostgreSQL", () => {
  describe("registration and login", () => {
    it("persists a normalized user, hashes the password, and can log in", async () => {
      const email = uniqueEmail("register");

      const registered = await registerUser({
        username: "  Alice  ",
        email: `  ${email.toUpperCase()}  `,
        password: "correct-horse",
        profile_picture_url: "https://example.com/a.png",
      });

      expect(registered).toMatchObject({
        username: "Alice",
        email,
        profile_picture_url: "https://example.com/a.png",
      });
      expect(registered).not.toHaveProperty("password_hash");

      const stored = await prisma.users.findUniqueOrThrow({ where: { id: registered.id } });
      expect(stored.password_hash).not.toBe("correct-horse");
      expect(stored.password_hash).toMatch(/^\$2[aby]\$\d{2}\$/);
      expect(stored.password_hash).toHaveLength(60);
      expect(stored.email).toBe(email);

      const loggedIn = await loginUser({ email: email.toUpperCase(), password: "correct-horse" });
      expect(loggedIn).toEqual(registered);
    });

    it("stores null when no profile picture is provided", async () => {
      const user = await registerUser({
        username: "Bob",
        email: uniqueEmail("no-picture"),
        password: "password123",
      });

      expect(user.profile_picture_url).toBeNull();
    });

    it("rejects duplicate email addresses after normalization", async () => {
      const email = uniqueEmail("duplicate");
      await registerUser({ username: "Alice", email, password: "password123" });

      await expect(
        registerUser({ username: "Other", email: ` ${email.toUpperCase()} `, password: "password456" })
      ).rejects.toMatchObject({
        status: 409,
        origin: "auth",
        message: "Email already registered",
      });

      const count = await prisma.users.count({ where: { email } });
      expect(count).toBe(1);
    });

    it("rejects a wrong password and an unknown email with the same error", async () => {
      const email = uniqueEmail("login");
      await registerUser({ username: "Alice", email, password: "password123" });

      await expect(loginUser({ email, password: "wrong-password" })).rejects.toMatchObject({
        status: 401,
        origin: "auth",
        message: "Invalid email or password",
      });
      await expect(loginUser({ email: uniqueEmail("missing"), password: "password123" })).rejects.toMatchObject({
        status: 401,
        origin: "auth",
        message: "Invalid email or password",
      });
    });

    it("returns the user by id and rejects an unknown id", async () => {
      const user = await createUser({ username: "Lookup" });

      await expect(getUserById(user.id)).resolves.toEqual({
        id: user.id,
        username: "Lookup",
        email: user.email,
        profile_picture_url: user.profile_picture_url,
      });
      await expect(getUserById(crypto.randomUUID())).rejects.toMatchObject({
        status: 401,
        origin: "auth",
        message: "Authentication required",
      });
    });
  });

  describe("refresh token lifecycle", () => {
    it("stores the hash, not the raw token, with a three-day expiry", async () => {
      const user = await createUser();
      const before = Date.now();
      const token = await issueRefreshToken(user.id);
      const after = Date.now();

      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      const row = await prisma.refresh_tokens.findUniqueOrThrow({
        where: { token_hash: hashRefreshToken(token) },
      });

      expect(row.id_user).toBe(user.id);
      expect(row.revoked_at).toBeNull();
      expect(row.expires_at.getTime()).toBeGreaterThanOrEqual(before + REFRESH_TOKEN_TTL_SECONDS * 1000);
      expect(row.expires_at.getTime()).toBeLessThanOrEqual(after + REFRESH_TOKEN_TTL_SECONDS * 1000);
    });

    it("rejects a token that is not in the database", async () => {
      await expect(refreshSession("never-issued")).rejects.toMatchObject({
        status: 401,
        origin: "auth",
        message: "Invalid refresh token",
      });
    });

    it("reuses a token with at least 24 hours remaining and does not add another row", async () => {
      const user = await createUser();
      const token = await issueRefreshToken(user.id);

      await expect(refreshSession(token)).resolves.toEqual({ userId: user.id });

      const rows = await prisma.refresh_tokens.findMany({ where: { id_user: user.id } });
      expect(rows).toHaveLength(1);
      expect(rows[0].token_hash).toBe(hashRefreshToken(token));
    });

    it("rotates a token under 24 hours remaining in a single delete-and-create transaction", async () => {
      const user = await createUser();
      const oldToken = await issueRefreshToken(user.id);
      await prisma.refresh_tokens.update({
        where: { token_hash: hashRefreshToken(oldToken) },
        data: { expires_at: new Date(Date.now() + 23 * 60 * 60 * 1000) },
      });
      const beforeRotation = Date.now();

      const result = await refreshSession(oldToken);

      expect(result.userId).toBe(user.id);
      expect(result.refreshToken).toBeDefined();
      expect(result.refreshToken).not.toBe(oldToken);

      const rows = await prisma.refresh_tokens.findMany({ where: { id_user: user.id } });
      expect(rows).toHaveLength(1);
      expect(rows[0].token_hash).toBe(hashRefreshToken(result.refreshToken!));
      expect(rows[0].token_hash).not.toBe(hashRefreshToken(oldToken));
      expect(rows[0].expires_at.getTime()).toBeGreaterThan(
        beforeRotation + REFRESH_TOKEN_TTL_SECONDS * 1000
      );

      await expect(refreshSession(oldToken)).rejects.toMatchObject({
        status: 401,
        message: "Invalid refresh token",
      });
      await expect(refreshSession(result.refreshToken)).resolves.toEqual({ userId: user.id });
    });

    it("deletes and rejects a revoked token", async () => {
      const user = await createUser();
      const token = await issueRefreshToken(user.id);
      await prisma.refresh_tokens.update({
        where: { token_hash: hashRefreshToken(token) },
        data: { revoked_at: new Date() },
      });

      await expect(refreshSession(token)).rejects.toMatchObject({
        status: 401,
        origin: "auth",
        message: "Refresh token has been revoked",
      });
      await expect(
        prisma.refresh_tokens.findUnique({ where: { token_hash: hashRefreshToken(token) } })
      ).resolves.toBeNull();
    });

    it("deletes and rejects an expired token", async () => {
      const user = await createUser();
      const token = await issueRefreshToken(user.id);
      await prisma.refresh_tokens.update({
        where: { token_hash: hashRefreshToken(token) },
        data: { expires_at: new Date(Date.now() - 1000) },
      });

      await expect(refreshSession(token)).rejects.toMatchObject({
        status: 401,
        origin: "auth",
        message: "Refresh token has expired",
      });
      await expect(
        prisma.refresh_tokens.findUnique({ where: { token_hash: hashRefreshToken(token) } })
      ).resolves.toBeNull();
    });

    it("revokes every token for one user without touching another user's tokens", async () => {
      const user = await createUser();
      const other = await createUser();
      await issueRefreshToken(user.id);
      await issueRefreshToken(user.id);
      const otherToken = await issueRefreshToken(other.id);

      await revokeAllRefreshTokens(user.id);

      expect(await prisma.refresh_tokens.count({ where: { id_user: user.id } })).toBe(0);
      expect(
        await prisma.refresh_tokens.findUnique({ where: { token_hash: hashRefreshToken(otherToken) } })
      ).not.toBeNull();
    });
  });

  it("cascades projects, tasks, and refresh tokens when a user is deleted", async () => {
    const user = await createUser();
    const project = await createProject(user.id);
    await createTask(user.id, { id_project: project.id });
    await issueRefreshToken(user.id);

    await prisma.users.delete({ where: { id: user.id } });

    expect(await prisma.projects.count({ where: { id_user: user.id } })).toBe(0);
    expect(await prisma.tasks.count({ where: { id_user: user.id } })).toBe(0);
    expect(await prisma.refresh_tokens.count({ where: { id_user: user.id } })).toBe(0);
  });
});
