// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TaskPagination from "@/components/TaskPagination";

describe("TaskPagination", () => {
  it("renders nothing when there is one page or fewer", () => {
    const { container, rerender } = render(
      <TaskPagination page={1} totalPage={1} onPageChange={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<TaskPagination page={1} totalPage={0} onPageChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("disables PREV on the first page and requests the next page", () => {
    const onPageChange = vi.fn();
    render(<TaskPagination page={1} totalPage={3} onPageChange={onPageChange} />);

    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /PREV/ })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /NEXT/ }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("requests the previous page and disables NEXT on the last page", () => {
    const onPageChange = vi.fn();
    render(<TaskPagination page={3} totalPage={3} onPageChange={onPageChange} />);

    expect(screen.getByRole("button", { name: /NEXT/ })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /PREV/ }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
