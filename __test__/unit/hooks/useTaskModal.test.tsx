// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { TaskDto } from "@/types/task.types";

import { useTaskModal } from "@/hooks/useTaskModal";

const task: TaskDto = {
  id: "task-1",
  id_user: "user-1",
  title: "Write tests",
  deadline: "2026-01-02T15:04:00.000Z",
  is_done: false,
  id_project: "project-1",
  project_title: "Work",
};

describe("useTaskModal", () => {
  it("starts closed with an empty form", () => {
    const { result } = renderHook(() => useTaskModal());

    expect(result.current.modalMode).toBeNull();
    expect(result.current.editTaskId).toBeNull();
    expect(result.current.formData).toEqual({ title: "", deadline: "", id_project: "" });
    expect(result.current.formError).toBe("");
    expect(result.current.formLoading).toBe(false);
  });

  it("opens in create mode with the selected project or no project", () => {
    const { result } = renderHook(() => useTaskModal());

    act(() => result.current.openCreate("project-1"));
    expect(result.current.modalMode).toBe("create");
    expect(result.current.editTaskId).toBeNull();
    expect(result.current.formData).toEqual({ title: "", deadline: "", id_project: "project-1" });

    act(() => result.current.openCreate("none"));
    expect(result.current.formData.id_project).toBe("");

    act(() => result.current.openCreate(null));
    expect(result.current.formData.id_project).toBe("");
  });

  it("clears an existing error when opening create mode", () => {
    const { result } = renderHook(() => useTaskModal());

    act(() => result.current.setError("previous error"));
    act(() => result.current.openCreate(null));

    expect(result.current.formError).toBe("");
  });

  it("opens edit mode with the task values and local datetime", () => {
    const { result } = renderHook(() => useTaskModal());

    act(() => result.current.openEdit(task));

    expect(result.current.modalMode).toBe("edit");
    expect(result.current.editTaskId).toBe("task-1");
    expect(result.current.formData).toEqual({
      title: "Write tests",
      deadline: "2026-01-02T15:04",
      id_project: "project-1",
    });
    expect(result.current.formError).toBe("");
  });

  it("maps a task with no project to an empty select value", () => {
    const { result } = renderHook(() => useTaskModal());

    act(() => result.current.openEdit({ ...task, id_project: null }));

    expect(result.current.formData.id_project).toBe("");
  });

  it("updates fields, error, and loading independently", () => {
    const { result } = renderHook(() => useTaskModal());

    act(() => {
      result.current.updateField("title", "New title");
      result.current.updateField("id_project", "project-2");
      result.current.setError("Bad");
      result.current.setLoading(true);
    });

    expect(result.current.formData).toEqual({
      title: "New title",
      deadline: "",
      id_project: "project-2",
    });
    expect(result.current.formError).toBe("Bad");
    expect(result.current.formLoading).toBe(true);
  });

  it("closes the modal without clearing form data or the edit task id", () => {
    const { result } = renderHook(() => useTaskModal());
    act(() => result.current.openEdit(task));
    act(() => result.current.setError("Bad"));
    act(() => result.current.setLoading(true));

    act(() => result.current.close());

    expect(result.current.modalMode).toBeNull();
    expect(result.current.formError).toBe("");
    expect(result.current.formLoading).toBe(false);
    expect(result.current.editTaskId).toBe("task-1");
    expect(result.current.formData.title).toBe("Write tests");
  });
});
