// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FilterTabs from "@/components/FilterTabs";

describe("FilterTabs", () => {
  it("renders all filters and reports the selected filter", () => {
    const onChange = vi.fn();
    render(<FilterTabs filter="all" onChange={onChange} />);

    expect(screen.getByRole("button", { name: "ALL" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ACTIVE" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "DONE" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "ACTIVE" }));
    fireEvent.click(screen.getByRole("button", { name: "DONE" }));

    expect(onChange.mock.calls).toEqual([["active"], ["done"]]);
  });
});
