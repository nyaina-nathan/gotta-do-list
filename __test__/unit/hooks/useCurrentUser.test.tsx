// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserDto } from "@/types/auth.types";

import { useCurrentUser } from "@/hooks/useCurrentUser";

const user: UserDto = {
  id: "user-1",
  username: "Ada Lovelace",
  email: "ada@example.com",
  profile_picture_url: null,
};

function jsonResponse(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("useCurrentUser", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("loads the current user and stops loading", async () => {
    fetchMock.mockResolvedValue(jsonResponse(user));

    const { result } = renderHook(() => useCurrentUser());

    expect(result.current.userLoading).toBe(true);
    expect(result.current.user).toBeNull();
    await waitFor(() => expect(result.current.userLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/me");
    expect(result.current.user).toEqual(user);
  });

  it("leaves the user empty when the request is not ok", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Unauthorized" }, { ok: false, status: 401 }));

    const { result } = renderHook(() => useCurrentUser());

    await waitFor(() => expect(result.current.userLoading).toBe(false));
    expect(result.current.user).toBeNull();
  });

  it("leaves the user empty when the request rejects", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    const { result } = renderHook(() => useCurrentUser());

    await waitFor(() => expect(result.current.userLoading).toBe(false));
    expect(result.current.user).toBeNull();
  });

  it("ignores a response that arrives after unmount", async () => {
    let resolveRequest: (value: Response) => void = () => {};
    fetchMock.mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveRequest = resolve;
      })
    );
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { unmount } = renderHook(() => useCurrentUser());
    unmount();

    await act(async () => {
      resolveRequest(jsonResponse(user));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
