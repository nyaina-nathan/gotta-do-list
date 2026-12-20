import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/libs/AppError";

const prismaMock = vi.hoisted(() => ({
  lists: {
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
  createList,
  deleteList,
  getList,
  listLists,
  updateList,
} from "@/service/list.service";

const list = { id: "list-1", id_user: "user-1", title: "Work", is_favorite: false };
const listDto = { id: "list-1", id_user: "user-1", title: "Work", isFavorite: false };

async function expectError(
  promise: Promise<unknown>,
  expected: { status: number; origin: string; message: string }
) {
  const error = await promise.catch((caught) => caught);
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject(expected);
}

describe("list.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof prismaMock) => unknown) => callback(prismaMock)
    );
  });

  describe("listLists", () => {
    it("uses page 1, 20 per page, and returns totalPage 0 when empty", async () => {
      prismaMock.lists.count.mockResolvedValue(0);
      prismaMock.lists.findMany.mockResolvedValue([]);

      const result = await listLists("user-1", {});

      expect(prismaMock.lists.count).toHaveBeenCalledWith({ where: { id_user: "user-1" } });
      expect(prismaMock.lists.findMany).toHaveBeenCalledWith({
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
      prismaMock.lists.count.mockResolvedValue(5);
      prismaMock.lists.findMany.mockResolvedValue([list]);

      const result = await listLists("user-1", { page: 2, perPage: 2 });

      expect(prismaMock.lists.findMany).toHaveBeenCalledWith({
        where: { id_user: "user-1" },
        orderBy: { title: "asc" },
        skip: 2,
        take: 2,
      });
      expect(result).toEqual({
        data: [listDto],
        meta: { page: 2, perPage: 2, total: 5, totalPage: 3 },
      });
    });

    it.each([true, false])("filters by is_favorite=%s when isFavorite is provided", async (isFavorite) => {
      prismaMock.lists.count.mockResolvedValue(1);
      prismaMock.lists.findMany.mockResolvedValue([{ ...list, is_favorite: isFavorite }]);

      const result = await listLists("user-1", { isFavorite });

      const where = { id_user: "user-1", is_favorite: isFavorite };
      expect(prismaMock.lists.count).toHaveBeenCalledWith({ where });
      expect(prismaMock.lists.findMany).toHaveBeenCalledWith({
        where,
        orderBy: { title: "asc" },
        skip: 0,
        take: 20,
      });
      expect(result.data).toEqual([{ ...listDto, isFavorite }]);
    });

    it("rejects page below 1", async () => {
      await expectError(listLists("user-1", { page: 0 }), {
        status: 400,
        origin: "validation",
        message: "page must be >= 1",
      });
    });

    it.each([0, 101])("rejects perPage %s", async (perPage) => {
      await expectError(listLists("user-1", { perPage }), {
        status: 400,
        origin: "validation",
        message: "perPage must be between 1 and 100",
      });
    });
  });

  describe("createList", () => {
    it("trims the title and returns the created DTO", async () => {
      prismaMock.lists.create.mockResolvedValue(list);

      const result = await createList("user-1", { title: "  Work  " });

      expect(prismaMock.lists.create).toHaveBeenCalledWith({
        data: { id_user: "user-1", title: "Work" },
      });
      expect(result).toEqual(listDto);
    });

    it.each([
      [{}, "title is required"],
      [{ title: "   " }, "title is required"],
      [{ title: 42 }, "title is required"],
    ])("rejects missing or invalid title", async (input, message) => {
      await expectError(createList("user-1", input), {
        status: 400,
        origin: "validation",
        message,
      });
      expect(prismaMock.lists.create).not.toHaveBeenCalled();
    });

    it("rejects unknown fields", async () => {
      await expectError(createList("user-1", { title: "Work", color: "red" }), {
        status: 400,
        origin: "validation",
        message: "unknown field: color",
      });
    });

    it("maps Prisma P2002 to a list conflict", async () => {
      prismaMock.lists.create.mockRejectedValue({ code: "P2002" });

      await expectError(createList("user-1", { title: "Work" }), {
        status: 409,
        origin: "lists",
        message: "A list with this title already exists",
      });
    });

    it("rethrows non-P2002 errors unchanged", async () => {
      const failure = new Error("connection lost");
      prismaMock.lists.create.mockRejectedValue(failure);

      await expect(createList("user-1", { title: "Work" })).rejects.toBe(failure);
    });
  });

  describe("getList", () => {
    it("returns a DTO when the user owns the list", async () => {
      prismaMock.lists.findUnique.mockResolvedValue(list);

      await expect(getList("user-1", "list-1")).resolves.toEqual(listDto);
    });

    it("returns 404 before checking ownership when the list does not exist", async () => {
      prismaMock.lists.findUnique.mockResolvedValue(null);

      await expectError(getList("user-1", "missing"), {
        status: 404,
        origin: "lists",
        message: "List not found",
      });
    });

    it("returns forbidden for another user's list", async () => {
      prismaMock.lists.findUnique.mockResolvedValue({ ...list, id_user: "user-2" });

      await expectError(getList("user-1", "list-1"), {
        status: 403,
        origin: "lists",
        message: "You do not own this list",
      });
    });
  });

  describe("updateList", () => {
    beforeEach(() => {
      prismaMock.lists.findUnique.mockResolvedValue(list);
    });

    it("trims and updates the title", async () => {
      prismaMock.lists.update.mockResolvedValue({ ...list, title: "Renamed" });

      const result = await updateList("user-1", "list-1", { title: "  Renamed  " });

      expect(prismaMock.lists.update).toHaveBeenCalledWith({
        where: { id: "list-1" },
        data: { title: "Renamed" },
      });
      expect(result).toEqual({ ...listDto, title: "Renamed" });
    });

    it("rejects unknown fields", async () => {
      await expectError(updateList("user-1", "list-1", { title: "X", extra: true }), {
        status: 400,
        origin: "validation",
        message: "unknown field: extra",
      });
    });

    it("rejects an empty body", async () => {
      await expectError(updateList("user-1", "list-1", {}), {
        status: 400,
        origin: "validation",
        message: "at least one field must be provided",
      });
    });

    it.each([{ title: "" }, { title: "   " }, { title: 42 }])(
      "rejects an empty or non-string title",
      async (input) => {
        await expectError(updateList("user-1", "list-1", input), {
          status: 400,
          origin: "validation",
          message: "title must not be empty",
        });
      }
    );

    it("rejects a non-boolean isFavorite", async () => {
      await expectError(updateList("user-1", "list-1", { isFavorite: "true" }), {
        status: 400,
        origin: "validation",
        message: "isFavorite must be a boolean",
      });
      expect(prismaMock.lists.update).not.toHaveBeenCalled();
    });

    it("pins a list when the user has fewer than 5 favorites", async () => {
      prismaMock.lists.count.mockResolvedValue(4);
      prismaMock.lists.update.mockResolvedValue({ ...list, is_favorite: true });

      const result = await updateList("user-1", "list-1", { isFavorite: true });

      expect(prismaMock.lists.count).toHaveBeenCalledWith({
        where: { id_user: "user-1", is_favorite: true },
      });
      expect(prismaMock.lists.update).toHaveBeenCalledWith({
        where: { id: "list-1" },
        data: { is_favorite: true },
      });
      expect(result).toEqual({ ...listDto, isFavorite: true });
    });

    it("rejects pinning a 6th favorite with 409", async () => {
      prismaMock.lists.count.mockResolvedValue(5);

      await expectError(updateList("user-1", "list-1", { isFavorite: true }), {
        status: 409,
        origin: "lists",
        message: "You can pin at most 5 projects",
      });
      expect(prismaMock.lists.update).not.toHaveBeenCalled();
    });

    it("allows re-pinning an already favorite list at the limit without counting", async () => {
      prismaMock.lists.findUnique.mockResolvedValue({ ...list, is_favorite: true });
      prismaMock.lists.update.mockResolvedValue({ ...list, is_favorite: true });

      await updateList("user-1", "list-1", { isFavorite: true });

      expect(prismaMock.lists.count).not.toHaveBeenCalled();
      expect(prismaMock.lists.update).toHaveBeenCalledWith({
        where: { id: "list-1" },
        data: { is_favorite: true },
      });
    });

    it("unpins a list without checking the favorite limit", async () => {
      prismaMock.lists.findUnique.mockResolvedValue({ ...list, is_favorite: true });
      prismaMock.lists.update.mockResolvedValue({ ...list, is_favorite: false });

      const result = await updateList("user-1", "list-1", { isFavorite: false });

      expect(prismaMock.lists.count).not.toHaveBeenCalled();
      expect(prismaMock.lists.update).toHaveBeenCalledWith({
        where: { id: "list-1" },
        data: { is_favorite: false },
      });
      expect(result).toEqual(listDto);
    });

    it("updates title and favorite together", async () => {
      prismaMock.lists.count.mockResolvedValue(0);
      prismaMock.lists.update.mockResolvedValue({ ...list, title: "Job", is_favorite: true });

      const result = await updateList("user-1", "list-1", { title: " Job ", isFavorite: true });

      expect(prismaMock.lists.update).toHaveBeenCalledWith({
        where: { id: "list-1" },
        data: { title: "Job", is_favorite: true },
      });
      expect(result).toEqual({ ...listDto, title: "Job", isFavorite: true });
    });

    it("checks ownership before validating the body", async () => {
      prismaMock.lists.findUnique.mockResolvedValue({ ...list, id_user: "user-2" });

      await expectError(updateList("user-1", "list-1", {}), {
        status: 403,
        origin: "lists",
        message: "You do not own this list",
      });
    });

    it("maps Prisma P2002 to a list conflict", async () => {
      prismaMock.lists.update.mockRejectedValue({ code: "P2002" });

      await expectError(updateList("user-1", "list-1", { title: "Duplicate" }), {
        status: 409,
        origin: "lists",
        message: "A list with this title already exists",
      });
    });

    it("rethrows non-P2002 errors unchanged", async () => {
      const failure = new Error("connection lost");
      prismaMock.lists.update.mockRejectedValue(failure);

      await expect(updateList("user-1", "list-1", { title: "X" })).rejects.toBe(failure);
    });
  });

  describe("deleteList", () => {
    it("checks ownership, unassigns tasks, then deletes the list", async () => {
      prismaMock.lists.findUnique.mockResolvedValue(list);
      prismaMock.tasks.updateMany.mockResolvedValue({ count: 2 });
      prismaMock.lists.delete.mockResolvedValue({});

      await deleteList("user-1", "list-1");

      expect(prismaMock.tasks.updateMany).toHaveBeenCalledWith({
        where: { id_list: "list-1" },
        data: { id_list: null },
      });
      expect(prismaMock.lists.delete).toHaveBeenCalledWith({ where: { id: "list-1" } });
      expect(prismaMock.tasks.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
        prismaMock.lists.delete.mock.invocationCallOrder[0]
      );
    });

    it("does not delete a list the user does not own", async () => {
      prismaMock.lists.findUnique.mockResolvedValue({ ...list, id_user: "user-2" });

      await expectError(deleteList("user-1", "list-1"), {
        status: 403,
        origin: "lists",
        message: "You do not own this list",
      });
      expect(prismaMock.tasks.updateMany).not.toHaveBeenCalled();
      expect(prismaMock.lists.delete).not.toHaveBeenCalled();
    });
  });
});
