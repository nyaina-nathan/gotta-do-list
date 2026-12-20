import { afterAll, describe, expect, it } from "vitest";
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from "@/service/project.service";
import { createProject as seedProject, createTask, createUser, prisma } from "./support/db";
import { getTask } from "@/service/task.service";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("project.service with PostgreSQL", () => {
  it("creates, reads, updates, and deletes a project", async () => {
    const user = await createUser();

    const created = await createProject(user.id, { title: "  Work  " });
    expect(created).toEqual({ id: created.id, id_user: user.id, title: "Work", isFavorite: false });

    await expect(getProject(user.id, created.id)).resolves.toEqual(created);

    const updated = await updateProject(user.id, created.id, { title: "  Job  " });
    expect(updated).toEqual({ id: created.id, id_user: user.id, title: "Job", isFavorite: false });
    await expect(getProject(user.id, created.id)).resolves.toEqual(updated);

    await deleteProject(user.id, created.id);
    await expect(getProject(user.id, created.id)).rejects.toMatchObject({
      status: 404,
      origin: "projects",
      message: "Project not found",
    });
  });

  it("lists only the user's projects ordered by title with pagination metadata", async () => {
    const user = await createUser();
    const other = await createUser();
    for (const title of ["Zulu", "Alpha", "Middle"]) {
      await seedProject(user.id, title);
    }
    await seedProject(other.id, "Other");

    const firstPage = await listProjects(user.id, { page: 1, perPage: 2 });

    expect(firstPage).toEqual({
      data: [
        { id: expect.any(String), id_user: user.id, title: "Alpha", isFavorite: false },
        { id: expect.any(String), id_user: user.id, title: "Middle", isFavorite: false },
      ],
      meta: { page: 1, perPage: 2, total: 3, totalPage: 2 },
    });

    const secondPage = await listProjects(user.id, { page: 2, perPage: 2 });
    expect(secondPage.data.map((project) => project.title)).toEqual(["Zulu"]);
    expect(secondPage.meta).toEqual({ page: 2, perPage: 2, total: 3, totalPage: 2 });

    const outOfRange = await listProjects(user.id, { page: 5, perPage: 2 });
    expect(outOfRange).toEqual({
      data: [],
      meta: { page: 5, perPage: 2, total: 3, totalPage: 2 },
    });
  });

  it("returns totalPage 0 for an empty result", async () => {
    const user = await createUser();

    await expect(listProjects(user.id, {})).resolves.toEqual({
      data: [],
      meta: { page: 1, perPage: 20, total: 0, totalPage: 0 },
    });
  });

  it("filters projects by favorite status", async () => {
    const user = await createUser();
    const pinned = await seedProject(user.id, "Pinned");
    await seedProject(user.id, "Regular");
    await updateProject(user.id, pinned.id, { isFavorite: true });

    const favorites = await listProjects(user.id, { isFavorite: true });
    expect(favorites.data.map((project) => project.title)).toEqual(["Pinned"]);
    expect(favorites.data[0].isFavorite).toBe(true);
    expect(favorites.meta.total).toBe(1);

    const others = await listProjects(user.id, { isFavorite: false });
    expect(others.data.map((project) => project.title)).toEqual(["Regular"]);
    expect(others.data[0].isFavorite).toBe(false);
    expect(others.meta.total).toBe(1);
  });

  it("allows pinning up to 5 projects and rejects the 6th", async () => {
    const user = await createUser();
    const created = [];
    for (let i = 1; i <= 6; i += 1) {
      created.push(await seedProject(user.id, `Project ${i}`));
    }

    for (const project of created.slice(0, 5)) {
      await expect(updateProject(user.id, project.id, { isFavorite: true })).resolves.toMatchObject({
        isFavorite: true,
      });
    }

    await expect(updateProject(user.id, created[5].id, { isFavorite: true })).rejects.toMatchObject({
      status: 409,
      origin: "projects",
      message: "You can pin at most 5 projects",
    });
    expect(await prisma.projects.findUnique({ where: { id: created[5].id } })).toMatchObject({
      is_favorite: false,
    });

    await expect(updateProject(user.id, created[0].id, { isFavorite: false })).resolves.toMatchObject({
      isFavorite: false,
    });
    await expect(updateProject(user.id, created[5].id, { isFavorite: true })).resolves.toMatchObject({
      isFavorite: true,
    });
  });

  it("enforces per-user title uniqueness while allowing the same title for another user", async () => {
    const user = await createUser();
    const other = await createUser();
    await seedProject(user.id, "Work");

    await expect(createProject(user.id, { title: "Work" })).rejects.toMatchObject({
      status: 409,
      origin: "projects",
      message: "A project with this title already exists",
    });
    await expect(seedProject(other.id, "Work")).resolves.toMatchObject({ title: "Work" });

    const second = await seedProject(user.id, "Home");
    await expect(updateProject(user.id, second.id, { title: "Work" })).rejects.toMatchObject({
      status: 409,
      origin: "projects",
      message: "A project with this title already exists",
    });
  });

  it("returns 404 for a missing project and 403 for another user's project", async () => {
    const user = await createUser();
    const other = await createUser();
    const otherProject = await seedProject(other.id, "Private");

    await expect(getProject(user.id, crypto.randomUUID())).rejects.toMatchObject({
      status: 404,
      origin: "projects",
      message: "Project not found",
    });
    await expect(getProject(user.id, otherProject.id)).rejects.toMatchObject({
      status: 403,
      origin: "projects",
      message: "You do not own this project",
    });
    await expect(updateProject(user.id, otherProject.id, { title: "Stolen" })).rejects.toMatchObject({
      status: 403,
      message: "You do not own this project",
    });
    await expect(deleteProject(user.id, otherProject.id)).rejects.toMatchObject({
      status: 403,
      message: "You do not own this project",
    });
    expect(await prisma.projects.findUnique({ where: { id: otherProject.id } })).toMatchObject({
      title: "Private",
    });
  });

  it("deleting a project keeps its tasks and clears their project assignment", async () => {
    const user = await createUser();
    const project = await seedProject(user.id, "Work");
    const task = await createTask(user.id, { title: "Kept", id_project: project.id });
    const unassigned = await createTask(user.id, { title: "Already free", id_project: null });

    await deleteProject(user.id, project.id);

    const kept = await getTask(user.id, task.id);
    expect(kept).toMatchObject({
      id: task.id,
      title: "Kept",
      id_project: null,
      project_title: null,
    });
    await expect(getTask(user.id, unassigned.id)).resolves.toMatchObject({
      id: unassigned.id,
      id_project: null,
    });
    expect(await prisma.projects.findUnique({ where: { id: project.id } })).toBeNull();
  });
});
