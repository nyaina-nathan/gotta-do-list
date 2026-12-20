// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TaskItem from "@/components/TaskItem";
import type { TaskDto } from "@/types/task.types";

const task: TaskDto = {
  id: "task-1",
  id_user: "user-1",
  title: "Write tests",
  deadline: "2099-01-02T15:04:00.000Z",
  is_done: false,
  id_project: null,
  project_title: null,
};

describe("TaskItem", () => {
  it("renders task details and calls toggle, edit, and delete callbacks", () => {
    const onToggle = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <TaskItem
        task={{ ...task, project_title: "Work" }}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    expect(screen.getByText("Write tests")).toBeInTheDocument();
    expect(screen.getByText("Work")).toBeInTheDocument();
    expect(screen.getByText("Jan 2, 03:04 PM")).toBeInTheDocument();
    expect(screen.queryByText("Overdue")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mark as complete" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit task" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete task" }));

    expect(onToggle).toHaveBeenCalledWith(expect.objectContaining({ id: "task-1", project_title: "Work" }));
    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: "task-1" }));
    expect(onDelete).toHaveBeenCalledWith("task-1");
  });

  it("marks overdue incomplete tasks with the overdue indicator", () => {
    render(
      <TaskItem
        task={{ ...task, deadline: "2000-01-01T00:00:00.000Z" }}
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText("Overdue")).toBeInTheDocument();
  });

  it("uses incomplete-task labelling and no overdue marker for completed tasks", () => {
    render(
      <TaskItem
        task={{ ...task, is_done: true, deadline: "2000-01-01T00:00:00.000Z", project_title: null }}
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByRole("button", { name: "Mark as incomplete" })).toBeInTheDocument();
    expect(screen.queryByText("Overdue")).not.toBeInTheDocument();
    expect(screen.queryByText("Work")).not.toBeInTheDocument();
  });
});
