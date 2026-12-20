import { afterAll, describe, expect, it } from "vitest";
import { GET as projectsGET, POST as projectsPOST } from "@/app/api/projects/route";
import {
  DELETE as projectDELETE,
  GET as projectGET,
  PATCH as projectPATCH,
} from "@/app/api/projects/[id]/route";
import { createProject, createTask, createUser, prisma } from "./support/db";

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

describe("project routes with PostgreSQL", () => {
  it("creates, lists, renames, and deletes a project through the API", async () => {
    const user = await createUser();

    const created = await projectsPOST(
      request("http://localhost/api/projects", {
        method: "POST",
        userId: user.id,
        body: JSON.stringify({ title: "  Work  " }),
      }),
      collectionContext
    );
    expect(created.status).toBe(201);
    const project = await created.json();
    expect(project).toEqual({ id: expect.any(String), id_user: user.id, title: "Work", isFavorite: false });

    const listed = await projectsGET(
      request("http://localhost/api/projects?page=1&perPage=5", { userId: user.id }),
      collectionContext
    );
    expect(listed.status).toBe(200);
    expect(await listed.json()).toEqual({
      data: [project],
      meta: { page: 1, perPage: 5, total: 1, totalPage: 1 },
    });

    const fetched = await projectGET(
      request(`http://localhost/api/projects/${project.id}`, { userId: user.id }),
      idContext(project.id)
    );
    expect(fetched.status).toBe(200);
    expect(await fetched.json()).toEqual(project);

    const renamed = await projectPATCH(
      request(`http://localhost/api/projects/${project.id}`, {
        method: "PATCH",
        userId: user.id,
        body: JSON.stringify({ title: "Job" }),
      }),
      idContext(project.id)
    );
    expect(renamed.status).toBe(200);
    expect(await renamed.json()).toEqual({ ...project, title: "Job" });

    const deleted = await projectDELETE(
      request(`http://localhost/api/projects/${project.id}`, { method: "DELETE", userId: user.id }),
      idContext(project.id)
    );
    expect(deleted.status).toBe(204);
    expect(await prisma.projects.findUnique({ where: { id: project.id } })).toBeNull();
  });

  it("paginates only the authenticated user's projects ordered by title", async () => {
    const user = await createUser();
    const other = await createUser();
    for (const title of ["Zulu", "Alpha", "Middle"]) {
      await createProject(user.id, title);
    }
    await createProject(other.id, "Other");

    const pageOne = await projectsGET(
      request("http://localhost/api/projects?page=1&perPage=2", { userId: user.id }),
      collectionContext
    );
    const body = await pageOne.json();
    expect(body.data.map((project: { title: string }) => project.title)).toEqual(["Alpha", "Middle"]);
    expect(body.meta).toEqual({ page: 1, perPage: 2, total: 3, totalPage: 2 });

    const pageTwo = await projectsGET(
      request("http://localhost/api/projects?page=2&perPage=2", { userId: user.id }),
      collectionContext
    );
    expect((await pageTwo.json()).data.map((project: { title: string }) => project.title)).toEqual(["Zulu"]);
  });

  it("pins and unpins projects through PATCH, enforces the limit, and filters with isFavorite", async () => {
    const user = await createUser();
    const created = [];
    for (let i = 1; i <= 6; i += 1) {
      created.push(await createProject(user.id, `Project ${i}`));
    }

    for (const project of created.slice(0, 5)) {
      const pinned = await projectPATCH(
        request(`http://localhost/api/projects/${project.id}`, {
          method: "PATCH",
          userId: user.id,
          body: JSON.stringify({ isFavorite: true }),
        }),
        idContext(project.id)
      );
      expect(pinned.status).toBe(200);
      expect(await pinned.json()).toMatchObject({ id: project.id, isFavorite: true });
    }

    const tooMany = await projectPATCH(
      request(`http://localhost/api/projects/${created[5].id}`, {
        method: "PATCH",
        userId: user.id,
        body: JSON.stringify({ isFavorite: true }),
      }),
      idContext(created[5].id)
    );
    expect(tooMany.status).toBe(409);
    expect(await tooMany.json()).toMatchObject({
      origin: "projects",
      message: "You can pin at most 5 projects",
    });

    const favorites = await projectsGET(
      request("http://localhost/api/projects?isFavorite=true&perPage=100", { userId: user.id }),
      collectionContext
    );
    const favoritesBody = await favorites.json();
    expect(favoritesBody.data).toHaveLength(5);
    expect(favoritesBody.data.every((project: { isFavorite: boolean }) => project.isFavorite)).toBe(true);

    const others = await projectsGET(
      request("http://localhost/api/projects?isFavorite=false&perPage=100", { userId: user.id }),
      collectionContext
    );
    const othersBody = await others.json();
    expect(othersBody.data).toEqual([
      { id: created[5].id, id_user: user.id, title: "Project 6", isFavorite: false },
    ]);

    const invalid = await projectsGET(
      request("http://localhost/api/projects?isFavorite=maybe", { userId: user.id }),
      collectionContext
    );
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toMatchObject({
      message: "isFavorite must be true or false",
    });
  });

  it("maps duplicate-title constraints to 409 through POST and PATCH", async () => {
    const user = await createUser();
    const work = await createProject(user.id, "Work");
    const home = await createProject(user.id, "Home");

    const duplicateCreate = await projectsPOST(
      request("http://localhost/api/projects", {
        method: "POST",
        userId: user.id,
        body: JSON.stringify({ title: "Work" }),
      }),
      collectionContext
    );
    expect(duplicateCreate.status).toBe(409);
    expect(await duplicateCreate.json()).toMatchObject({
      title: "Conflict",
      origin: "projects",
      message: "A project with this title already exists",
    });

    const duplicateUpdate = await projectPATCH(
      request(`http://localhost/api/projects/${home.id}`, {
        method: "PATCH",
        userId: user.id,
        body: JSON.stringify({ title: work.title }),
      }),
      idContext(home.id)
    );
    expect(duplicateUpdate.status).toBe(409);
    expect(await prisma.projects.findUnique({ where: { id: home.id } })).toMatchObject({ title: "Home" });
  });

  it("deleting a project through the API unassigns its tasks without deleting them", async () => {
    const user = await createUser();
    const project = await createProject(user.id, "Work");
    const task = await createTask(user.id, { title: "Kept", id_project: project.id });

    const response = await projectDELETE(
      request(`http://localhost/api/projects/${project.id}`, { method: "DELETE", userId: user.id }),
      idContext(project.id)
    );

    expect(response.status).toBe(204);
    expect(await prisma.tasks.findUnique({ where: { id: task.id } })).toMatchObject({
      id: task.id,
      title: "Kept",
      id_project: null,
    });
  });

  it("returns 401 without x-user-id and does not mutate data", async () => {
    const user = await createUser();
    const project = await createProject(user.id, "Work");

    const unauthenticatedCreate = await projectsPOST(
      request("http://localhost/api/projects", {
        method: "POST",
        userId: null,
        body: JSON.stringify({ title: "New" }),
      }),
      collectionContext
    );
    expect(unauthenticatedCreate.status).toBe(401);

    const unauthenticatedDelete = await projectDELETE(
      request(`http://localhost/api/projects/${project.id}`, { method: "DELETE", userId: null }),
      idContext(project.id)
    );
    expect(unauthenticatedDelete.status).toBe(401);

    expect(await prisma.projects.findUnique({ where: { id: project.id } })).not.toBeNull();
    expect(await prisma.projects.count({ where: { id_user: user.id } })).toBe(1);
  });

  it("returns 403 for another user's project and 404 for a missing project", async () => {
    const user = await createUser();
    const other = await createUser();
    const otherProject = await createProject(other.id, "Private");

    const forbidden = await projectGET(
      request(`http://localhost/api/projects/${otherProject.id}`, { userId: user.id }),
      idContext(otherProject.id)
    );
    expect(forbidden.status).toBe(403);
    expect(await forbidden.json()).toMatchObject({
      title: "Forbidden",
      origin: "projects",
      message: "You do not own this project",
    });

    const missingId = crypto.randomUUID();
    const missing = await projectGET(
      request(`http://localhost/api/projects/${missingId}`, { userId: user.id }),
      idContext(missingId)
    );
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({
      origin: "projects",
      message: "Project not found",
    });
  });

  it("validates JSON and query parameters through the route", async () => {
    const user = await createUser();

    const badJson = await projectsPOST(
      request("http://localhost/api/projects", {
        method: "POST",
        userId: user.id,
        body: "{",
      }),
      collectionContext
    );
    expect(badJson.status).toBe(400);
    expect(await badJson.json()).toMatchObject({ message: "Invalid JSON body" });

    const badQuery = await projectsGET(
      request("http://localhost/api/projects?page=0", { userId: user.id }),
      collectionContext
    );
    expect(badQuery.status).toBe(400);
    expect(await badQuery.json()).toMatchObject({
      message: "page must be a positive integer",
    });
    expect(await prisma.projects.count({ where: { id_user: user.id } })).toBe(0);
  });
});
