// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ProjectActions from "@/components/ProjectActions";

const project = { id: "list-1", id_user: "user-1", title: "Work", isFavorite: false };

function setup(overrides: Partial<React.ComponentProps<typeof ProjectActions>> = {}) {
  const props: React.ComponentProps<typeof ProjectActions> = {
    project,
    onRename: vi.fn().mockResolvedValue(true),
    onDelete: vi.fn(),
    ...overrides,
  };
  render(<ProjectActions {...props} />);
  return props;
}

describe("ProjectActions", () => {
  it("calls onDelete with the project id", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Delete project" }));
    expect(props.onDelete).toHaveBeenCalledWith("list-1");
  });

  it("renames with a trimmed title on Enter and exits edit mode", async () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Rename project" }));
    const input = screen.getByLabelText("Project title");
    fireEvent.change(input, { target: { value: "  Job  " } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => expect(props.onRename).toHaveBeenCalledWith("list-1", "Job"));
    expect(screen.queryByLabelText("Project title")).not.toBeInTheDocument();
  });

  it("does not rename on Escape or blank titles", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Rename project" }));
    fireEvent.change(screen.getByLabelText("Project title"), { target: { value: "Draft" } });
    fireEvent.keyDown(screen.getByLabelText("Project title"), { key: "Escape" });
    expect(props.onRename).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Rename project" }));
    expect(screen.getByLabelText("Project title")).toHaveValue("Work");
    fireEvent.change(screen.getByLabelText("Project title"), { target: { value: "   " } });
    fireEvent.keyDown(screen.getByLabelText("Project title"), { key: "Enter" });
    expect(props.onRename).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Rename project" })).toBeInTheDocument();
  });
});
