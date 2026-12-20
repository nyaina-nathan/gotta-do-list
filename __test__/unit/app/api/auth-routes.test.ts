import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookies } from "next/headers";
import { AppError } from "@/libs/AppError";

const service = vi.hoisted(() => ({
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  issueRefreshToken: vi.fn(),
  getUserById: vi.fn(),
  refreshSession: vi.fn(),
  revokeAllRefreshTokens: vi.fn(),
}));

const auth = vi.hoisted(() => ({
  REFRESH_COOKIE_NAME: "refresh_token",
  signSession: vi.fn(),
  buildSessionCookie: vi.fn((token: string) => `session=${token}; Path=/; HttpOnly`),
  buildRefreshCookie: vi.fn((token: string) => `refresh_token=${token}; Path=/; HttpOnly`),
  buildClearAuthCookies: vi.fn(() => ["session=; Max-Age=0", "refresh_token=; Max-Age=0"]),
  getCurrentUserId: vi.fn(),
}));

vi.mock("@/service/auth.service", () => service);
vi.mock("@/libs/auth", () => auth);
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

import { POST as registerPOST } from "@/app/api/auth/register/route";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { POST as logoutPOST } from "@/app/api/auth/logout/route";
import { GET as meGET } from "@/app/api/auth/me/route";
import { POST as refreshPOST } from "@/app/api/auth/refresh/route";

const user = {
  id: "user-1",
  username: "Alice",
  email: "alice@example.com",
  profile_picture_url: null,
};

