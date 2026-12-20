import { afterAll, describe, expect, it } from "vitest";
import {
  GET as tasksGET,
  POST as tasksPOST,
} from "@/app/api/tasks/route";
import {
  DELETE as taskDELETE,
  GET as taskGET,
  PATCH as taskPATCH,
} from "@/app/api/tasks/[id]/route";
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

describe("task routes with PostgreSQL", () => {
  it("creates a task through POST /api/tasks and persists it", async () => {
    const user = await createUser();
    const project = await createProject(user.id, "Work");

    const response = await tasksPOST(
      request("http://localhost/api/tasks", {
        method: "POST",
        userId: user.id,
        body: JSON.stringify({
          title: "  From route  ",
          deadline: "2026-02-03T10:30:00.000Z",
          id_project: project.id,
        }),
      }),
      collectionContext
    );

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body).toEqual({
      id: expect.any(String),
      id_user: user.id,
      title: "From route",
      deadline: "2026-02-03T10:30:00.000Z",
      is_done: false,
      id_project: project.id,
      project_title: "Work",
    });
    expect(body).not.toHaveProperty("projects");

    await expect(prisma.tasks.findUnique({ where: { id: body.id } })).resolves.toMatchObject({
      title: "From route",
      id_user: user.id,
      id_project: project.id,
    });
  });

  it("returns 401 without x-user-id and inserts nothing", async () => {
    const response = await tasksPOST(
      request("http://localhost/api/tasks", {
        method: "POST",
        userId: null,
        body: JSON.stringify({ title: "Nope", deadline: "2026-02-03T10:30:00.000Z" }),
      }),
      collectionContext
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      origin: "auth",
      message: "Authentication required",
    });
  });

  it("parses filters through GET /api/tasks against real rows", async () => {
    const user = await createUser();
    const other = await createUser();
    const project = await createProject(user.id, "Work");
    const doneInProject = await createTask(user.id, {
      title: "Done",
      deadline: new Date("2026-01-01T00:00:00.000Z"),
      is_done: true,
      id_project: project.id,
    });
    const openInProject = await createTask(user.id, {
      title: "Open",
      deadline: new Date("2026-01-02T00:00:00.000Z"),
      is_done: false,
      id_project: project.id,
    });
    const openUnassigned = await createTask(user.id, {
      title: "Unassigned",
      deadline: new Date("2026-01-03T00:00:00.000Z"),
      is_done: false,
      id_project: null,
    });
    await createTask(other.id, { title: "Other", deadline: new Date("2025-01-01T00:00:00.000Z") });

    const all = await tasksGET(request("http://localhost/api/tasks?page=1&perPage=2", { userId: user.id }), collectionContext);
    expect(all.status).toBe(200);
    const allBody = await all.json();
    expect(allBody.data.map((task: { id: string }) => task.id)).toEqual([
      doneInProject.id,
      openInProject.id,
    ]);
    expect(allBody.meta).toEqual({ page: 1, perPage: 2, total: 3, totalPage: 2 });

    const done = await tasksGET(request("http://localhost/api/tasks?is_done=true", { userId: user.id }), collectionContext);
    expect((await done.json()).data.map((task: { id: string }) => task.id)).toEqual([doneInProject.id]);

    const notTrue = await tasksGET(
      request("http://localhost/api/tasks?is_done=yes", { userId: user.id }),
      collectionContext
    );
    expect((await notTrue.json()).data.map((task: { id: string }) => task.id)).toEqual([
      openInProject.id,
      openUnassigned.id,
    ]);

    const inProject = await tasksGET(
      request(`http://localhost/api/tasks?id_project=${project.id}`, { userId: user.id }),
      collectionContext
    );
    expect((await inProject.json()).data.map((task: { id: string }) => task.id)).toEqual([
      doneInProject.id,
      openInProject.id,
    ]);

    const unassigned = await tasksGET(
      request("http://localhost/api/tasks?id_project=none", { userId: user.id }),
      collectionContext
    );
    expect((await unassigned.json()).data.map((task: { id: string }) => task.id)).toEqual([
      openUnassigned.id,
    ]);
  });

  it("gets, updates, and deletes a task through /api/tasks/[id]", async () => {
    const user = await createUser();
    const project = await createProject(user.id, "Work");
    const task = await createTask(user.id, { title: "Original", id_project: null });

    const fetched = await taskGET(
      request(`http://localhost/api/tasks/${task.id}`, { userId: user.id }),
      idContext(task.id)
    );
    expect(fetched.status).toBe(200);
    expect(await fetched.json()).toMatchObject({ id: task.id, title: "Original", id_project: null });

    const patched = await taskPATCH(
      request(`http://localhost/api/tasks/${task.id}`, {
        method: "PATCH",
        userId: user.id,
        body: JSON.stringify({
          title: "Updated",
          deadline: "2026-04-05T06:07:00.000Z",
          is_done: true,
          id_project: project.id,
        }),
      }),
      idContext(task.id)
    );
    expect(patched.status).toBe(200);
    expect(await patched.json()).toMatchObject({
      id: task.id,
      title: "Updated",
      deadline: "2026-04-05T06:07:00.000Z",
      is_done: true,
      id_project: project.id,
      project_title: "Work",
    });

    const deleted = await taskDELETE(
      request(`http://localhost/api/tasks/${task.id}`, { method: "DELETE", userId: user.id }),
      idContext(task.id)
    );
    expect(deleted.status).toBe(204);
    expect(await prisma.tasks.findUnique({ where: { id: task.id } })).toBeNull();
  });

  it("returns ownership and not-found errors through the route", async () => {
    const user = await createUser();
    const other = await createUser();
    const otherTask = await createTask(other.id, { title: "Private" });

    const forbidden = await taskGET(
      request(`http://localhost/api/tasks/${otherTask.id}`, { userId: user.id }),
      idContext(otherTask.id)
    );
    expect(forbidden.status).toBe(403);
    expect(await forbidden.json()).toMatchObject({
      title: "Forbidden",
      origin: "tasks",
      message: "You do not own this task",
    });

    const missingId = crypto.randomUUID();
    const missing = await taskGET(
      request(`http://localhost/api/tasks/${missingId}`, { userId: user.id }),
      idContext(missingId)
    );
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({
      origin: "tasks",
      message: "Task not found",
    });
  });

  it("maps invalid JSON and invalid query parameters before touching the database", async () => {
    const user = await createUser();

    const badJson = await taskPATCH(
      request("http://localhost/api/tasks/whatever", {
        method: "PATCH",
        userId: user.id,
        body: "{not-json",
      }),
      idContext(crypto.randomUUID())
    );
    expect(badJson.status).toBe(400);
    expect(await badJson.json()).toMatchObject({ message: "Invalid JSON body" });

    const badQuery = await tasksGET(
      request("http://localhost/api/tasks?perPage=0", { userId: user.id }),
      collectionContext
    );
    expect(badQuery.status).toBe(400);
    expect(await badQuery.json()).toMatchObject({
      message: "perPage must be an integer between 1 and 100",
    });
  });

  it("rejects a foreign project through POST /api/tasks", async () => {
    const user = await createUser();
    const other = await createUser();
    const otherProject = await createProject(other.id, "Private");

    const response = await tasksPOST(
      request("http://localhost/api/tasks", {
        method: "POST",
        userId: user.id,
        body: JSON.stringify({
          title: "Task",
          deadline: "2026-02-03T10:30:00.000Z",
          id_project: otherProject.id,
        }),
      }),
      collectionContext
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      message: "id_project must reference a project you own",
    });
    expect(await prisma.tasks.count({ where: { id_user: user.id } })).toBe(0);
  });
});
