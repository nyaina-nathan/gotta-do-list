// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TaskList from "@/components/TaskList";
import type { TaskDto, TaskListMeta } from "@/types/task.types";

const task: TaskDto = {
  id: "task-1",
  id_user: "user-1",
  title: "Write tests",
  deadline: "2099-01-02T15:04:00.000Z",
  is_done: false,
  id_project: null,
  project_title: null,
};

const meta: TaskListMeta = { page: 1, perPage: 20, total: 1, totalPage: 1 };

function props(overrides: Record<string, unknown> = {}) {
  return {
    tasks: [task],
    meta,
    loading: false,
    page: 1,
    onToggle: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onCreateTask: vi.fn(),
    onPageChange: vi.fn(),
    ...overrides,
  };
}

describe("TaskList", () => {
  it("shows skeletons without an empty state while loading", () => {
    render(<TaskList {...props({ tasks: [], loading: true })} />);

    expect(screen.queryByText("No tasks yet")).not.toBeInTheDocument();
    expect(screen.queryByText("Write tests")).not.toBeInTheDocument();
  });

  it("shows the empty state and triggers task creation when there are no tasks", () => {
    const p = props({ tasks: [] });
    render(<TaskList {...p} />);

    expect(screen.getByText("No tasks yet")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "New task" }));
    expect(p.onCreateTask).toHaveBeenCalled();
  });

  it("renders tasks and pagination only when there is more than one page", () => {
    const { rerender } = render(<TaskList {...props()} />);

    expect(screen.getByText("Write tests")).toBeInTheDocument();
    expect(screen.queryByText(/Page 1 of/)).not.toBeInTheDocument();

    rerender(
      <TaskList
        {...props({ meta: { page: 1, perPage: 20, total: 21, totalPage: 2 } })}
      />
    );

    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });
});
