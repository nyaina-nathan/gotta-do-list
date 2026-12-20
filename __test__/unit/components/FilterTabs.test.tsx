// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FilterTabs from "@/components/FilterTabs";

describe("FilterTabs", () => {
  it("renders all filters and reports the selected filter", () => {
    const onChange = vi.fn();
    render(<FilterTabs filter="all" onChange={onChange} />);

    expect(screen.getByRole("button", { name: "All" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Active" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Active" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(onChange.mock.calls).toEqual([["active"], ["done"]]);
  });
});
