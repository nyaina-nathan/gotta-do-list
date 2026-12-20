import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";
import { cookies } from "next/headers";
import { AppError } from "@/libs/AppError";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_TTL_SECONDS,
  buildClearAuthCookies,
  buildClearRefreshCookie,
  buildClearSessionCookie,
  buildRefreshCookie,
  buildSessionCookie,
  createRefreshToken,
  getCurrentUserId,
  hashRefreshToken,
  signSession,
  verifySession,
} from "@/libs/auth";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

const SECRET = "unit-test-secret";

describe("auth lib", () => {
  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", SECRET);
    vi.stubEnv("NODE_ENV", "test");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  describe("session tokens", () => {
    it("signs and verifies a session with the expected subject, lifetime, and algorithm", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-02T15:00:00.000Z"));

      const token = await signSession("user-1");
      const payload = await verifySession(token);

      expect(payload.sub).toBe("user-1");
      expect(payload.iat).toBe(Math.floor(Date.now() / 1000));
      expect(payload.exp - payload.iat).toBe(ACCESS_TOKEN_TTL_SECONDS);
      expect(ACCESS_TOKEN_TTL_SECONDS).toBe(900);
      expect(JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString())).toEqual({
        alg: "HS256",
      });
    });

    it("rejects a token signed with a different secret", async () => {
      const token = await signSession("user-1");
      vi.stubEnv("JWT_SECRET", "a-different-secret");

      await expect(verifySession(token)).rejects.toThrow();
    });

    it("rejects an expired token", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-02T15:00:00.000Z"));
      const token = await signSession("user-1");
      vi.setSystemTime(new Date("2026-01-02T15:15:01.000Z"));

      await expect(verifySession(token)).rejects.toThrow();
    });

    it("rejects a verified payload without a string subject", async () => {
      const token = await new SignJWT({})
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("1m")
        .sign(new TextEncoder().encode(SECRET));

      await expect(verifySession(token)).rejects.toMatchObject({
        title: "Unauthorized",
        status: 401,
        origin: "auth",
        message: "Authentication required",
      });
    });

    it("throws an AppError when JWT_SECRET is not configured", async () => {
      vi.stubEnv("JWT_SECRET", "");

      await expect(signSession("user-1")).rejects.toMatchObject({
        title: "Internal Server Error",
        status: 500,
        origin: "auth",
        message: "JWT_SECRET is not configured",
      });
      await expect(verifySession("any-token")).rejects.toMatchObject({
        title: "Internal Server Error",
        status: 500,
        origin: "auth",
        message: "JWT_SECRET is not configured",
      });
    });
  });

  describe("cookies", () => {
    it("builds the session cookie without Secure outside production", () => {
      expect(buildSessionCookie("jwt")).toBe(
        "session=jwt; Path=/; HttpOnly; SameSite=Lax; Max-Age=900"
      );
    });

    it("builds the refresh cookie without Secure outside production", () => {
      expect(buildRefreshCookie("refresh")).toBe(
        "refresh_token=refresh; Path=/; HttpOnly; SameSite=Lax; Max-Age=259200"
      );
      expect(REFRESH_TOKEN_TTL_SECONDS).toBe(259_200);
    });

    it("adds Secure to auth cookies in production", () => {
      vi.stubEnv("NODE_ENV", "production");

      expect(buildSessionCookie("jwt")).toBe(
        "session=jwt; Path=/; HttpOnly; SameSite=Lax; Max-Age=900; Secure"
      );
      expect(buildRefreshCookie("refresh")).toBe(
        "refresh_token=refresh; Path=/; HttpOnly; SameSite=Lax; Max-Age=259200; Secure"
      );
    });

    it("builds minimal clearing cookies regardless of environment", () => {
      vi.stubEnv("NODE_ENV", "production");

      expect(buildClearSessionCookie()).toBe("session=; Path=/; HttpOnly; Max-Age=0");
      expect(buildClearRefreshCookie()).toBe("refresh_token=; Path=/; HttpOnly; Max-Age=0");
      expect(buildClearAuthCookies()).toEqual([
        "session=; Path=/; HttpOnly; Max-Age=0",
        "refresh_token=; Path=/; HttpOnly; Max-Age=0",
      ]);
      expect(REFRESH_COOKIE_NAME).toBe("refresh_token");
    });
  });

  describe("refresh token helpers", () => {
    it("hashes refresh tokens as lowercase SHA-256 hex", () => {
      expect(hashRefreshToken("token")).toBe(
        createHash("sha256").update("token").digest("hex")
      );
      expect(hashRefreshToken("token")).toMatch(/^[a-f0-9]{64}$/);
    });

    it("creates a random base64url token and its matching hash", () => {
      const a = createRefreshToken();
      const b = createRefreshToken();

      expect(a.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(a.hash).toBe(hashRefreshToken(a.token));
      expect(b.token).not.toBe(a.token);
    });
  });

  describe("getCurrentUserId", () => {
    it("returns the subject from the session cookie", async () => {
      const token = await signSession("user-1");
      vi.mocked(cookies).mockResolvedValue({
        get: (name: string) => (name === "session" ? { value: token } : undefined),
      } as Awaited<ReturnType<typeof cookies>>);

      await expect(getCurrentUserId()).resolves.toBe("user-1");
    });

    it("throws an auth error when no session cookie exists", async () => {
      vi.mocked(cookies).mockResolvedValue({
        get: () => undefined,
      } as unknown as Awaited<ReturnType<typeof cookies>>);

      await expect(getCurrentUserId()).rejects.toBeInstanceOf(AppError);
      await expect(getCurrentUserId()).rejects.toMatchObject({
        title: "Unauthorized",
        status: 401,
        origin: "auth",
        message: "Authentication required",
      });
    });
  });
});
