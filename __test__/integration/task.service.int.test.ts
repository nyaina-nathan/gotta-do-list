import { afterAll, describe, expect, it } from "vitest";
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from "@/service/task.service";
import { createProject, createTask as seedTask, createUser, prisma } from "./support/db";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("task.service with PostgreSQL", () => {
  it("creates a task with a project and returns the joined project title", async () => {
    const user = await createUser();
    const project = await createProject(user.id, "Work");

    const created = await createTask(user.id, {
      title: "  Write tests  ",
      deadline: "2026-02-03T10:30:00.000Z",
      is_done: true,
      id_project: project.id,
    });

    expect(created).toEqual({
      id: expect.any(String),
      id_user: user.id,
      title: "Write tests",
      deadline: "2026-02-03T10:30:00.000Z",
      is_done: true,
      id_project: project.id,
      project_title: "Work",
    });
    await expect(getTask(user.id, created.id)).resolves.toEqual(created);
  });

  it("creates an unassigned task with is_done defaulting to false", async () => {
    const user = await createUser();

    const created = await createTask(user.id, {
      title: "No project",
      deadline: "2026-02-03T10:30:00.000Z",
    });

    expect(created).toMatchObject({ is_done: false, id_project: null, project_title: null });
  });

  it("rejects a project owned by another user without inserting the task", async () => {
    const user = await createUser();
    const other = await createUser();
    const otherProject = await createProject(other.id, "Private");

    await expect(
      createTask(user.id, {
        title: "Task",
        deadline: "2026-02-03T10:30:00.000Z",
        id_project: otherProject.id,
      })
    ).rejects.toMatchObject({
      status: 400,
      origin: "validation",
      message: "id_project must reference a project you own",
    });

    expect(await prisma.tasks.count({ where: { id_user: user.id } })).toBe(0);
  });

  it("lists tasks ordered by deadline with combined filters and pagination", async () => {
    const user = await createUser();
    const other = await createUser();
    const project = await createProject(user.id, "Work");
    const otherProject = await createProject(other.id, "Other");

    const first = await seedTask(user.id, {
      title: "First",
      deadline: new Date("2026-01-01T00:00:00.000Z"),
      is_done: true,
      id_project: project.id,
    });
    const second = await seedTask(user.id, {
      title: "Second",
      deadline: new Date("2026-01-02T00:00:00.000Z"),
      is_done: false,
      id_project: project.id,
    });
    const third = await seedTask(user.id, {
      title: "Third",
      deadline: new Date("2026-01-03T00:00:00.000Z"),
      is_done: false,
      id_project: null,
    });
    await seedTask(other.id, {
      title: "Other",
      deadline: new Date("2025-01-01T00:00:00.000Z"),
      id_project: otherProject.id,
    });

    const page = await listTasks(user.id, { page: 1, perPage: 2 });
    expect(page.data.map((task) => task.id)).toEqual([first.id, second.id]);
    expect(page.data[0]).toMatchObject({
      title: "First",
      deadline: "2026-01-01T00:00:00.000Z",
      is_done: true,
      id_project: project.id,
      project_title: "Work",
    });
    expect(page.meta).toEqual({ page: 1, perPage: 2, total: 3, totalPage: 2 });

    const pageTwo = await listTasks(user.id, { page: 2, perPage: 2 });
    expect(pageTwo.data.map((task) => task.id)).toEqual([third.id]);
    expect(pageTwo.meta).toEqual({ page: 2, perPage: 2, total: 3, totalPage: 2 });

    const done = await listTasks(user.id, { is_done: true });
    expect(done.data.map((task) => task.id)).toEqual([first.id]);

    const active = await listTasks(user.id, { is_done: false });
    expect(active.data.map((task) => task.id)).toEqual([second.id, third.id]);

    const inProject = await listTasks(user.id, { id_project: project.id });
    expect(inProject.data.map((task) => task.id)).toEqual([first.id, second.id]);

    const withoutProject = await listTasks(user.id, { id_project: null });
    expect(withoutProject.data.map((task) => task.id)).toEqual([third.id]);
  });

  it("returns totalPage 0 for an empty task list and maps null is_done to false", async () => {
    const user = await createUser();

    await expect(listTasks(user.id, {})).resolves.toEqual({
      data: [],
      meta: { page: 1, perPage: 20, total: 0, totalPage: 0 },
    });

    const nullable = await prisma.tasks.create({
      data: {
        id_user: user.id,
        title: "Legacy null",
        deadline: new Date("2026-01-01T00:00:00.000Z"),
        is_done: null,
      },
    });

    const result = await listTasks(user.id, {});
    expect(result.data[0]).toMatchObject({ id: nullable.id, is_done: false });
  });

  it("updates title, deadline, status, and project assignment", async () => {
    const user = await createUser();
    const project = await createProject(user.id, "Work");
    const task = await seedTask(user.id, { title: "Old", id_project: null });

    const updated = await updateTask(user.id, task.id, {
      title: "  New  ",
      deadline: "2026-03-04T12:00:00.000Z",
      is_done: true,
      id_project: project.id,
    });

    expect(updated).toEqual({
      id: task.id,
      id_user: user.id,
      title: "New",
      deadline: "2026-03-04T12:00:00.000Z",
      is_done: true,
      id_project: project.id,
      project_title: "Work",
    });

    const unassigned = await updateTask(user.id, task.id, { id_project: null });
    expect(unassigned).toMatchObject({ id_project: null, project_title: null, is_done: true });

    const persisted = await prisma.tasks.findUniqueOrThrow({ where: { id: task.id } });
    expect(persisted).toMatchObject({ title: "New", is_done: true, id_project: null });
  });

  it("rejects assigning a task to another user's project and leaves the task unchanged", async () => {
    const user = await createUser();
    const other = await createUser();
    const otherProject = await createProject(other.id, "Private");
    const task = await seedTask(user.id, { title: "Mine" });

    await expect(updateTask(user.id, task.id, { id_project: otherProject.id })).rejects.toMatchObject({
      status: 400,
      origin: "validation",
      message: "id_project must reference a project you own",
    });

    expect(await prisma.tasks.findUnique({ where: { id: task.id } })).toMatchObject({
      title: "Mine",
      id_project: null,
    });
  });

  it("returns 404 for a missing task and 403 for another user's task", async () => {
    const user = await createUser();
    const other = await createUser();
    const otherTask = await seedTask(other.id, { title: "Private" });

    await expect(getTask(user.id, crypto.randomUUID())).rejects.toMatchObject({
      status: 404,
      origin: "tasks",
      message: "Task not found",
    });
    await expect(getTask(user.id, otherTask.id)).rejects.toMatchObject({
      status: 403,
      origin: "tasks",
      message: "You do not own this task",
    });
    await expect(updateTask(user.id, otherTask.id, { title: "Stolen" })).rejects.toMatchObject({
      status: 403,
      message: "You do not own this task",
    });
    await expect(deleteTask(user.id, otherTask.id)).rejects.toMatchObject({
      status: 403,
      message: "You do not own this task",
    });
    expect(await prisma.tasks.findUnique({ where: { id: otherTask.id } })).toMatchObject({
      title: "Private",
    });
  });

  it("deletes a task owned by the user", async () => {
    const user = await createUser();
    const task = await seedTask(user.id, { title: "Delete me" });

    await deleteTask(user.id, task.id);

    expect(await prisma.tasks.findUnique({ where: { id: task.id } })).toBeNull();
  });
});
