// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ListDto } from "@/types/list.types";

import { useLists } from "@/hooks/useLists";

const lists: ListDto[] = [
  { id: "list-1", id_user: "user-1", title: "Work", isFavorite: false },
  { id: "list-2", id_user: "user-1", title: "Home", isFavorite: false },
];

function jsonResponse(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("useLists", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("loads lists with perPage=100 and stops loading", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: lists }));

    const { result } = renderHook(() => useLists(0));

    expect(result.current.listsLoading).toBe(true);
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith("/api/lists?perPage=100");
    expect(result.current.lists).toEqual(lists);
  });

  it("stops loading with an empty list when the request fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "nope" }, { ok: false, status: 500 }));

    const { result } = renderHook(() => useLists(0));

    await waitFor(() => expect(result.current.listsLoading).toBe(false));
    expect(result.current.lists).toEqual([]);
  });

  it("creates a list with a JSON POST and returns res.ok", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] })).mockResolvedValueOnce(jsonResponse({}, { status: 201 }));

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.createList("Work");
    });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/lists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Work" }),
    });
  });

  it("returns false when creating a list rejects", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] })).mockRejectedValueOnce(new Error("offline"));

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.createList("Work");
    });

    expect(ok).toBe(false);
  });

  it("renames a list locally on success", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: lists }))
      .mockResolvedValueOnce(jsonResponse({ ...lists[0], title: "Job" }));

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.renameList("list-1", "Job");
    });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/lists/list-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Job" }),
    });
    expect(result.current.lists).toEqual([
      { ...lists[0], title: "Job" },
      lists[1],
    ]);
  });

  it("leaves lists unchanged when rename fails or rejects", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: lists }))
      .mockResolvedValueOnce(jsonResponse({ message: "conflict" }, { ok: false, status: 409 }))
      .mockRejectedValueOnce(new Error("offline"));

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    await act(async () => {
      expect(await result.current.renameList("list-1", "Conflict")).toBe(false);
      expect(await result.current.renameList("list-1", "Offline")).toBe(false);
    });

    expect(result.current.lists).toEqual(lists);
  });

  it("deletes a list and returns res.ok without removing it locally", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: lists }))
      .mockResolvedValueOnce(jsonResponse({}, { status: 204 }));

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.deleteList("list-1");
    });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/lists/list-1", { method: "DELETE" });
    expect(result.current.lists).toEqual(lists);
  });

  it("returns false when delete rejects", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: lists })).mockRejectedValueOnce(new Error("offline"));

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.deleteList("list-1");
    });

    expect(ok).toBe(false);
  });

  it("pins a list with PATCH isFavorite and updates it locally", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: lists }))
      .mockResolvedValueOnce(jsonResponse({ ...lists[0], isFavorite: true }));

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    let outcome = { ok: false, error: "unset" };
    await act(async () => {
      outcome = await result.current.setFavorite("list-1", true);
    });

    expect(outcome).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenLastCalledWith("/api/lists/list-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: true }),
    });
    expect(result.current.lists).toEqual([
      { ...lists[0], isFavorite: true },
      lists[1],
    ]);
  });

  it("unpins a list with PATCH isFavorite false", async () => {
    const favorited = [{ ...lists[0], isFavorite: true }, lists[1]];
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: favorited }))
      .mockResolvedValueOnce(jsonResponse({ ...lists[0], isFavorite: false }));

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    await act(async () => {
      expect(await result.current.setFavorite("list-1", false)).toEqual({ ok: true });
    });

    expect(fetchMock).toHaveBeenLastCalledWith("/api/lists/list-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: false }),
    });
    expect(result.current.lists).toEqual(lists);
  });

  it("returns the API error message and keeps lists unchanged when pinning fails", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: lists }))
      .mockResolvedValueOnce(
        jsonResponse({ message: "You can pin at most 5 projects" }, { ok: false, status: 409 })
      );

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    let outcome = { ok: true, error: "unset" };
    await act(async () => {
      outcome = await result.current.setFavorite("list-1", true);
    });

    expect(outcome).toEqual({ ok: false, error: "You can pin at most 5 projects" });
    expect(result.current.lists).toEqual(lists);
  });

  it("falls back to a generic error when setFavorite fails without JSON or rejects", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: lists }))
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: vi.fn().mockRejectedValue(new Error("bad json")),
      } as unknown as Response)
      .mockRejectedValueOnce(new Error("offline"));

    const { result } = renderHook(() => useLists(0));
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    await act(async () => {
      expect(await result.current.setFavorite("list-1", true)).toEqual({
        ok: false,
        error: "Failed to update favorite",
      });
      expect(await result.current.setFavorite("list-1", true)).toEqual({
        ok: false,
        error: "Failed to update favorite",
      });
    });
    expect(result.current.lists).toEqual(lists);
  });

  it("refetches when refreshKey changes", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: [] }))
      .mockResolvedValueOnce(jsonResponse({ data: lists }));

    const { result, rerender } = renderHook(({ refreshKey }) => useLists(refreshKey), {
      initialProps: { refreshKey: 0 },
    });
    await waitFor(() => expect(result.current.listsLoading).toBe(false));

    rerender({ refreshKey: 1 });

    await waitFor(() => expect(result.current.lists).toEqual(lists));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
