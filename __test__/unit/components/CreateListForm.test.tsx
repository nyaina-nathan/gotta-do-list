// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CreateListForm from "@/components/CreateListForm";

describe("CreateListForm", () => {
  it("does nothing for an empty or whitespace title and disables the submit button", () => {
    const onCreate = vi.fn().mockResolvedValue(true);
    render(<CreateListForm onCreate={onCreate} />);
    const input = screen.getByPlaceholderText("New project name");
    const button = screen.getByRole("button", { name: "Add project" });

    expect(button).toBeDisabled();
    fireEvent.submit(input.closest("form")!);
    fireEvent.change(input, { target: { value: "   " } });
    expect(button).toBeDisabled();
    fireEvent.submit(input.closest("form")!);

    expect(onCreate).not.toHaveBeenCalled();
  });

  it("submits a trimmed title and clears the input on success", async () => {
    const onCreate = vi.fn().mockResolvedValue(true);
    render(<CreateListForm onCreate={onCreate} />);
    const input = screen.getByPlaceholderText("New project name");

    fireEvent.change(input, { target: { value: "  Work  " } });
    fireEvent.click(screen.getByRole("button", { name: "Add project" }));

    await waitFor(() => expect(input).toHaveValue(""));
    expect(onCreate).toHaveBeenCalledWith("Work");
  });

  it("keeps the input when creation fails", async () => {
    const onCreate = vi.fn().mockResolvedValue(false);
    render(<CreateListForm onCreate={onCreate} />);
    const input = screen.getByPlaceholderText("New project name");

    fireEvent.change(input, { target: { value: "Work" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => expect(onCreate).toHaveBeenCalledWith("Work"));
    expect(input).toHaveValue("Work");
  });
});
