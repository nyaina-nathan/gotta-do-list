// @vitest-environment jsdom
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ctx = vi.hoisted(() => ({
  current: {
    projects: [] as { id: string; id_user: string; title: string; isFavorite: boolean }[],
    projectsLoading: false,
    createProject: vi.fn(),
    renameProject: vi.fn(),
    deleteProject: vi.fn(),
    setFavorite: vi.fn(),
    refreshProjects: vi.fn(),
  },
}));

vi.mock("@/hooks/useProjectsContext", () => ({
  useProjectsContext: () => ctx.current,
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

import ProjectsPage from "@/app/(app)/projects/page";

const projects = [
  { id: "project-1", id_user: "user-1", title: "Work", isFavorite: false },
  { id: "project-2", id_user: "user-1", title: "Errands", isFavorite: true },
];

describe("ProjectsPage", () => {
  beforeEach(() => {
    ctx.current = {
      projects: [],
      projectsLoading: false,
      createProject: vi.fn().mockResolvedValue(true),
      renameProject: vi.fn().mockResolvedValue(true),
      deleteProject: vi.fn().mockResolvedValue(true),
      setFavorite: vi.fn().mockResolvedValue({ ok: true }),
      refreshProjects: vi.fn(),
    };
  });

  it("renders loading, empty, and populated states", () => {
    ctx.current.projectsLoading = true;
    const { rerender } = render(<ProjectsPage />);
    expect(screen.getByRole("heading", { name: "Projects" })).toBeInTheDocument();
    expect(screen.getAllByText(/Loading projects/).length).toBeGreaterThan(0);
    expect(screen.queryByText("No projects yet")).not.toBeInTheDocument();

    ctx.current.projectsLoading = false;
    rerender(<ProjectsPage />);
    expect(screen.getByText("No projects yet")).toBeInTheDocument();

    ctx.current.projects = projects;
    rerender(<ProjectsPage />);
    expect(screen.getByText("2 projects")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Work/ })).toHaveAttribute("href", "/projects/project-1");
    expect(screen.getByRole("link", { name: /Errands/ })).toHaveAttribute("href", "/projects/project-2");
  });

  it("shows favorite projects first, then the rest alphabetically", () => {
    ctx.current.projects = [
      { id: "project-1", id_user: "user-1", title: "Zeta", isFavorite: false },
      { id: "project-2", id_user: "user-1", title: "Alpha", isFavorite: false },
      { id: "project-3", id_user: "user-1", title: "Pinned", isFavorite: true },
    ];
    render(<ProjectsPage />);

    const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(links).toEqual(["/projects/project-3", "/projects/project-2", "/projects/project-1"]);
  });

  it("pins and unpins projects through the card buttons", async () => {
    ctx.current.projects = projects;
    render(<ProjectsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Pin project" }));
    await waitFor(() => expect(ctx.current.setFavorite).toHaveBeenCalledWith("project-1", true));

    fireEvent.click(screen.getByRole("button", { name: "Unpin project" }));
    await waitFor(() => expect(ctx.current.setFavorite).toHaveBeenCalledWith("project-2", false));
  });

  it("shows the API error when pinning fails", async () => {
    ctx.current.projects = projects;
    ctx.current.setFavorite = vi.fn().mockResolvedValue({
      ok: false,
      error: "You can pin at most 5 projects",
    });
    render(<ProjectsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Pin project" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("You can pin at most 5 projects")
    );
  });

  it("opens the add project modal from the Add project button and creates a project", async () => {
    render(<ProjectsPage />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add project" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "New project" })).toBeInTheDocument();

    const input = within(dialog).getByLabelText("Project name");
    fireEvent.change(input, { target: { value: "  Errands  " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add project" }));

    await waitFor(() => expect(ctx.current.createProject).toHaveBeenCalledWith("Errands"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows modal errors for create and rename and keeps the modals open", async () => {
    ctx.current.projects = projects;
    ctx.current.createProject = vi.fn().mockResolvedValue(false);
    ctx.current.renameProject = vi.fn().mockResolvedValue(false);
    render(<ProjectsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Add project" }));
    let dialog = screen.getByRole("dialog");
    const createInput = within(dialog).getByLabelText("Project name");
    fireEvent.change(createInput, { target: { value: "Work" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add project" }));

    await waitFor(() =>
      expect(within(dialog).getByRole("alert")).toHaveTextContent("Failed to create project")
    );
    expect(createInput).toHaveValue("Work");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Rename project" })[0]);
    dialog = screen.getByRole("dialog");
    const renameInput = within(dialog).getByLabelText("Project title");
    expect(renameInput).toHaveValue("Errands");
    fireEvent.change(renameInput, { target: { value: "Work" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(ctx.current.renameProject).toHaveBeenCalledWith("project-2", "Work"));
    await waitFor(() =>
      expect(within(dialog).getByRole("alert")).toHaveTextContent("Failed to rename project")
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("renames a project from the rename modal and closes it on success", async () => {
    ctx.current.projects = projects;
    render(<ProjectsPage />);

    fireEvent.click(screen.getAllByRole("button", { name: "Rename project" })[0]);
    const dialog = screen.getByRole("dialog");
    const renameInput = within(dialog).getByLabelText("Project title");
    fireEvent.change(renameInput, { target: { value: "  Chores  " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(ctx.current.renameProject).toHaveBeenCalledWith("project-2", "Chores"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("confirms deletion in an app dialog before deleting", async () => {
    ctx.current.projects = projects;
    render(<ProjectsPage />);

    fireEvent.click(screen.getAllByRole("button", { name: "Delete project" })[0]);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Delete project?" })).toBeInTheDocument();
    expect(within(dialog).getByText("Errands")).toBeInTheDocument();
    expect(ctx.current.deleteProject).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Delete project" }));

    await waitFor(() => expect(ctx.current.deleteProject).toHaveBeenCalledWith("project-2"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("keeps the delete dialog open with an error when deletion fails, and cancels cleanly", async () => {
    ctx.current.projects = projects;
    ctx.current.deleteProject = vi.fn().mockResolvedValue(false);
    render(<ProjectsPage />);

    fireEvent.click(screen.getAllByRole("button", { name: "Delete project" })[0]);
    let dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete project" }));

    await waitFor(() =>
      expect(within(dialog).getByRole("alert")).toHaveTextContent("Failed to delete project")
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Delete project" })[0]);
    dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close dialog" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
