import { afterAll, describe, expect, it } from "vitest";
import {
  createList,
  deleteList,
  getList,
  listLists,
  updateList,
} from "@/service/list.service";
import { createList as seedList, createTask, createUser, prisma } from "./support/db";
import { getTask } from "@/service/task.service";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("list.service with PostgreSQL", () => {
  it("creates, reads, updates, and deletes a list", async () => {
    const user = await createUser();

    const created = await createList(user.id, { title: "  Work  " });
    expect(created).toEqual({ id: created.id, id_user: user.id, title: "Work", isFavorite: false });

    await expect(getList(user.id, created.id)).resolves.toEqual(created);

    const updated = await updateList(user.id, created.id, { title: "  Job  " });
    expect(updated).toEqual({ id: created.id, id_user: user.id, title: "Job", isFavorite: false });
    await expect(getList(user.id, created.id)).resolves.toEqual(updated);

    await deleteList(user.id, created.id);
    await expect(getList(user.id, created.id)).rejects.toMatchObject({
      status: 404,
      origin: "lists",
      message: "List not found",
    });
  });

  it("lists only the user's lists ordered by title with pagination metadata", async () => {
    const user = await createUser();
    const other = await createUser();
    for (const title of ["Zulu", "Alpha", "Middle"]) {
      await seedList(user.id, title);
    }
    await seedList(other.id, "Other");

    const firstPage = await listLists(user.id, { page: 1, perPage: 2 });

    expect(firstPage).toEqual({
      data: [
        { id: expect.any(String), id_user: user.id, title: "Alpha", isFavorite: false },
        { id: expect.any(String), id_user: user.id, title: "Middle", isFavorite: false },
      ],
      meta: { page: 1, perPage: 2, total: 3, totalPage: 2 },
    });

    const secondPage = await listLists(user.id, { page: 2, perPage: 2 });
    expect(secondPage.data.map((list) => list.title)).toEqual(["Zulu"]);
    expect(secondPage.meta).toEqual({ page: 2, perPage: 2, total: 3, totalPage: 2 });

    const outOfRange = await listLists(user.id, { page: 5, perPage: 2 });
    expect(outOfRange).toEqual({
      data: [],
      meta: { page: 5, perPage: 2, total: 3, totalPage: 2 },
    });
  });

  it("returns totalPage 0 for an empty result", async () => {
    const user = await createUser();

    await expect(listLists(user.id, {})).resolves.toEqual({
      data: [],
      meta: { page: 1, perPage: 20, total: 0, totalPage: 0 },
    });
  });

  it("filters lists by favorite status", async () => {
    const user = await createUser();
    const pinned = await seedList(user.id, "Pinned");
    await seedList(user.id, "Regular");
    await updateList(user.id, pinned.id, { isFavorite: true });

    const favorites = await listLists(user.id, { isFavorite: true });
    expect(favorites.data.map((list) => list.title)).toEqual(["Pinned"]);
    expect(favorites.data[0].isFavorite).toBe(true);
    expect(favorites.meta.total).toBe(1);

    const others = await listLists(user.id, { isFavorite: false });
    expect(others.data.map((list) => list.title)).toEqual(["Regular"]);
    expect(others.data[0].isFavorite).toBe(false);
    expect(others.meta.total).toBe(1);
  });

  it("allows pinning up to 5 lists and rejects the 6th", async () => {
    const user = await createUser();
    const created = [];
    for (let i = 1; i <= 6; i += 1) {
      created.push(await seedList(user.id, `List ${i}`));
    }

    for (const list of created.slice(0, 5)) {
      await expect(updateList(user.id, list.id, { isFavorite: true })).resolves.toMatchObject({
        isFavorite: true,
      });
    }

    await expect(updateList(user.id, created[5].id, { isFavorite: true })).rejects.toMatchObject({
      status: 409,
      origin: "lists",
      message: "You can pin at most 5 projects",
    });
    expect(await prisma.lists.findUnique({ where: { id: created[5].id } })).toMatchObject({
      is_favorite: false,
    });

    await expect(updateList(user.id, created[0].id, { isFavorite: false })).resolves.toMatchObject({
      isFavorite: false,
    });
    await expect(updateList(user.id, created[5].id, { isFavorite: true })).resolves.toMatchObject({
      isFavorite: true,
    });
  });

  it("enforces per-user title uniqueness while allowing the same title for another user", async () => {
    const user = await createUser();
    const other = await createUser();
    await seedList(user.id, "Work");

    await expect(createList(user.id, { title: "Work" })).rejects.toMatchObject({
      status: 409,
      origin: "lists",
      message: "A list with this title already exists",
    });
    await expect(seedList(other.id, "Work")).resolves.toMatchObject({ title: "Work" });

    const second = await seedList(user.id, "Home");
    await expect(updateList(user.id, second.id, { title: "Work" })).rejects.toMatchObject({
      status: 409,
      origin: "lists",
      message: "A list with this title already exists",
    });
  });

  it("returns 404 for a missing list and 403 for another user's list", async () => {
    const user = await createUser();
    const other = await createUser();
    const otherList = await seedList(other.id, "Private");

    await expect(getList(user.id, crypto.randomUUID())).rejects.toMatchObject({
      status: 404,
      origin: "lists",
      message: "List not found",
    });
    await expect(getList(user.id, otherList.id)).rejects.toMatchObject({
      status: 403,
      origin: "lists",
      message: "You do not own this list",
    });
    await expect(updateList(user.id, otherList.id, { title: "Stolen" })).rejects.toMatchObject({
      status: 403,
      message: "You do not own this list",
    });
    await expect(deleteList(user.id, otherList.id)).rejects.toMatchObject({
      status: 403,
      message: "You do not own this list",
    });
    expect(await prisma.lists.findUnique({ where: { id: otherList.id } })).toMatchObject({
      title: "Private",
    });
  });

  it("deleting a list keeps its tasks and clears their list assignment", async () => {
    const user = await createUser();
    const list = await seedList(user.id, "Work");
    const task = await createTask(user.id, { title: "Kept", id_list: list.id });
    const unassigned = await createTask(user.id, { title: "Already free", id_list: null });

    await deleteList(user.id, list.id);

    const kept = await getTask(user.id, task.id);
    expect(kept).toMatchObject({
      id: task.id,
      title: "Kept",
      id_list: null,
      list_title: null,
    });
    await expect(getTask(user.id, unassigned.id)).resolves.toMatchObject({
      id: unassigned.id,
      id_list: null,
    });
    expect(await prisma.lists.findUnique({ where: { id: list.id } })).toBeNull();
  });
});
