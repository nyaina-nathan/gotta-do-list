// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AddProjectModal from "@/components/AddProjectModal";

function setup(overrides: Partial<React.ComponentProps<typeof AddProjectModal>> = {}) {
  const props: React.ComponentProps<typeof AddProjectModal> = {
    onCreate: vi.fn().mockResolvedValue(true),
    onClose: vi.fn(),
    ...overrides,
  };
  render(<AddProjectModal {...props} />);
  return props;
}

describe("AddProjectModal", () => {
  it("submits a trimmed project name and closes on success", async () => {
    const props = setup();

    expect(screen.getByRole("heading", { name: "New project" })).toBeInTheDocument();
    const input = screen.getByLabelText("Project name");
    expect(input).toHaveValue("");

    fireEvent.change(input, { target: { value: "  Errands  " } });
    fireEvent.click(screen.getByRole("button", { name: "Add project" }));

    await waitFor(() => expect(props.onCreate).toHaveBeenCalledWith("Errands"));
    await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
  });

  it("validates an empty name without calling onCreate", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Add project" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Project name is required");
    expect(props.onCreate).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("shows an error and stays open when creation fails", async () => {
    const props = setup({ onCreate: vi.fn().mockResolvedValue(false) });

    fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "Work" } });
    fireEvent.click(screen.getByRole("button", { name: "Add project" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Failed to create project")
    );
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("shows an error when onCreate rejects", async () => {
    setup({ onCreate: vi.fn().mockRejectedValue(new Error("offline")) });

    fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "Work" } });
    fireEvent.click(screen.getByRole("button", { name: "Add project" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Failed to create project")
    );
  });

  it("closes on cancel, Escape, and backdrop click", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("dialog").parentElement!);

    expect(props.onClose).toHaveBeenCalledTimes(3);
    expect(props.onCreate).not.toHaveBeenCalled();
  });
});
