// @vitest-environment jsdom
import type { AnchorHTMLAttributes, ComponentProps, MouseEvent, ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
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

import ProjectSidebar from "@/components/ProjectSidebar";
import type { ProjectDto } from "@/types/project.types";

const projects: ProjectDto[] = [
  { id: "project-1", id_user: "user-1", title: "Work", isFavorite: true },
  { id: "project-2", id_user: "user-1", title: "Errands", isFavorite: false },
];

function setup(overrides: Partial<ComponentProps<typeof ProjectSidebar>> = {}) {
  const props: ComponentProps<typeof ProjectSidebar> = {
    projects,
    projectsLoading: false,
    isOpen: true,
    onClose: vi.fn(),
    onLogout: vi.fn(),
    ...overrides,
  };
  render(<ProjectSidebar {...props} />);
  return props;
}

describe("ProjectSidebar", () => {
  beforeEach(() => {
    pathname.current = "/";
  });

  it("renders logo, home, projects link, project shortcuts, and logout", () => {
    setup();

    expect(screen.getByText("gotta-do")).toBeInTheDocument();

    const home = screen.getByRole("link", { name: "Home" });
    expect(home).toHaveAttribute("href", "/");
    expect(home).toHaveAttribute("aria-current", "page");

    const projects = screen.getByRole("link", { name: "Projects" });
    expect(projects).toHaveAttribute("href", "/projects");
    expect(projects).not.toHaveAttribute("aria-current");

    expect(screen.getByRole("link", { name: "Work" })).toHaveAttribute("href", "/projects/project-1");
    expect(screen.getByRole("link", { name: "Work" })).not.toHaveAttribute("aria-current");
    expect(screen.queryByRole("link", { name: "Errands" })).not.toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByText("No project tasks")).not.toBeInTheDocument();
    expect(screen.queryByText("All projects")).not.toBeInTheDocument();
  });

  it("highlights the projects section link on /projects", () => {
    pathname.current = "/projects";
    setup();

    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Projects" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Work" })).not.toHaveAttribute("aria-current");
  });

  it("shows only pinned projects below the projects button", () => {
    setup();

    expect(screen.getByRole("link", { name: "Work" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Errands" })).not.toBeInTheDocument();
  });

  it("highlights the matching project route", () => {
    pathname.current = "/projects/project-1";
    setup();

    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Projects" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Work" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("link", { name: "Errands" })).not.toBeInTheDocument();
  });

  it("calls onLogout and closes navigation when links are clicked", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(props.onLogout).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("link", { name: "Projects" }));
    expect(props.onClose).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("link", { name: "Work" }));
    expect(props.onClose).toHaveBeenCalledTimes(2);
  });

  it("shows loading skeletons and an empty state", () => {
    const baseProps: ComponentProps<typeof ProjectSidebar> = {
      projects: [],
      projectsLoading: true,
      isOpen: true,
      onClose: vi.fn(),
      onLogout: vi.fn(),
    };
    const { rerender } = render(<ProjectSidebar {...baseProps} />);
    expect(screen.queryByText("No pinned projects")).not.toBeInTheDocument();

    rerender(<ProjectSidebar {...baseProps} projectsLoading={false} />);
    expect(screen.getByText("No pinned projects")).toBeInTheDocument();
  });
});
