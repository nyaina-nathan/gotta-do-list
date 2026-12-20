// @vitest-environment jsdom
import type { ComponentProps } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TaskModal from "@/components/TaskModal";
import type { FormData } from "@/hooks/useTaskModal";
import type { ProjectDto } from "@/types/project.types";

const projects: ProjectDto[] = [
  { id: "project-1", id_user: "user-1", title: "Work", isFavorite: false },
  { id: "project-2", id_user: "user-1", title: "Home", isFavorite: false },
];

const baseFormData: FormData = {
  title: "Write tests",
  deadline: "2026-01-02T15:04",
  id_project: "project-1",
};

function setup(overrides: Partial<ComponentProps<typeof TaskModal>> = {}) {
  const props: ComponentProps<typeof TaskModal> = {
    mode: "create",
    editTaskId: null,
    formData: baseFormData,
    formError: "",
    formLoading: false,
    projects,
    onFieldChange: vi.fn(),
    onSuccess: vi.fn(),
    onClose: vi.fn(),
    onError: vi.fn(),
    onLoadingChange: vi.fn(),
    ...overrides,
  };
  const view = render(<TaskModal {...props} />);
  return { ...view, props };
}

function response(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("TaskModal", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("renders create and edit titles, project options, and field change callbacks", () => {
    const { rerender, props } = setup();

    expect(screen.getByRole("heading", { name: "New task" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "No project" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Work" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Home" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Changed" } });
    fireEvent.change(screen.getByLabelText("Deadline"), { target: { value: "2026-02-03T10:30" } });
    fireEvent.change(screen.getByLabelText("Project"), { target: { value: "project-2" } });

    expect(props.onFieldChange).toHaveBeenNthCalledWith(1, "title", "Changed");
    expect(props.onFieldChange).toHaveBeenNthCalledWith(2, "deadline", "2026-02-03T10:30");
    expect(props.onFieldChange).toHaveBeenNthCalledWith(3, "id_project", "project-2");

    rerender(<TaskModal {...props} mode="edit" editTaskId="task-1" />);
    expect(screen.getByRole("heading", { name: "Edit task" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("shows the loading label and error alert from props", () => {
    setup({ formLoading: true, formError: "Something broke" });

    expect(screen.getByRole("alert")).toHaveTextContent("Something broke");
    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it("closes on backdrop click but not on dialog click", () => {
    const { props, container } = setup();
    const backdrop = container.firstElementChild as HTMLElement;

    fireEvent.click(screen.getByRole("heading", { name: "New task" }));
    expect(props.onClose).not.toHaveBeenCalled();

    fireEvent.click(backdrop);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ title: "   " }, "Title is required"],
    [{ deadline: "" }, "Deadline is required"],
    [{ deadline: "not-a-date" }, "Invalid deadline"],
  ])("validates form data before sending a request", (formData, message) => {
    const { props } = setup({ formData: { ...baseFormData, ...formData } });

    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    expect(props.onError).toHaveBeenLastCalledWith(message);
    expect(props.onLoadingChange).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates a task with a trimmed title and null project when no project is selected", async () => {
    const formData: FormData = {
      title: "  Write tests  ",
      deadline: "2026-01-02T15:04",
      id_project: "",
    };
    fetchMock.mockResolvedValue(response({ id: "task-1" }));
    const { props } = setup({ formData });

    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => expect(props.onSuccess).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Write tests",
        deadline: new Date("2026-01-02T15:04").toISOString(),
        id_project: null,
      }),
    });
    expect(props.onError).toHaveBeenCalledWith("");
    expect(vi.mocked(props.onLoadingChange).mock.calls).toEqual([[true], [false]]);
    expect(props.onClose).toHaveBeenCalled();
  });

  it("updates an existing task with PATCH and keeps the selected project", async () => {
    fetchMock.mockResolvedValue(response({ id: "task-1" }));
    const { props } = setup({ mode: "edit", editTaskId: "task-1" });

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(props.onSuccess).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith("/api/tasks/task-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Write tests",
        deadline: new Date("2026-01-02T15:04").toISOString(),
        id_project: "project-1",
      }),
    });
  });

  it("falls back to create when edit mode has no editTaskId", async () => {
    fetchMock.mockResolvedValue(response({}));
    setup({ mode: "edit", editTaskId: null });

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      "/api/tasks",
      expect.objectContaining({ method: "POST" })
    ));
  });

  it("surfaces the API message and resets loading when the request fails", async () => {
    fetchMock.mockResolvedValue(
      response({ message: "title is required" }, { ok: false, status: 400 })
    );
    const { props } = setup();

    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => expect(props.onError).toHaveBeenLastCalledWith("title is required"));
    expect(vi.mocked(props.onLoadingChange).mock.calls).toEqual([[true], [false]]);
    expect(props.onSuccess).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("uses a generic message when the error response has no JSON body", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: vi.fn().mockRejectedValue(new Error("bad json")),
    } as unknown as Response);
    const { props } = setup();

    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => expect(props.onError).toHaveBeenLastCalledWith("Something went wrong"));
  });

  it("reports a rejected fetch", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    const { props } = setup();

    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => expect(props.onError).toHaveBeenLastCalledWith("offline"));
    expect(vi.mocked(props.onLoadingChange).mock.calls).toEqual([[true], [false]]);
  });
});
