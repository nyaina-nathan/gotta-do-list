// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectDto, SetFavoriteResult } from "@/types/project.types";

import { useProjects } from "@/hooks/useProjects";

const projects: ProjectDto[] = [
  { id: "project-1", id_user: "user-1", title: "Work", isFavorite: false },
  { id: "project-2", id_user: "user-1", title: "Home", isFavorite: false },
];

function jsonResponse(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("useProjects", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("loads projects with perPage=100 and stops loading", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: projects }));

    const { result } = renderHook(() => useProjects(0));

    expect(result.current.projectsLoading).toBe(true);
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith("/api/projects?perPage=100");
    expect(result.current.projects).toEqual(projects);
  });

  it("stops loading with no projects when the request fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "nope" }, { ok: false, status: 500 }));

    const { result } = renderHook(() => useProjects(0));

    await waitFor(() => expect(result.current.projectsLoading).toBe(false));
    expect(result.current.projects).toEqual([]);
  });

  it("creates a project with a JSON POST and returns res.ok", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] })).mockResolvedValueOnce(jsonResponse({}, { status: 201 }));

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.createProject("Work");
    });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Work" }),
    });
  });

  it("returns false when creating a project rejects", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] })).mockRejectedValueOnce(new Error("offline"));

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.createProject("Work");
    });

    expect(ok).toBe(false);
  });

  it("renames a project locally on success", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: projects }))
      .mockResolvedValueOnce(jsonResponse({ ...projects[0], title: "Job" }));

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.renameProject("project-1", "Job");
    });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/projects/project-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Job" }),
    });
    expect(result.current.projects).toEqual([
      { ...projects[0], title: "Job" },
      projects[1],
    ]);
  });

  it("leaves projects unchanged when rename fails or rejects", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: projects }))
      .mockResolvedValueOnce(jsonResponse({ message: "conflict" }, { ok: false, status: 409 }))
      .mockRejectedValueOnce(new Error("offline"));

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    await act(async () => {
      expect(await result.current.renameProject("project-1", "Conflict")).toBe(false);
      expect(await result.current.renameProject("project-1", "Offline")).toBe(false);
    });

    expect(result.current.projects).toEqual(projects);
  });

  it("deletes a project and returns res.ok without removing it locally", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: projects }))
      .mockResolvedValueOnce(jsonResponse({}, { status: 204 }));

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.deleteProject("project-1");
    });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/projects/project-1", { method: "DELETE" });
    expect(result.current.projects).toEqual(projects);
  });

  it("returns false when delete rejects", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: projects })).mockRejectedValueOnce(new Error("offline"));

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.deleteProject("project-1");
    });

    expect(ok).toBe(false);
  });

  it("pins a project with PATCH isFavorite and updates it locally", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: projects }))
      .mockResolvedValueOnce(jsonResponse({ ...projects[0], isFavorite: true }));

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    let outcome: SetFavoriteResult = { ok: false, error: "unset" };
    await act(async () => {
      outcome = await result.current.setFavorite("project-1", true);
    });

    expect(outcome).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenLastCalledWith("/api/projects/project-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: true }),
    });
    expect(result.current.projects).toEqual([
      { ...projects[0], isFavorite: true },
      projects[1],
    ]);
  });

  it("unpins a project with PATCH isFavorite false", async () => {
    const favorited = [{ ...projects[0], isFavorite: true }, projects[1]];
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: favorited }))
      .mockResolvedValueOnce(jsonResponse({ ...projects[0], isFavorite: false }));

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    await act(async () => {
      expect(await result.current.setFavorite("project-1", false)).toEqual({ ok: true });
    });

    expect(fetchMock).toHaveBeenLastCalledWith("/api/projects/project-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: false }),
    });
    expect(result.current.projects).toEqual(projects);
  });

  it("returns the API error message and keeps projects unchanged when pinning fails", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: projects }))
      .mockResolvedValueOnce(
        jsonResponse({ message: "You can pin at most 5 projects" }, { ok: false, status: 409 })
      );

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    let outcome: SetFavoriteResult = { ok: true, error: "unset" };
    await act(async () => {
      outcome = await result.current.setFavorite("project-1", true);
    });

    expect(outcome).toEqual({ ok: false, error: "You can pin at most 5 projects" });
    expect(result.current.projects).toEqual(projects);
  });

  it("falls back to a generic error when setFavorite fails without JSON or rejects", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: projects }))
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: vi.fn().mockRejectedValue(new Error("bad json")),
      } as unknown as Response)
      .mockRejectedValueOnce(new Error("offline"));

    const { result } = renderHook(() => useProjects(0));
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    await act(async () => {
      expect(await result.current.setFavorite("project-1", true)).toEqual({
        ok: false,
        error: "Failed to update favorite",
      });
      expect(await result.current.setFavorite("project-1", true)).toEqual({
        ok: false,
        error: "Failed to update favorite",
      });
    });
    expect(result.current.projects).toEqual(projects);
  });

  it("refetches when refreshKey changes", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: [] }))
      .mockResolvedValueOnce(jsonResponse({ data: projects }));

    const { result, rerender } = renderHook(({ refreshKey }) => useProjects(refreshKey), {
      initialProps: { refreshKey: 0 },
    });
    await waitFor(() => expect(result.current.projectsLoading).toBe(false));

    rerender({ refreshKey: 1 });

    await waitFor(() => expect(result.current.projects).toEqual(projects));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
