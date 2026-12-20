// @vitest-environment jsdom
import type { ComponentProps } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ListSidebarItem from "@/components/ListSidebarItem";

const list = { id: "list-1", id_user: "user-1", title: "Work" };

function setup(overrides: Partial<ComponentProps<typeof ListSidebarItem>> = {}) {
  const props: ComponentProps<typeof ListSidebarItem> = {
    list,
    isSelected: false,
    onSelect: vi.fn(),
    onRename: vi.fn().mockResolvedValue(true),
    onDelete: vi.fn(),
    ...overrides,
  };
  render(<ListSidebarItem {...props} />);
  return props;
}

describe("ListSidebarItem", () => {
  it("selects and deletes by list id", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Work" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete list" }));

    expect(props.onSelect).toHaveBeenCalledWith("list-1");
    expect(props.onDelete).toHaveBeenCalledWith("list-1");
  });

  it("renames with a trimmed title on Enter and exits edit mode on success", async () => {
    const props = setup();
    fireEvent.click(screen.getByRole("button", { name: "Rename list" }));

    const input = screen.getByDisplayValue("Work");
    fireEvent.change(input, { target: { value: "  Job  " } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => expect(props.onRename).toHaveBeenCalledWith("list-1", "Job"));
    await waitFor(() => expect(screen.queryByDisplayValue("Job")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Work" })).toBeInTheDocument();
  });

  it("exits edit mode on Escape without renaming", () => {
    const props = setup();
    fireEvent.click(screen.getByRole("button", { name: "Rename list" }));

    fireEvent.keyDown(screen.getByDisplayValue("Work"), { key: "Escape" });

    expect(screen.queryByDisplayValue("Work")).not.toBeInTheDocument();
    expect(props.onRename).not.toHaveBeenCalled();
  });

  it("closes without renaming when the title is blank", () => {
    const props = setup();
    fireEvent.click(screen.getByRole("button", { name: "Rename list" }));

    fireEvent.change(screen.getByDisplayValue("Work"), { target: { value: "   " } });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });

    expect(props.onRename).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Work" })).toBeInTheDocument();
  });

  it("renames on blur and leaves edit mode even when rename fails", async () => {
    const props = setup({ onRename: vi.fn().mockResolvedValue(false) });
    fireEvent.click(screen.getByRole("button", { name: "Rename list" }));

    const input = screen.getByDisplayValue("Work");
    fireEvent.change(input, { target: { value: "Job" } });
    fireEvent.blur(input);

    await waitFor(() => expect(props.onRename).toHaveBeenCalledWith("list-1", "Job"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Work" })).toBeInTheDocument());
  });

  it("starts editing with the current list title again after cancellation", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Rename list" }));
    fireEvent.change(screen.getByDisplayValue("Work"), { target: { value: "Draft" } });
    fireEvent.keyDown(screen.getByDisplayValue("Draft"), { key: "Escape" });

    fireEvent.click(screen.getByRole("button", { name: "Rename list" }));

    expect(screen.getByDisplayValue("Work")).toBeInTheDocument();
  });
});
