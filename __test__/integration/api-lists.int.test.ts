import { afterAll, describe, expect, it } from "vitest";
import { GET as listsGET, POST as listsPOST } from "@/app/api/lists/route";
import {
  DELETE as listDELETE,
  GET as listGET,
  PATCH as listPATCH,
} from "@/app/api/lists/[id]/route";
import { createList, createTask, createUser, prisma } from "./support/db";

afterAll(async () => {
  await prisma.$disconnect();
});

const collectionContext = { params: Promise.resolve({}) };

function request(
  url: string,
  options: { method?: string; body?: string; userId?: string | null } = {}
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.userId !== null) headers["x-user-id"] = options.userId ?? "user-1";
  return new Request(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body,
  });
}

function idContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("list routes with PostgreSQL", () => {
  it("creates, lists, renames, and deletes a list through the API", async () => {
    const user = await createUser();

    const created = await listsPOST(
      request("http://localhost/api/lists", {
        method: "POST",
        userId: user.id,
        body: JSON.stringify({ title: "  Work  " }),
      }),
      collectionContext
    );
    expect(created.status).toBe(201);
    const list = await created.json();
    expect(list).toEqual({ id: expect.any(String), id_user: user.id, title: "Work", isFavorite: false });

    const listed = await listsGET(
      request("http://localhost/api/lists?page=1&perPage=5", { userId: user.id }),
      collectionContext
    );
    expect(listed.status).toBe(200);
    expect(await listed.json()).toEqual({
      data: [list],
      meta: { page: 1, perPage: 5, total: 1, totalPage: 1 },
    });

    const fetched = await listGET(
      request(`http://localhost/api/lists/${list.id}`, { userId: user.id }),
      idContext(list.id)
    );
    expect(fetched.status).toBe(200);
    expect(await fetched.json()).toEqual(list);

    const renamed = await listPATCH(
      request(`http://localhost/api/lists/${list.id}`, {
        method: "PATCH",
        userId: user.id,
        body: JSON.stringify({ title: "Job" }),
      }),
      idContext(list.id)
    );
    expect(renamed.status).toBe(200);
    expect(await renamed.json()).toEqual({ ...list, title: "Job" });

    const deleted = await listDELETE(
      request(`http://localhost/api/lists/${list.id}`, { method: "DELETE", userId: user.id }),
      idContext(list.id)
    );
    expect(deleted.status).toBe(204);
    expect(await prisma.lists.findUnique({ where: { id: list.id } })).toBeNull();
  });

  it("paginates only the authenticated user's lists ordered by title", async () => {
    const user = await createUser();
    const other = await createUser();
    for (const title of ["Zulu", "Alpha", "Middle"]) {
      await createList(user.id, title);
    }
    await createList(other.id, "Other");

    const pageOne = await listsGET(
      request("http://localhost/api/lists?page=1&perPage=2", { userId: user.id }),
      collectionContext
    );
    const body = await pageOne.json();
    expect(body.data.map((list: { title: string }) => list.title)).toEqual(["Alpha", "Middle"]);
    expect(body.meta).toEqual({ page: 1, perPage: 2, total: 3, totalPage: 2 });

    const pageTwo = await listsGET(
      request("http://localhost/api/lists?page=2&perPage=2", { userId: user.id }),
      collectionContext
    );
    expect((await pageTwo.json()).data.map((list: { title: string }) => list.title)).toEqual(["Zulu"]);
  });

  it("pins and unpins lists through PATCH, enforces the limit, and filters with isFavorite", async () => {
    const user = await createUser();
    const created = [];
    for (let i = 1; i <= 6; i += 1) {
      created.push(await createList(user.id, `List ${i}`));
    }

    for (const list of created.slice(0, 5)) {
      const pinned = await listPATCH(
        request(`http://localhost/api/lists/${list.id}`, {
          method: "PATCH",
          userId: user.id,
          body: JSON.stringify({ isFavorite: true }),
        }),
        idContext(list.id)
      );
      expect(pinned.status).toBe(200);
      expect(await pinned.json()).toMatchObject({ id: list.id, isFavorite: true });
    }

    const tooMany = await listPATCH(
      request(`http://localhost/api/lists/${created[5].id}`, {
        method: "PATCH",
        userId: user.id,
        body: JSON.stringify({ isFavorite: true }),
      }),
      idContext(created[5].id)
    );
    expect(tooMany.status).toBe(409);
    expect(await tooMany.json()).toMatchObject({
      origin: "lists",
      message: "You can pin at most 5 projects",
    });

    const favorites = await listsGET(
      request("http://localhost/api/lists?isFavorite=true&perPage=100", { userId: user.id }),
      collectionContext
    );
    const favoritesBody = await favorites.json();
    expect(favoritesBody.data).toHaveLength(5);
    expect(favoritesBody.data.every((list: { isFavorite: boolean }) => list.isFavorite)).toBe(true);

    const others = await listsGET(
      request("http://localhost/api/lists?isFavorite=false&perPage=100", { userId: user.id }),
      collectionContext
    );
    const othersBody = await others.json();
    expect(othersBody.data).toEqual([
      { id: created[5].id, id_user: user.id, title: "List 6", isFavorite: false },
    ]);

    const invalid = await listsGET(
      request("http://localhost/api/lists?isFavorite=maybe", { userId: user.id }),
      collectionContext
    );
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toMatchObject({
      message: "isFavorite must be true or false",
    });
  });

  it("maps duplicate-title constraints to 409 through POST and PATCH", async () => {
    const user = await createUser();
    const work = await createList(user.id, "Work");
    const home = await createList(user.id, "Home");

    const duplicateCreate = await listsPOST(
      request("http://localhost/api/lists", {
        method: "POST",
        userId: user.id,
        body: JSON.stringify({ title: "Work" }),
      }),
      collectionContext
    );
    expect(duplicateCreate.status).toBe(409);
    expect(await duplicateCreate.json()).toMatchObject({
      title: "Conflict",
      origin: "lists",
      message: "A list with this title already exists",
    });

    const duplicateUpdate = await listPATCH(
      request(`http://localhost/api/lists/${home.id}`, {
        method: "PATCH",
        userId: user.id,
        body: JSON.stringify({ title: work.title }),
      }),
      idContext(home.id)
    );
    expect(duplicateUpdate.status).toBe(409);
    expect(await prisma.lists.findUnique({ where: { id: home.id } })).toMatchObject({ title: "Home" });
  });

  it("deleting a list through the API unassigns its tasks without deleting them", async () => {
    const user = await createUser();
    const list = await createList(user.id, "Work");
    const task = await createTask(user.id, { title: "Kept", id_list: list.id });

    const response = await listDELETE(
      request(`http://localhost/api/lists/${list.id}`, { method: "DELETE", userId: user.id }),
      idContext(list.id)
    );

    expect(response.status).toBe(204);
    expect(await prisma.tasks.findUnique({ where: { id: task.id } })).toMatchObject({
      id: task.id,
      title: "Kept",
      id_list: null,
    });
  });

  it("returns 401 without x-user-id and does not mutate data", async () => {
    const user = await createUser();
    const list = await createList(user.id, "Work");

    const unauthenticatedCreate = await listsPOST(
      request("http://localhost/api/lists", {
        method: "POST",
        userId: null,
        body: JSON.stringify({ title: "New" }),
      }),
      collectionContext
    );
    expect(unauthenticatedCreate.status).toBe(401);

    const unauthenticatedDelete = await listDELETE(
      request(`http://localhost/api/lists/${list.id}`, { method: "DELETE", userId: null }),
      idContext(list.id)
    );
    expect(unauthenticatedDelete.status).toBe(401);

    expect(await prisma.lists.findUnique({ where: { id: list.id } })).not.toBeNull();
    expect(await prisma.lists.count({ where: { id_user: user.id } })).toBe(1);
  });

  it("returns 403 for another user's list and 404 for a missing list", async () => {
    const user = await createUser();
    const other = await createUser();
    const otherList = await createList(other.id, "Private");

    const forbidden = await listGET(
      request(`http://localhost/api/lists/${otherList.id}`, { userId: user.id }),
      idContext(otherList.id)
    );
    expect(forbidden.status).toBe(403);
    expect(await forbidden.json()).toMatchObject({
      title: "Forbidden",
      origin: "lists",
      message: "You do not own this list",
    });

    const missingId = crypto.randomUUID();
    const missing = await listGET(
      request(`http://localhost/api/lists/${missingId}`, { userId: user.id }),
      idContext(missingId)
    );
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({
      origin: "lists",
      message: "List not found",
    });
  });

  it("validates JSON and query parameters through the route", async () => {
    const user = await createUser();

    const badJson = await listsPOST(
      request("http://localhost/api/lists", {
        method: "POST",
        userId: user.id,
        body: "{",
      }),
      collectionContext
    );
    expect(badJson.status).toBe(400);
    expect(await badJson.json()).toMatchObject({ message: "Invalid JSON body" });

    const badQuery = await listsGET(
      request("http://localhost/api/lists?page=0", { userId: user.id }),
      collectionContext
    );
    expect(badQuery.status).toBe(400);
    expect(await badQuery.json()).toMatchObject({
      message: "page must be a positive integer",
    });
    expect(await prisma.lists.count({ where: { id_user: user.id } })).toBe(0);
  });
});
