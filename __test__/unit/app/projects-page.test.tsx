// @vitest-environment jsdom
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ctx = vi.hoisted(() => ({
  current: {
    lists: [] as { id: string; id_user: string; title: string; isFavorite: boolean }[],
    listsLoading: false,
    createList: vi.fn(),
    renameList: vi.fn(),
    deleteList: vi.fn(),
    setFavorite: vi.fn(),
    refreshLists: vi.fn(),
  },
}));

vi.mock("@/hooks/useListsContext", () => ({
  useListsContext: () => ctx.current,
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

const lists = [
  { id: "list-1", id_user: "user-1", title: "Work", isFavorite: false },
  { id: "list-2", id_user: "user-1", title: "Errands", isFavorite: true },
];

describe("ProjectsPage", () => {
  const confirmMock = vi.fn(() => true);

  beforeEach(() => {
    ctx.current = {
      lists: [],
      listsLoading: false,
      createList: vi.fn().mockResolvedValue(true),
      renameList: vi.fn().mockResolvedValue(true),
      deleteList: vi.fn().mockResolvedValue(true),
      setFavorite: vi.fn().mockResolvedValue({ ok: true }),
      refreshLists: vi.fn(),
    };
    confirmMock.mockReset();
    confirmMock.mockReturnValue(true);
    vi.stubGlobal("confirm", confirmMock);
  });

  it("renders loading, empty, and populated states", () => {
    ctx.current.listsLoading = true;
    const { rerender } = render(<ProjectsPage />);
    expect(screen.getByRole("heading", { name: "Projects" })).toBeInTheDocument();
    expect(screen.getAllByText(/Loading projects/).length).toBeGreaterThan(0);
    expect(screen.queryByText("No projects yet")).not.toBeInTheDocument();

    ctx.current.listsLoading = false;
    rerender(<ProjectsPage />);
    expect(screen.getByText("No projects yet")).toBeInTheDocument();

    ctx.current.lists = lists;
    rerender(<ProjectsPage />);
    expect(screen.getByText("2 projects")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Work/ })).toHaveAttribute("href", "/projects/list-1");
    expect(screen.getByRole("link", { name: /Errands/ })).toHaveAttribute("href", "/projects/list-2");
  });

  it("shows favorite projects first, then the rest alphabetically", () => {
    ctx.current.lists = [
      { id: "list-1", id_user: "user-1", title: "Zeta", isFavorite: false },
      { id: "list-2", id_user: "user-1", title: "Alpha", isFavorite: false },
      { id: "list-3", id_user: "user-1", title: "Pinned", isFavorite: true },
    ];
    render(<ProjectsPage />);

    const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(links).toEqual(["/projects/list-3", "/projects/list-2", "/projects/list-1"]);
  });

  it("pins and unpins projects through the card buttons", async () => {
    ctx.current.lists = lists;
    render(<ProjectsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Pin project" }));
    await waitFor(() => expect(ctx.current.setFavorite).toHaveBeenCalledWith("list-1", true));

    fireEvent.click(screen.getByRole("button", { name: "Unpin project" }));
    await waitFor(() => expect(ctx.current.setFavorite).toHaveBeenCalledWith("list-2", false));
  });

  it("shows the API error when pinning fails", async () => {
    ctx.current.lists = lists;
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

  it("creates a project from the page form", async () => {
    render(<ProjectsPage />);
    const input = screen.getByPlaceholderText("New project name");

    fireEvent.change(input, { target: { value: "  Errands  " } });
    fireEvent.click(screen.getByRole("button", { name: "Add project" }));

    await waitFor(() => expect(ctx.current.createList).toHaveBeenCalledWith("Errands"));
    await waitFor(() => expect(input).toHaveValue(""));
  });

  it("shows an error when creating or renaming fails", async () => {
    ctx.current.lists = lists;
    ctx.current.createList = vi.fn().mockResolvedValue(false);
    ctx.current.renameList = vi.fn().mockResolvedValue(false);
    render(<ProjectsPage />);

    const input = screen.getByPlaceholderText("New project name");
    fireEvent.change(input, { target: { value: "Work" } });
    fireEvent.click(screen.getByRole("button", { name: "Add project" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Failed to create project"));
    expect(input).toHaveValue("Work");

    fireEvent.click(screen.getAllByRole("button", { name: "Rename project" })[0]);
    const renameInput = screen.getByLabelText("Project title");
    fireEvent.change(renameInput, { target: { value: "Work" } });
    fireEvent.keyDown(renameInput, { key: "Enter" });

    await waitFor(() => expect(ctx.current.renameList).toHaveBeenCalledWith("list-2", "Work"));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Failed to rename project"));
  });

  it("confirms and deletes a project, surfacing failures", async () => {
    ctx.current.lists = lists;
    render(<ProjectsPage />);

    fireEvent.click(screen.getAllByRole("button", { name: "Delete project" })[0]);
    expect(confirmMock).toHaveBeenCalled();
    await waitFor(() => expect(ctx.current.deleteList).toHaveBeenCalledWith("list-2"));

    confirmMock.mockReturnValue(false);
    fireEvent.click(screen.getAllByRole("button", { name: "Delete project" })[1]);
    expect(ctx.current.deleteList).toHaveBeenCalledTimes(1);
  });

  it("shows an error when deleting fails", async () => {
    ctx.current.lists = lists;
    ctx.current.deleteList = vi.fn().mockResolvedValue(false);
    render(<ProjectsPage />);

    fireEvent.click(screen.getAllByRole("button", { name: "Delete project" })[0]);

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Failed to delete project"));
  });
});
