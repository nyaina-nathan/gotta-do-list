import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const auth = vi.hoisted(() => ({
  REFRESH_COOKIE_NAME: "refresh_token",
  verifySession: vi.fn(),
  buildClearSessionCookie: vi.fn(() => "session=; Path=/; HttpOnly; Max-Age=0"),
}));

vi.mock("@/libs/auth", () => auth);

import proxy from "@/proxy";

function request(path: string, cookie?: string) {
  return new NextRequest(`http://localhost${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

function nextRequestHeaders(response: Response) {
  return {
    cookie: response.headers.get("x-middleware-request-cookie"),
    userId: response.headers.get("x-middleware-request-x-user-id"),
  };
}

describe("proxy", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    auth.buildClearSessionCookie.mockReturnValue("session=; Path=/; HttpOnly; Max-Age=0");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("allows a request with a valid session and injects x-user-id", async () => {
    auth.verifySession.mockResolvedValue({ sub: "user-1" });

    const response = await proxy(request("/tasks", "session=good; theme=dark"));

    expect(response.status).toBe(200);
    expect(nextRequestHeaders(response).userId).toBe("user-1");
    expect(nextRequestHeaders(response).cookie).toBe("session=good; theme=dark");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("redirects an authenticated user away from /login", async () => {
    auth.verifySession.mockResolvedValue({ sub: "user-1" });

    const response = await proxy(request("/login", "session=good"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/");
  });

  it("leaves /login untouched for unauthenticated users", async () => {
    const response = await proxy(request("/login"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated users to /login without clearing absent cookies", async () => {
    const response = await proxy(request("/"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("clears an invalid session cookie when redirecting to /login", async () => {
    auth.verifySession.mockRejectedValue(new Error("expired"));

    const response = await proxy(request("/", "session=expired"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
    expect(response.headers.getSetCookie()).toEqual(["session=; Path=/; HttpOnly; Max-Age=0"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refreshes via /api/auth/refresh, merges cookies, forwards them, and sets response cookies", async () => {
    const responseHeaders = new Headers();
    responseHeaders.append("set-cookie", "session=new-jwt; Path=/; HttpOnly");
    responseHeaders.append("set-cookie", "refresh_token=new-refresh; Path=/; HttpOnly");
    fetchMock.mockResolvedValue(new Response(null, { status: 204, headers: responseHeaders }));
    auth.verifySession.mockResolvedValue({ sub: "user-1" });

    const response = await proxy(request("/tasks", "refresh_token=old-refresh; theme=dark"));

    expect(fetchMock).toHaveBeenCalledWith(new URL("http://localhost/api/auth/refresh"), {
      method: "POST",
      headers: { cookie: "refresh_token=old-refresh; theme=dark" },
      cache: "no-store",
    });
    expect(nextRequestHeaders(response).userId).toBe("user-1");
    expect(nextRequestHeaders(response).cookie).toBe(
      "theme=dark; session=new-jwt; refresh_token=new-refresh"
    );
    expect(response.headers.getSetCookie()).toEqual([
      "session=new-jwt; Path=/; HttpOnly",
      "refresh_token=new-refresh; Path=/; HttpOnly",
    ]);
  });

  it("redirects and clears a stale session when refresh returns a non-204 status", async () => {
    auth.verifySession.mockRejectedValue(new Error("expired"));
    fetchMock.mockResolvedValue(new Response("unauthorized", { status: 401 }));

    const response = await proxy(request("/", "session=stale; refresh_token=bad"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
    expect(response.headers.getSetCookie()).toEqual(["session=; Path=/; HttpOnly; Max-Age=0"]);
  });

  it("redirects when the refresh request throws", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    const response = await proxy(request("/", "refresh_token=some-token"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("redirects when a 204 refresh response does not include a new session cookie", async () => {
    const responseHeaders = new Headers();
    responseHeaders.append("set-cookie", "refresh_token=new-refresh; Path=/; HttpOnly");
    fetchMock.mockResolvedValue(new Response(null, { status: 204, headers: responseHeaders }));

    const response = await proxy(request("/", "refresh_token=old"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
  });

  it("redirects when the refreshed session cookie cannot be verified", async () => {
    const responseHeaders = new Headers();
    responseHeaders.append("set-cookie", "session=bad-jwt; Path=/; HttpOnly");
    fetchMock.mockResolvedValue(new Response(null, { status: 204, headers: responseHeaders }));
    auth.verifySession.mockRejectedValue(new Error("invalid"));

    const response = await proxy(request("/", "refresh_token=old"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("refreshes an expired session with a valid refresh token", async () => {
    const responseHeaders = new Headers();
    responseHeaders.append("set-cookie", "session=new-jwt; Path=/; HttpOnly");
    fetchMock.mockResolvedValue(new Response(null, { status: 204, headers: responseHeaders }));
    auth.verifySession
      .mockRejectedValueOnce(new Error("expired"))
      .mockResolvedValueOnce({ sub: "user-1" });

    const response = await proxy(request("/", "session=stale; refresh_token=old"));

    expect(response.status).toBe(200);
    expect(nextRequestHeaders(response).userId).toBe("user-1");
    expect(nextRequestHeaders(response).cookie).toBe("refresh_token=old; session=new-jwt");
  });
});
