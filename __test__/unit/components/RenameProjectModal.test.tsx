// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import RenameProjectModal from "@/components/RenameProjectModal";

const project = { id: "project-1", id_user: "user-1", title: "Work", isFavorite: false };

function setup(overrides: Partial<React.ComponentProps<typeof RenameProjectModal>> = {}) {
  const props: React.ComponentProps<typeof RenameProjectModal> = {
    project,
    onRename: vi.fn().mockResolvedValue(true),
    onClose: vi.fn(),
    ...overrides,
  };
  render(<RenameProjectModal {...props} />);
  return props;
}

describe("RenameProjectModal", () => {
  it("prefills the current project title and submits a trimmed new title", async () => {
    const props = setup();

    const input = screen.getByLabelText("Project title");
    expect(input).toHaveValue("Work");

    fireEvent.change(input, { target: { value: "  Job  " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(props.onRename).toHaveBeenCalledWith("project-1", "Job"));
    await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
  });

  it("validates an empty title without calling onRename", () => {
    const props = setup();

    fireEvent.change(screen.getByLabelText("Project title"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Project title is required");
    expect(props.onRename).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("closes without a request when the title is unchanged", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(props.onRename).not.toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("shows an error and stays open when renaming fails", async () => {
    const props = setup({ onRename: vi.fn().mockResolvedValue(false) });

    fireEvent.change(screen.getByLabelText("Project title"), { target: { value: "Job" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Failed to rename project")
    );
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("shows an error when onRename rejects", async () => {
    setup({ onRename: vi.fn().mockRejectedValue(new Error("offline")) });

    fireEvent.change(screen.getByLabelText("Project title"), { target: { value: "Job" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Failed to rename project")
    );
  });

  it("closes on cancel, Escape, and backdrop click", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("dialog").parentElement!);

    expect(props.onClose).toHaveBeenCalledTimes(3);
    expect(props.onRename).not.toHaveBeenCalled();
  });
});
