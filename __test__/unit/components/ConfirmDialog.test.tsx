// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ConfirmDialog from "@/components/ConfirmDialog";

function setup(overrides: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) {
  const props: React.ComponentProps<typeof ConfirmDialog> = {
    title: "Delete project?",
    message: "This cannot be undone",
    confirmLabel: "Delete project",
    loadingLabel: "Deleting...",
    errorMessage: "Failed to delete project",
    onConfirm: vi.fn().mockResolvedValue(true),
    onClose: vi.fn(),
    ...overrides,
  };
  render(<ConfirmDialog {...props} />);
  return props;
}

describe("ConfirmDialog", () => {
  it("renders an accessible dialog with title and message", () => {
    setup();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("heading", { name: "Delete project?" })).toBeInTheDocument();
    expect(dialog).toHaveAccessibleDescription("This cannot be undone");
  });

  it("calls onConfirm, closes on success", async () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Delete project" }));

    await waitFor(() => expect(props.onConfirm).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
  });

  it("shows the error message and stays open when onConfirm returns false", async () => {
    const props = setup({ onConfirm: vi.fn().mockResolvedValue(false) });

    fireEvent.click(screen.getByRole("button", { name: "Delete project" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Failed to delete project"));
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("shows the error message when onConfirm rejects", async () => {
    setup({ onConfirm: vi.fn().mockRejectedValue(new Error("offline")) });

    fireEvent.click(screen.getByRole("button", { name: "Delete project" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Failed to delete project"));
  });

  it("closes on cancel, backdrop click, Escape, and not on panel click", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("heading", { name: "Delete project?" }));
    expect(props.onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("dialog").parentElement!);
    expect(props.onClose).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(props.onClose).toHaveBeenCalledTimes(3);

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(props.onClose).toHaveBeenCalledTimes(4);
  });
});
