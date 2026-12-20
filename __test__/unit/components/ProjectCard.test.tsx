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

import ProjectCard from "@/components/ProjectCard";

const project = { id: "project-1", id_user: "user-1", title: "Work", isFavorite: false };

function setup(overrides: Partial<React.ComponentProps<typeof ProjectCard>> = {}) {
  const props: React.ComponentProps<typeof ProjectCard> = {
    project,
    onRename: vi.fn(),
    onDelete: vi.fn(),
    onToggleFavorite: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
  const view = render(<ProjectCard {...props} />);
  return { ...view, props };
}

describe("ProjectCard", () => {
  it("links the card to the project detail page", () => {
    setup();

    const link = screen.getByRole("link", { name: /Work/ });
    expect(link).toHaveAttribute("href", "/projects/project-1");
    expect(screen.getByText("Open project")).toBeInTheDocument();
  });

  it("pins an unpinned project and unpins a pinned project", () => {
    const { props, rerender } = setup();

    const pin = screen.getByRole("button", { name: "Pin project" });
    expect(pin).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(pin);
    expect(props.onToggleFavorite).toHaveBeenCalledWith("project-1", true);

    rerender(<ProjectCard {...props} project={{ ...project, isFavorite: true }} />);
    const unpin = screen.getByRole("button", { name: "Unpin project" });
    expect(unpin).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(unpin);
    expect(props.onToggleFavorite).toHaveBeenLastCalledWith("project-1", false);
  });

  it("requests rename and delete through the action buttons", () => {
    const props = setup().props;

    fireEvent.click(screen.getByRole("button", { name: "Delete project" }));
    expect(props.onDelete).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Rename project" }));
    expect(props.onRename).toHaveBeenCalledTimes(1);
  });
});
