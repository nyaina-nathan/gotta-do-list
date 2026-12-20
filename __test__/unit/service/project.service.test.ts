import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/libs/AppError";

const prismaMock = vi.hoisted(() => ({
  projects: {
    count: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  tasks: {
    updateMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/libs/prisma", () => ({ prisma: prismaMock }));

import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from "@/service/project.service";

const project = { id: "project-1", id_user: "user-1", title: "Work", is_favorite: false };
const projectDto = { id: "project-1", id_user: "user-1", title: "Work", isFavorite: false };

async function expectError(
  promise: Promise<unknown>,
  expected: { status: number; origin: string; message: string }
) {
  const error = await promise.catch((caught) => caught);
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject(expected);
}

describe("project.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof prismaMock) => unknown) => callback(prismaMock)
    );
  });

  describe("listProjects", () => {
    it("uses page 1, 20 per page, and returns totalPage 0 when empty", async () => {
      prismaMock.projects.count.mockResolvedValue(0);
      prismaMock.projects.findMany.mockResolvedValue([]);

      const result = await listProjects("user-1", {});

      expect(prismaMock.projects.count).toHaveBeenCalledWith({ where: { id_user: "user-1" } });
      expect(prismaMock.projects.findMany).toHaveBeenCalledWith({
        where: { id_user: "user-1" },
        orderBy: { title: "asc" },
        skip: 0,
        take: 20,
      });
      expect(result).toEqual({
        data: [],
        meta: { page: 1, perPage: 20, total: 0, totalPage: 0 },
      });
    });

    it("paginates, orders by title, and maps rows to DTOs", async () => {
      prismaMock.projects.count.mockResolvedValue(5);
      prismaMock.projects.findMany.mockResolvedValue([project]);

      const result = await listProjects("user-1", { page: 2, perPage: 2 });

      expect(prismaMock.projects.findMany).toHaveBeenCalledWith({
        where: { id_user: "user-1" },
        orderBy: { title: "asc" },
        skip: 2,
        take: 2,
      });
      expect(result).toEqual({
        data: [projectDto],
        meta: { page: 2, perPage: 2, total: 5, totalPage: 3 },
      });
    });

    it.each([true, false])("filters by is_favorite=%s when isFavorite is provided", async (isFavorite) => {
      prismaMock.projects.count.mockResolvedValue(1);
      prismaMock.projects.findMany.mockResolvedValue([{ ...project, is_favorite: isFavorite }]);

      const result = await listProjects("user-1", { isFavorite });

      const where = { id_user: "user-1", is_favorite: isFavorite };
      expect(prismaMock.projects.count).toHaveBeenCalledWith({ where });
      expect(prismaMock.projects.findMany).toHaveBeenCalledWith({
        where,
        orderBy: { title: "asc" },
        skip: 0,
        take: 20,
      });
      expect(result.data).toEqual([{ ...projectDto, isFavorite }]);
    });

    it("rejects page below 1", async () => {
      await expectError(listProjects("user-1", { page: 0 }), {
        status: 400,
        origin: "validation",
        message: "page must be >= 1",
      });
    });

    it.each([0, 101])("rejects perPage %s", async (perPage) => {
      await expectError(listProjects("user-1", { perPage }), {
        status: 400,
        origin: "validation",
        message: "perPage must be between 1 and 100",
      });
    });
  });

  describe("createProject", () => {
    it("trims the title and returns the created DTO", async () => {
      prismaMock.projects.create.mockResolvedValue(project);

      const result = await createProject("user-1", { title: "  Work  " });

      expect(prismaMock.projects.create).toHaveBeenCalledWith({
        data: { id_user: "user-1", title: "Work" },
      });
      expect(result).toEqual(projectDto);
    });

    it.each([
      [{}, "title is required"],
      [{ title: "   " }, "title is required"],
      [{ title: 42 }, "title is required"],
    ])("rejects missing or invalid title", async (input, message) => {
      await expectError(createProject("user-1", input), {
        status: 400,
        origin: "validation",
        message,
      });
      expect(prismaMock.projects.create).not.toHaveBeenCalled();
    });

    it("rejects unknown fields", async () => {
      await expectError(createProject("user-1", { title: "Work", color: "red" }), {
        status: 400,
        origin: "validation",
        message: "unknown field: color",
      });
    });

    it("maps Prisma P2002 to a project conflict", async () => {
      prismaMock.projects.create.mockRejectedValue({ code: "P2002" });

      await expectError(createProject("user-1", { title: "Work" }), {
        status: 409,
        origin: "projects",
        message: "A project with this title already exists",
      });
    });

    it("rethrows non-P2002 errors unchanged", async () => {
      const failure = new Error("connection lost");
      prismaMock.projects.create.mockRejectedValue(failure);

      await expect(createProject("user-1", { title: "Work" })).rejects.toBe(failure);
    });
  });

  describe("getProject", () => {
    it("returns a DTO when the user owns the project", async () => {
      prismaMock.projects.findUnique.mockResolvedValue(project);

      await expect(getProject("user-1", "project-1")).resolves.toEqual(projectDto);
    });

    it("returns 404 before checking ownership when the project does not exist", async () => {
      prismaMock.projects.findUnique.mockResolvedValue(null);

      await expectError(getProject("user-1", "missing"), {
        status: 404,
        origin: "projects",
        message: "Project not found",
      });
    });

    it("returns forbidden for another user's project", async () => {
      prismaMock.projects.findUnique.mockResolvedValue({ ...project, id_user: "user-2" });

      await expectError(getProject("user-1", "project-1"), {
        status: 403,
        origin: "projects",
        message: "You do not own this project",
      });
    });
  });

  describe("updateProject", () => {
    beforeEach(() => {
      prismaMock.projects.findUnique.mockResolvedValue(project);
    });

    it("trims and updates the title", async () => {
      prismaMock.projects.update.mockResolvedValue({ ...project, title: "Renamed" });

      const result = await updateProject("user-1", "project-1", { title: "  Renamed  " });

      expect(prismaMock.projects.update).toHaveBeenCalledWith({
        where: { id: "project-1" },
        data: { title: "Renamed" },
      });
      expect(result).toEqual({ ...projectDto, title: "Renamed" });
    });

    it("rejects unknown fields", async () => {
      await expectError(updateProject("user-1", "project-1", { title: "X", extra: true }), {
        status: 400,
        origin: "validation",
        message: "unknown field: extra",
      });
    });

    it("rejects an empty body", async () => {
      await expectError(updateProject("user-1", "project-1", {}), {
        status: 400,
        origin: "validation",
        message: "at least one field must be provided",
      });
    });

    it.each([{ title: "" }, { title: "   " }, { title: 42 }])(
      "rejects an empty or non-string title",
      async (input) => {
        await expectError(updateProject("user-1", "project-1", input), {
          status: 400,
          origin: "validation",
          message: "title must not be empty",
        });
      }
    );

    it("rejects a non-boolean isFavorite", async () => {
      await expectError(updateProject("user-1", "project-1", { isFavorite: "true" }), {
        status: 400,
        origin: "validation",
        message: "isFavorite must be a boolean",
      });
      expect(prismaMock.projects.update).not.toHaveBeenCalled();
    });

    it("pins a project when the user has fewer than 5 favorites", async () => {
      prismaMock.projects.count.mockResolvedValue(4);
      prismaMock.projects.update.mockResolvedValue({ ...project, is_favorite: true });

      const result = await updateProject("user-1", "project-1", { isFavorite: true });

      expect(prismaMock.projects.count).toHaveBeenCalledWith({
        where: { id_user: "user-1", is_favorite: true },
      });
      expect(prismaMock.projects.update).toHaveBeenCalledWith({
        where: { id: "project-1" },
        data: { is_favorite: true },
      });
      expect(result).toEqual({ ...projectDto, isFavorite: true });
    });

    it("rejects pinning a 6th favorite with 409", async () => {
      prismaMock.projects.count.mockResolvedValue(5);

      await expectError(updateProject("user-1", "project-1", { isFavorite: true }), {
        status: 409,
        origin: "projects",
        message: "You can pin at most 5 projects",
      });
      expect(prismaMock.projects.update).not.toHaveBeenCalled();
    });

    it("allows re-pinning an already favorite project at the limit without counting", async () => {
      prismaMock.projects.findUnique.mockResolvedValue({ ...project, is_favorite: true });
      prismaMock.projects.update.mockResolvedValue({ ...project, is_favorite: true });

      await updateProject("user-1", "project-1", { isFavorite: true });

      expect(prismaMock.projects.count).not.toHaveBeenCalled();
      expect(prismaMock.projects.update).toHaveBeenCalledWith({
        where: { id: "project-1" },
        data: { is_favorite: true },
      });
    });

    it("unpins a project without checking the favorite limit", async () => {
      prismaMock.projects.findUnique.mockResolvedValue({ ...project, is_favorite: true });
      prismaMock.projects.update.mockResolvedValue({ ...project, is_favorite: false });

      const result = await updateProject("user-1", "project-1", { isFavorite: false });

      expect(prismaMock.projects.count).not.toHaveBeenCalled();
      expect(prismaMock.projects.update).toHaveBeenCalledWith({
        where: { id: "project-1" },
        data: { is_favorite: false },
      });
      expect(result).toEqual(projectDto);
    });

    it("updates title and favorite together", async () => {
      prismaMock.projects.count.mockResolvedValue(0);
      prismaMock.projects.update.mockResolvedValue({ ...project, title: "Job", is_favorite: true });

      const result = await updateProject("user-1", "project-1", { title: " Job ", isFavorite: true });

      expect(prismaMock.projects.update).toHaveBeenCalledWith({
        where: { id: "project-1" },
        data: { title: "Job", is_favorite: true },
      });
      expect(result).toEqual({ ...projectDto, title: "Job", isFavorite: true });
    });

    it("checks ownership before validating the body", async () => {
      prismaMock.projects.findUnique.mockResolvedValue({ ...project, id_user: "user-2" });

      await expectError(updateProject("user-1", "project-1", {}), {
        status: 403,
        origin: "projects",
        message: "You do not own this project",
      });
    });

    it("maps Prisma P2002 to a project conflict", async () => {
      prismaMock.projects.update.mockRejectedValue({ code: "P2002" });

      await expectError(updateProject("user-1", "project-1", { title: "Duplicate" }), {
        status: 409,
        origin: "projects",
        message: "A project with this title already exists",
      });
    });

    it("rethrows non-P2002 errors unchanged", async () => {
      const failure = new Error("connection lost");
      prismaMock.projects.update.mockRejectedValue(failure);

      await expect(updateProject("user-1", "project-1", { title: "X" })).rejects.toBe(failure);
    });
  });

  describe("deleteProject", () => {
    it("checks ownership, unassigns tasks, then deletes the project", async () => {
      prismaMock.projects.findUnique.mockResolvedValue(project);
      prismaMock.tasks.updateMany.mockResolvedValue({ count: 2 });
      prismaMock.projects.delete.mockResolvedValue({});

      await deleteProject("user-1", "project-1");

      expect(prismaMock.tasks.updateMany).toHaveBeenCalledWith({
        where: { id_project: "project-1" },
        data: { id_project: null },
      });
      expect(prismaMock.projects.delete).toHaveBeenCalledWith({ where: { id: "project-1" } });
      expect(prismaMock.tasks.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
        prismaMock.projects.delete.mock.invocationCallOrder[0]
      );
    });

    it("does not delete a project the user does not own", async () => {
      prismaMock.projects.findUnique.mockResolvedValue({ ...project, id_user: "user-2" });

      await expectError(deleteProject("user-1", "project-1"), {
        status: 403,
        origin: "projects",
        message: "You do not own this project",
      });
      expect(prismaMock.tasks.updateMany).not.toHaveBeenCalled();
      expect(prismaMock.projects.delete).not.toHaveBeenCalled();
    });
  });
});
