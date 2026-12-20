// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TaskDateGroups from "@/components/TaskDateGroups";
import type { TaskDto, TaskListMeta } from "@/types/task.types";

const base = {
  id_user: "user-1",
  is_done: false,
  id_project: null,
  project_title: null,
};

const tasks: TaskDto[] = [
  { ...base, id: "overdue", title: "Overdue task", deadline: "2000-01-01T10:00:00.000Z" },
  { ...base, id: "dec-21", title: "December 21 task", deadline: "2099-12-21T10:00:00.000Z" },
  { ...base, id: "dec-22", title: "December 22 task", deadline: "2099-12-22T10:00:00.000Z" },
];

const meta: TaskListMeta = { page: 1, perPage: 20, total: 3, totalPage: 1 };

function setup(overrides: Partial<React.ComponentProps<typeof TaskDateGroups>> = {}) {
  const props: React.ComponentProps<typeof TaskDateGroups> = {
    tasks,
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
  render(<TaskDateGroups {...props} />);
  return props;
}

describe("TaskDateGroups", () => {
  it("renders collapsible Overdue and per-date sections", () => {
    setup();

    const overdueButton = screen.getByRole("button", { name: /Overdue/ });
    expect(overdueButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /December 21, 2099/ })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(screen.getByRole("button", { name: /December 22, 2099/ })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(screen.getByText("Overdue task")).toBeInTheDocument();
    expect(screen.getByText("December 21 task")).toBeInTheDocument();
    expect(screen.getByText("December 22 task")).toBeInTheDocument();
  });

  it("collapses and expands a single section without hiding the others", () => {
    setup();

    const overdueButton = screen.getByRole("button", { name: /Overdue/ });
    fireEvent.click(overdueButton);

    expect(overdueButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Overdue task")).not.toBeInTheDocument();
    expect(screen.getByText("December 21 task")).toBeInTheDocument();

    fireEvent.click(overdueButton);
    expect(overdueButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Overdue task")).toBeInTheDocument();
  });

  it("passes task actions to task cards", () => {
    const props = setup();

    fireEvent.click(screen.getAllByRole("button", { name: "Mark as complete" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Edit task" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Delete task" })[0]);

    expect(props.onToggle).toHaveBeenCalledWith(expect.objectContaining({ id: "overdue" }));
    expect(props.onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: "overdue" }));
    expect(props.onDelete).toHaveBeenCalledWith("overdue");
  });

  it("renders pagination and empty/loading states", () => {
    const { rerender } = render(
      <TaskDateGroups
        tasks={tasks}
        meta={{ ...meta, total: 21, totalPage: 2 }}
        loading={false}
        page={1}
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onCreateTask={vi.fn()}
        onPageChange={vi.fn()}
      />
    );
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    rerender(
      <TaskDateGroups
        tasks={[]}
        meta={meta}
        loading={false}
        page={1}
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onCreateTask={vi.fn()}
        onPageChange={vi.fn()}
      />
    );
    expect(screen.getByText("No tasks yet")).toBeInTheDocument();

    rerender(
      <TaskDateGroups
        tasks={[]}
        meta={meta}
        loading
        page={1}
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onCreateTask={vi.fn()}
        onPageChange={vi.fn()}
      />
    );
    expect(screen.queryByText("No tasks yet")).not.toBeInTheDocument();
  });
});