function post(body: string, url = "http://localhost/api/auth/test") {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

function setCookies(response: Response): string[] {
  return response.headers.getSetCookie();
}

describe("auth routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.signSession.mockResolvedValue("jwt");
    auth.buildSessionCookie.mockImplementation(
      (token: string) => `session=${token}; Path=/; HttpOnly`
    );
    auth.buildRefreshCookie.mockImplementation(
      (token: string) => `refresh_token=${token}; Path=/; HttpOnly`
    );
    auth.getCurrentUserId.mockResolvedValue("user-1");
    vi.mocked(cookies).mockResolvedValue({
      get: () => undefined,
    } as unknown as Awaited<ReturnType<typeof cookies>>);
  });

  describe("POST /api/auth/register", () => {
    it("returns 201 with the user and auth cookies", async () => {
      service.registerUser.mockResolvedValue(user);
      service.issueRefreshToken.mockResolvedValue("refresh-token");

      const response = await registerPOST(
        post(JSON.stringify({ username: "Alice" }), "http://localhost/api/auth/register"),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(201);
      await expect(response.json()).resolves.toEqual(user);
      expect(service.registerUser).toHaveBeenCalledWith({ username: "Alice" });
      expect(service.issueRefreshToken).toHaveBeenCalledWith("user-1");
      expect(setCookies(response)).toEqual([
        "session=jwt; Path=/; HttpOnly",
        "refresh_token=refresh-token; Path=/; HttpOnly",
      ]);
    });

    it("returns 400 for invalid JSON before calling the service", async () => {
      const response = await registerPOST(post("{nope"), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({
        title: "Bad Request",
        status: 400,
        origin: "validation",
        message: "Invalid JSON body",
      });
      expect(service.registerUser).not.toHaveBeenCalled();
    });

    it("passes service errors through the error envelope", async () => {
      service.registerUser.mockRejectedValue(
        new AppError("Conflict", 409, "auth", "Email already registered")
      );

      const response = await registerPOST(post(JSON.stringify({})), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(409);
      await expect(response.json()).resolves.toMatchObject({
        title: "Conflict",
        status: 409,
        origin: "auth",
        message: "Email already registered",
      });
      expect(service.issueRefreshToken).not.toHaveBeenCalled();
    });
  });

  describe("POST /api/auth/login", () => {
    it("returns 200 with the user and auth cookies", async () => {
      service.loginUser.mockResolvedValue(user);
      service.issueRefreshToken.mockResolvedValue("refresh-token");

      const response = await loginPOST(post(JSON.stringify({ email: "a@b.co" })), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual(user);
      expect(service.loginUser).toHaveBeenCalledWith({ email: "a@b.co" });
      expect(setCookies(response)).toEqual([
        "session=jwt; Path=/; HttpOnly",
        "refresh_token=refresh-token; Path=/; HttpOnly",
      ]);
    });

    it("returns 400 for invalid JSON", async () => {
      const response = await loginPOST(post("not-json"), { params: Promise.resolve({}) });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({ message: "Invalid JSON body" });
    });

    it("propagates invalid-credential errors without setting cookies", async () => {
      service.loginUser.mockRejectedValue(
        new AppError("Unauthorized", 401, "auth", "Invalid email or password")
      );

      const response = await loginPOST(post(JSON.stringify({})), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(401);
      expect(setCookies(response)).toEqual([]);
    });
  });

  describe("POST /api/auth/logout", () => {
    it("revokes refresh tokens, clears both cookies, and returns 204", async () => {
      service.revokeAllRefreshTokens.mockResolvedValue(undefined);

      const response = await logoutPOST(new Request("http://localhost/api/auth/logout", {
        method: "POST",
      }), { params: Promise.resolve({}) });

      expect(response.status).toBe(204);
      expect(await response.text()).toBe("");
      expect(service.revokeAllRefreshTokens).toHaveBeenCalledWith("user-1");
      expect(setCookies(response)).toEqual(["session=; Max-Age=0", "refresh_token=; Max-Age=0"]);
    });

    it("returns 401 when there is no authenticated user", async () => {
      auth.getCurrentUserId.mockRejectedValue(
        new AppError("Unauthorized", 401, "auth", "Authentication required")
      );

      const response = await logoutPOST(new Request("http://localhost/api/auth/logout", {
        method: "POST",
      }), { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
      expect(service.revokeAllRefreshTokens).not.toHaveBeenCalled();
      expect(setCookies(response)).toEqual([]);
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns the current user", async () => {
      service.getUserById.mockResolvedValue(user);

      const response = await meGET(new Request("http://localhost/api/auth/me"), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual(user);
      expect(service.getUserById).toHaveBeenCalledWith("user-1");
    });

    it("returns 401 when unauthenticated", async () => {
      auth.getCurrentUserId.mockRejectedValue(
        new AppError("Unauthorized", 401, "auth", "Authentication required")
      );

      const response = await meGET(new Request("http://localhost/api/auth/me"), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(401);
      expect(service.getUserById).not.toHaveBeenCalled();
    });
  });

  describe("POST /api/auth/refresh", () => {
    function withRefreshCookie(value?: string) {
      vi.mocked(cookies).mockResolvedValue({
        get: (name: string) =>
          name === "refresh_token" && value !== undefined ? { value } : undefined,
      } as unknown as Awaited<ReturnType<typeof cookies>>);
    }

    it("issues a new session cookie without rotating a long-lived token", async () => {
      withRefreshCookie("raw-refresh");
      service.refreshSession.mockResolvedValue({ userId: "user-1" });

      const response = await refreshPOST(new Request("http://localhost/api/auth/refresh", {
        method: "POST",
      }), { params: Promise.resolve({}) });

      expect(response.status).toBe(204);
      expect(service.refreshSession).toHaveBeenCalledWith("raw-refresh");
      expect(auth.signSession).toHaveBeenCalledWith("user-1");
      expect(setCookies(response)).toEqual(["session=jwt; Path=/; HttpOnly"]);
    });

    it("sets a new refresh cookie when the session was rotated", async () => {
      withRefreshCookie("raw-refresh");
      service.refreshSession.mockResolvedValue({
        userId: "user-1",
        refreshToken: "rotated-refresh",
      });

      const response = await refreshPOST(new Request("http://localhost/api/auth/refresh", {
        method: "POST",
      }), { params: Promise.resolve({}) });

      expect(response.status).toBe(204);
      expect(setCookies(response)).toEqual([
        "session=jwt; Path=/; HttpOnly",
        "refresh_token=rotated-refresh; Path=/; HttpOnly",
      ]);
    });

    it("passes undefined when the refresh cookie is absent", async () => {
      service.refreshSession.mockResolvedValue({ userId: "user-1" });

      await refreshPOST(new Request("http://localhost/api/auth/refresh", {
        method: "POST",
      }), { params: Promise.resolve({}) });

      expect(service.refreshSession).toHaveBeenCalledWith(undefined);
    });

    it("clears both cookies and returns the original 401 error envelope", async () => {
      withRefreshCookie("bad-refresh");
      service.refreshSession.mockRejectedValue(
        new AppError("Unauthorized", 401, "auth", "Refresh token has expired")
      );

      const response = await refreshPOST(new Request("http://localhost/api/auth/refresh", {
        method: "POST",
      }), { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toEqual({
        title: "Unauthorized",
        status: 401,
        origin: "auth",
        message: "Refresh token has expired",
      });
      expect(setCookies(response)).toEqual(["session=; Max-Age=0", "refresh_token=; Max-Age=0"]);
      expect(auth.signSession).not.toHaveBeenCalled();
    });

    it("lets non-401 errors fall through to the generic 500 handler without clearing cookies", async () => {
      service.refreshSession.mockRejectedValue(new Error("database unavailable"));

      const response = await refreshPOST(new Request("http://localhost/api/auth/refresh", {
        method: "POST",
      }), { params: Promise.resolve({}) });

      expect(response.status).toBe(500);
      await expect(response.json()).resolves.toMatchObject({
        title: "Internal Server Error",
        origin: "server",
        message: "An unexpected error occurred",
      });
      expect(setCookies(response)).toEqual([]);
    });
  });
});
