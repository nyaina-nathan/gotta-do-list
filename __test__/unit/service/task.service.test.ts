import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/libs/AppError";

const prismaMock = vi.hoisted(() => ({
  tasks: {
    count: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  projects: {
    findUnique: vi.fn(),
  },
}));

vi.mock("@/libs/prisma", () => ({ prisma: prismaMock }));

import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from "@/service/task.service";

const deadline = new Date("2026-02-03T10:30:00.000Z");
const taskRow = {
  id: "task-1",
  id_user: "user-1",
  title: "Write tests",
  deadline,
  is_done: true,
  id_project: "project-1",
  projects: { title: "Work" },
};
const taskDto = {
  id: "task-1",
  id_user: "user-1",
  title: "Write tests",
  deadline: deadline.toISOString(),
  is_done: true,
  id_project: "project-1",
  project_title: "Work",
};

async function expectError(
  promise: Promise<unknown>,
  expected: { status: number; origin: string; message: string }
) {
  const error = await promise.catch((caught) => caught);
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject(expected);
}

describe("task.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("listTasks", () => {
    it("uses defaults, no optional filters, orders by deadline, and returns totalPage 0 when empty", async () => {
      prismaMock.tasks.count.mockResolvedValue(0);
      prismaMock.tasks.findMany.mockResolvedValue([]);

      const result = await listTasks("user-1", {});

      expect(prismaMock.tasks.count).toHaveBeenCalledWith({
        where: { id_user: "user-1" },
      });
      expect(prismaMock.tasks.findMany).toHaveBeenCalledWith({
        where: { id_user: "user-1" },
        orderBy: { deadline: "asc" },
        skip: 0,
        take: 20,
        include: { projects: { select: { title: true } } },
      });
      expect(result).toEqual({
        data: [],
        meta: { page: 1, perPage: 20, total: 0, totalPage: 0 },
      });
    });

    it("keeps false and null filters instead of dropping them", async () => {
      prismaMock.tasks.count.mockResolvedValue(1);
      prismaMock.tasks.findMany.mockResolvedValue([taskRow]);

      const result = await listTasks("user-1", {
        page: 2,
        perPage: 1,
        is_done: false,
        id_project: null,
      });

      expect(prismaMock.tasks.findMany).toHaveBeenCalledWith({
        where: { id_user: "user-1", is_done: false, id_project: null },
        orderBy: { deadline: "asc" },
        skip: 1,
        take: 1,
        include: { projects: { select: { title: true } } },
      });
      expect(result).toEqual({
        data: [taskDto],
        meta: { page: 2, perPage: 1, total: 1, totalPage: 1 },
      });
    });

    it("includes only the provided filters", async () => {
      prismaMock.tasks.count.mockResolvedValue(2);
      prismaMock.tasks.findMany.mockResolvedValue([]);

      await listTasks("user-1", { is_done: true, id_project: "project-1" });

      expect(prismaMock.tasks.findMany.mock.calls[0][0].where).toEqual({
        id_user: "user-1",
        is_done: true,
        id_project: "project-1",
      });
    });

    it("maps nullable fields in rows to DTO defaults", async () => {
      prismaMock.tasks.count.mockResolvedValue(1);
      prismaMock.tasks.findMany.mockResolvedValue([
        { ...taskRow, is_done: null, id_project: null, projects: null },
      ]);

      const result = await listTasks("user-1", {});

      expect(result.data[0]).toEqual({
        ...taskDto,
        is_done: false,
        id_project: null,
        project_title: null,
      });
    });

    it("rejects page below 1", async () => {
      await expectError(listTasks("user-1", { page: 0 }), {
        status: 400,
        origin: "validation",
        message: "page must be >= 1",
      });
    });

    it.each([0, 101])("rejects perPage %s", async (perPage) => {
      await expectError(listTasks("user-1", { perPage }), {
        status: 400,
        origin: "validation",
        message: "perPage must be between 1 and 100",
      });
    });
  });

  describe("createTask", () => {
    beforeEach(() => {
      prismaMock.projects.findUnique.mockResolvedValue({ id: "project-1", id_user: "user-1" });
      prismaMock.tasks.create.mockResolvedValue(taskRow);
    });

    it("trims title, parses the deadline, applies defaults, and returns a DTO", async () => {
      const result = await createTask("user-1", {
        title: "  Write tests  ",
        deadline: " 2026-02-03T10:30:00.000Z ",
      });

      expect(prismaMock.tasks.create).toHaveBeenCalledWith({
        data: {
          id_user: "user-1",
          title: "Write tests",
          deadline,
          is_done: false,
          id_project: undefined,
        },
        include: { projects: { select: { title: true } } },
      });
      expect(result).toEqual(taskDto);
    });

    it("accepts explicit values and validates that the project belongs to the user", async () => {
      await createTask("user-1", {
        title: "Task",
        deadline: "2026-02-03T10:30:00.000Z",
        is_done: true,
        id_project: "project-1",
      });

      expect(prismaMock.projects.findUnique).toHaveBeenCalledWith({ where: { id: "project-1" } });
      expect(prismaMock.tasks.create).toHaveBeenCalledWith({
        data: {
          id_user: "user-1",
          title: "Task",
          deadline,
          is_done: true,
          id_project: "project-1",
        },
        include: { projects: { select: { title: true } } },
      });
    });

    it("skips the project lookup for explicit null and passes undefined to Prisma", async () => {
      await createTask("user-1", {
        title: "Task",
        deadline: "2026-02-03T10:30:00.000Z",
        id_project: null,
      });

      expect(prismaMock.projects.findUnique).not.toHaveBeenCalled();
      expect(prismaMock.tasks.create.mock.calls[0][0].data.id_project).toBeUndefined();
    });

    it.each([
      [{ deadline: "2026-02-03T10:30:00.000Z" }, "title is required"],
      [{ title: "   ", deadline: "2026-02-03T10:30:00.000Z" }, "title is required"],
      [{ title: "Task" }, "deadline is required"],
      [{ title: "Task", deadline: "   " }, "deadline is required"],
    ])("rejects missing title or deadline", async (input, message) => {
      await expectError(createTask("user-1", input), {
        status: 400,
        origin: "validation",
        message,
      });
    });

    it("rejects an invalid deadline", async () => {
      await expectError(
        createTask("user-1", { title: "Task", deadline: "not-a-date" }),
        {
          status: 400,
          origin: "validation",
          message: "deadline must be a valid date-time",
        }
      );
    });

    it("rejects unknown fields", async () => {
      await expectError(
        createTask("user-1", {
          title: "Task",
          deadline: "2026-02-03T10:30:00.000Z",
          extra: true,
        }),
        {
          status: 400,
          origin: "validation",
          message: "unknown field: extra",
        }
      );
    });

    it("ignores non-boolean is_done and non-string, non-null id_project", async () => {
      await createTask("user-1", {
        title: "Task",
        deadline: "2026-02-03T10:30:00.000Z",
        is_done: "yes",
        id_project: 42,
      });

      expect(prismaMock.projects.findUnique).not.toHaveBeenCalled();
      expect(prismaMock.tasks.create.mock.calls[0][0].data).toMatchObject({
        is_done: false,
        id_project: undefined,
      });
    });

    it.each([
      [null],
      [{ id: "project-1", id_user: "user-2" }],
    ])("rejects a missing or foreign project", async (project) => {
      prismaMock.projects.findUnique.mockResolvedValue(project);

      await expectError(
        createTask("user-1", {
          title: "Task",
          deadline: "2026-02-03T10:30:00.000Z",
          id_project: "project-1",
        }),
        {
          status: 400,
          origin: "validation",
          message: "id_project must reference a project you own",
        }
      );
      expect(prismaMock.tasks.create).not.toHaveBeenCalled();
    });
  });

  describe("getTask", () => {
    it("returns a DTO including the project title", async () => {
      prismaMock.tasks.findUnique.mockResolvedValue(taskRow);

      await expect(getTask("user-1", "task-1")).resolves.toEqual(taskDto);
      expect(prismaMock.tasks.findUnique).toHaveBeenCalledWith({
        where: { id: "task-1" },
        include: { projects: { select: { title: true } } },
      });
    });

    it("returns 404 before ownership when the task does not exist", async () => {
      prismaMock.tasks.findUnique.mockResolvedValue(null);

      await expectError(getTask("user-1", "missing"), {
        status: 404,
        origin: "tasks",
        message: "Task not found",
      });
    });

    it("returns forbidden for another user's task", async () => {
      prismaMock.tasks.findUnique.mockResolvedValue({ ...taskRow, id_user: "user-2" });

      await expectError(getTask("user-1", "task-1"), {
        status: 403,
        origin: "tasks",
        message: "You do not own this task",
      });
    });
  });

  describe("updateTask", () => {
    beforeEach(() => {
      prismaMock.tasks.findUnique.mockResolvedValue(taskRow);
      prismaMock.tasks.update.mockResolvedValue(taskRow);
      prismaMock.projects.findUnique.mockResolvedValue({ id: "project-2", id_user: "user-1" });
    });

    it("updates only the supplied fields and returns a DTO", async () => {
      const nextDeadline = new Date("2026-03-04T12:00:00.000Z");
      prismaMock.tasks.update.mockResolvedValue({
        ...taskRow,
        title: "Updated",
        deadline: nextDeadline,
        is_done: false,
        id_project: null,
        projects: null,
      });

      const result = await updateTask("user-1", "task-1", {
        title: "  Updated  ",
        deadline: "2026-03-04T12:00:00.000Z",
        is_done: false,
        id_project: null,
      });

      expect(prismaMock.tasks.update).toHaveBeenCalledWith({
        where: { id: "task-1" },
        data: {
          title: "Updated",
          deadline: nextDeadline,
          is_done: false,
          id_project: null,
        },
        include: { projects: { select: { title: true } } },
      });
      expect(result).toEqual({
        ...taskDto,
        title: "Updated",
        deadline: nextDeadline.toISOString(),
        is_done: false,
        id_project: null,
        project_title: null,
      });
    });

    it("validates and updates id_project when it is a string", async () => {
      await updateTask("user-1", "task-1", { id_project: "project-2" });

      expect(prismaMock.projects.findUnique).toHaveBeenCalledWith({ where: { id: "project-2" } });
      expect(prismaMock.tasks.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { id_project: "project-2" } })
      );
    });

    it("rejects a missing or foreign project", async () => {
      prismaMock.projects.findUnique.mockResolvedValue({ id: "project-2", id_user: "user-2" });

      await expectError(updateTask("user-1", "task-1", { id_project: "project-2" }), {
        status: 400,
        origin: "validation",
        message: "id_project must reference a project you own",
      });
      expect(prismaMock.tasks.update).not.toHaveBeenCalled();
    });

    it("rejects an id_project that is neither a string nor null", async () => {
      await expectError(updateTask("user-1", "task-1", { id_project: 42 }), {
        status: 400,
        origin: "validation",
        message: "id_project must be a string or null",
      });
    });

    it("rejects unknown fields", async () => {
      await expectError(updateTask("user-1", "task-1", { title: "X", nope: 1 }), {
        status: 400,
        origin: "validation",
        message: "unknown field: nope",
      });
    });

    it("rejects an empty body", async () => {
      await expectError(updateTask("user-1", "task-1", {}), {
        status: 400,
        origin: "validation",
        message: "at least one field must be provided",
      });
    });

    it.each([{ title: "" }, { title: "   " }, { title: 42 }])(
      "rejects an empty or non-string title",
      async (input) => {
        await expectError(updateTask("user-1", "task-1", input), {
          status: 400,
          origin: "validation",
          message: "title must not be empty",
        });
      }
    );

    it("rejects an invalid deadline", async () => {
      await expectError(updateTask("user-1", "task-1", { deadline: "nope" }), {
        status: 400,
        origin: "validation",
        message: "deadline must be a valid date-time",
      });
    });

    it("rejects a non-boolean is_done", async () => {
      await expectError(updateTask("user-1", "task-1", { is_done: "true" }), {
        status: 400,
        origin: "validation",
        message: "is_done must be a boolean",
      });
    });

    it("checks task ownership before validating the body", async () => {
      prismaMock.tasks.findUnique.mockResolvedValue({ ...taskRow, id_user: "user-2" });

      await expectError(updateTask("user-1", "task-1", {}), {
        status: 403,
        origin: "tasks",
        message: "You do not own this task",
      });
      expect(prismaMock.tasks.update).not.toHaveBeenCalled();
    });
  });

  describe("deleteTask", () => {
    it("checks ownership and deletes the task", async () => {
      prismaMock.tasks.findUnique.mockResolvedValue(taskRow);
      prismaMock.tasks.delete.mockResolvedValue({});

      await deleteTask("user-1", "task-1");

      expect(prismaMock.tasks.delete).toHaveBeenCalledWith({ where: { id: "task-1" } });
    });

    it("does not delete a task the user does not own", async () => {
      prismaMock.tasks.findUnique.mockResolvedValue({ ...taskRow, id_user: "user-2" });

      await expectError(deleteTask("user-1", "task-1"), {
        status: 403,
        origin: "tasks",
        message: "You do not own this task",
      });
      expect(prismaMock.tasks.delete).not.toHaveBeenCalled();
    });
  });
});
