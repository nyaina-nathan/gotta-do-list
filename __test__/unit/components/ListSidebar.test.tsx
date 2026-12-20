// @vitest-environment jsdom
import type { AnchorHTMLAttributes, ComponentProps, MouseEvent, ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ current: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
}));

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

import ListSidebar from "@/components/ListSidebar";
import type { ListDto } from "@/types/list.types";

const lists: ListDto[] = [
  { id: "list-1", id_user: "user-1", title: "Work" },
  { id: "list-2", id_user: "user-1", title: "Errands" },
];

function setup(overrides: Partial<ComponentProps<typeof ListSidebar>> = {}) {
  const props: ComponentProps<typeof ListSidebar> = {
    lists,
    listsLoading: false,
    isOpen: true,
    onClose: vi.fn(),
    onCreateList: vi.fn().mockResolvedValue(true),
    onLogout: vi.fn(),
    ...overrides,
  };
  render(<ListSidebar {...props} />);
  return props;
}

describe("ListSidebar", () => {
  beforeEach(() => {
    pathname.current = "/";
  });

  it("renders the logo, home link, projects, and logout without old list entries", () => {
    setup();

    expect(screen.getByText("gotta-do")).toBeInTheDocument();

    const home = screen.getByRole("link", { name: "Home" });
    expect(home).toHaveAttribute("href", "/");
    expect(home).toHaveAttribute("aria-current", "page");

    expect(screen.getByText("Projects")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Work" })).toHaveAttribute("href", "/projects/list-1");
    expect(screen.getByRole("link", { name: "Errands" })).toHaveAttribute("href", "/projects/list-2");

    expect(screen.getByPlaceholderText("+ New project")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(screen.queryByText("No list tasks")).not.toBeInTheDocument();
    expect(screen.queryByText("All lists")).not.toBeInTheDocument();
  });

  it("highlights the matching project route", () => {
    pathname.current = "/projects/list-2";
    setup();

    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Work" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Errands" })).toHaveAttribute("aria-current", "page");
  });

  it("calls onLogout and closes navigation when a project link is clicked", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(props.onLogout).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("link", { name: "Work" }));
    expect(props.onClose).toHaveBeenCalled();
  });

  it("creates a project from the sidebar form", async () => {
    const props = setup();
    const input = screen.getByPlaceholderText("+ New project");

    fireEvent.change(input, { target: { value: "  Errands  " } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => expect(props.onCreateList).toHaveBeenCalledWith("Errands"));
  });

  it("shows loading skeletons and an empty state", () => {
    const baseProps: ComponentProps<typeof ListSidebar> = {
      lists: [],
      listsLoading: true,
      isOpen: true,
      onClose: vi.fn(),
      onCreateList: vi.fn().mockResolvedValue(true),
      onLogout: vi.fn(),
    };
    const { rerender } = render(<ListSidebar {...baseProps} />);
    expect(screen.queryByText("No projects yet")).not.toBeInTheDocument();

    rerender(<ListSidebar {...baseProps} listsLoading={false} />);
    expect(screen.getByText("No projects yet")).toBeInTheDocument();
  });
});
