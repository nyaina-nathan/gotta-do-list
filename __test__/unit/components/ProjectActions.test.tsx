// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ProjectActions from "@/components/ProjectActions";

describe("ProjectActions", () => {
  it("calls rename and delete callbacks", () => {
    const onRename = vi.fn();
    const onDelete = vi.fn();
    render(<ProjectActions onRename={onRename} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole("button", { name: "Rename project" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete project" }));

    expect(onRename).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
