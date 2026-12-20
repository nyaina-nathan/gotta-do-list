// @vitest-environment jsdom
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </a>
  ),
}));

import ListSidebarItem from "@/components/ListSidebarItem";

const list = { id: "list-1", id_user: "user-1", title: "Work", isFavorite: false };

describe("ListSidebarItem", () => {
  it("links to the project page and is not current when unselected", () => {
    render(<ListSidebarItem list={list} isSelected={false} />);

    const link = screen.getByRole("link", { name: "Work" });
    expect(link).toHaveAttribute("href", "/projects/list-1");
    expect(link).not.toHaveAttribute("aria-current");
  });

  it("marks the active project with aria-current and calls onNavigate on click", () => {
    const onNavigate = vi.fn();
    render(<ListSidebarItem list={list} isSelected onNavigate={onNavigate} />);

    const link = screen.getByRole("link", { name: "Work" });
    expect(link).toHaveAttribute("aria-current", "page");

    fireEvent.click(link);
    expect(onNavigate).toHaveBeenCalled();
  });
});
