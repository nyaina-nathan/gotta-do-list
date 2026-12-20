// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TaskDto, TaskListResult } from "@/types/task.types";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

import { useTasks } from "@/hooks/useTasks";

const task: TaskDto = {
  id: "task-1",
  id_user: "user-1",
  title: "Task",
  deadline: "2026-01-02T15:04:00.000Z",
  is_done: false,
  id_project: null,
  project_title: null,
};

const listResult: TaskListResult = {
  data: [task],
  meta: { page: 1, perPage: 20, total: 1, totalPage: 1 },
};

function jsonResponse(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("useTasks", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("loads tasks with the default query and stores data and meta", async () => {
    fetchMock.mockResolvedValue(jsonResponse(listResult));

    const { result } = renderHook(() =>
      useTasks({ page: 1, filter: "all", selectedProjectId: null, refreshKey: 0 })
    );

    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith("/api/tasks?page=1&perPage=20");
    expect(result.current.tasks).toEqual([task]);
    expect(result.current.meta).toEqual(listResult.meta);
    expect(result.current.error).toBe("");
  });

  it("uses a custom perPage when provided", async () => {
    fetchMock.mockResolvedValue(jsonResponse(listResult));

    renderHook(() =>
      useTasks({ page: 2, filter: "all", selectedProjectId: null, refreshKey: 0, perPage: 5 })
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/tasks?page=2&perPage=5")
    );
  });

  it("builds active, done, project, and page query parameters", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: [], meta: { page: 3, perPage: 20, total: 0, totalPage: 0 } }));

    const { rerender } = renderHook(
      ({ filter }) => useTasks({ page: 3, filter, selectedProjectId: "project-1", refreshKey: 0 }),
      { initialProps: { filter: "active" as "active" | "done" } }
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/tasks?page=3&perPage=20&is_done=false&id_project=project-1")
    );

    rerender({ filter: "done" });

    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith("/api/tasks?page=3&perPage=20&is_done=true&id_project=project-1")
    );
  });

  it("redirects to /login on 401 and leaves loading true", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, { ok: false, status: 401 }));

    const { result } = renderHook(() =>
      useTasks({ page: 1, filter: "all", selectedProjectId: null, refreshKey: 0 })
    );

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/login"));
    expect(result.current.loading).toBe(true);
    expect(result.current.tasks).toEqual([]);
    expect(result.current.error).toBe("");
  });

  it("uses the API error message when loading fails", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: "Failed to load tasks" }, { ok: false, status: 500 })
    );

    const { result } = renderHook(() =>
      useTasks({ page: 1, filter: "all", selectedProjectId: null, refreshKey: 0 })
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Failed to load tasks");
  });

  it("falls back to the default load error when the error response has no JSON", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: vi.fn().mockRejectedValue(new Error("not json")),
      } as unknown as Response)
      .mockResolvedValueOnce(jsonResponse(listResult));

    const { result, rerender } = renderHook(
      ({ refreshKey }) => useTasks({ page: 1, filter: "all", selectedProjectId: null, refreshKey }),
      { initialProps: { refreshKey: 0 } }
    );

    await waitFor(() => expect(result.current.error).toBe("Failed to load tasks"));

    rerender({ refreshKey: 1 });

    await waitFor(() => expect(result.current.tasks).toEqual([task]));
    expect(result.current.error).toBe("");
  });

  it("toggles a task optimistically and sends a PATCH", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(listResult))
      .mockResolvedValueOnce(jsonResponse({ ...task, is_done: true }));

    const { result } = renderHook(() =>
      useTasks({ page: 1, filter: "all", selectedProjectId: null, refreshKey: 0 })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.toggleTask(task);
    });

    expect(fetchMock).toHaveBeenLastCalledWith("/api/tasks/task-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_done: true }),
    });
    expect(result.current.tasks[0].is_done).toBe(true);
  });

  it("rolls back the optimistic toggle when the PATCH fails", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(listResult))
      .mockResolvedValueOnce(jsonResponse({ message: "nope" }, { ok: false, status: 500 }));

    const { result } = renderHook(() =>
      useTasks({ page: 1, filter: "all", selectedProjectId: null, refreshKey: 0 })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.toggleTask(task);
    });

    expect(result.current.tasks[0].is_done).toBe(false);
    expect(result.current.error).toBe("");
  });

  it("removes a task immediately when delete succeeds", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(listResult))
      .mockResolvedValueOnce(jsonResponse({}, { ok: false, status: 204 }));

    const { result } = renderHook(() =>
      useTasks({ page: 1, filter: "all", selectedProjectId: null, refreshKey: 0 })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    let deleted = false;
    await act(async () => {
      deleted = await result.current.deleteTask("task-1");
    });

    expect(deleted).toBe(true);
    expect(result.current.tasks).toEqual([]);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/tasks/task-1", { method: "DELETE" });
  });

  it("returns false on delete failure but does not restore the removed task", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(listResult))
      .mockResolvedValueOnce(jsonResponse({ message: "nope" }, { ok: false, status: 500 }));

    const { result } = renderHook(() =>
      useTasks({ page: 1, filter: "all", selectedProjectId: null, refreshKey: 0 })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    let deleted = true;
    await act(async () => {
      deleted = await result.current.deleteTask("task-1");
    });

    expect(deleted).toBe(false);
    expect(result.current.tasks).toEqual([]);
  });
});
