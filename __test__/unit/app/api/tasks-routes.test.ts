import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/libs/AppError";

const service = vi.hoisted(() => ({
  listTasks: vi.fn(),
  createTask: vi.fn(),
  getTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
}));

vi.mock("@/service/task.service", () => service);

import {
  GET as tasksGET,
  POST as tasksPOST,
} from "@/app/api/tasks/route";
import {
  DELETE as taskDELETE,
  GET as taskGET,
  PATCH as taskPATCH,
} from "@/app/api/tasks/[id]/route";

const task = {
  id: "task-1",
  id_user: "user-1",
  title: "Task",
  deadline: "2026-01-02T15:04:00.000Z",
  is_done: false,
  id_project: null,
  project_title: null,
};

function get(url: string, userId: string | null = "user-1") {
  return new Request(url, {
    headers: userId ? { "x-user-id": userId } : {},
  });
}

function jsonRequest(method: string, body: string, userId: string | null = "user-1") {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (userId) headers["x-user-id"] = userId;
  return new Request("http://localhost/api/tasks", { method, headers, body });
}

const idContext = { params: Promise.resolve({ id: "task-1" }) };

describe("task routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/tasks", () => {
    it("returns 401 without x-user-id", async () => {
      const response = await tasksGET(get("http://localhost/api/tasks", null), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toMatchObject({
        origin: "auth",
        message: "Authentication required",
      });
      expect(service.listTasks).not.toHaveBeenCalled();
    });

    it("passes all query parameters through after parsing", async () => {
      service.listTasks.mockResolvedValue({ data: [task], meta: { page: 2, perPage: 5, total: 1, totalPage: 1 } });

      const response = await tasksGET(
        get("http://localhost/api/tasks?page=2&perPage=5&is_done=true&id_project=project-1"),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        data: [task],
        meta: { page: 2, perPage: 5, total: 1, totalPage: 1 },
      });
      expect(service.listTasks).toHaveBeenCalledWith("user-1", {
        page: 2,
        perPage: 5,
        is_done: true,
        id_project: "project-1",
      });
    });

    it("maps missing query parameters to undefined", async () => {
      service.listTasks.mockResolvedValue({ data: [], meta: { page: 1, perPage: 20, total: 0, totalPage: 0 } });

      await tasksGET(get("http://localhost/api/tasks"), { params: Promise.resolve({}) });

      expect(service.listTasks).toHaveBeenCalledWith("user-1", {
        page: undefined,
        perPage: undefined,
        is_done: undefined,
        id_project: undefined,
      });
    });

    it.each(["false", "TRUE", "1", ""])(
      "maps any present is_done value other than 'true' (%s) to false",
      async (value) => {
        service.listTasks.mockResolvedValue({ data: [], meta: { page: 1, perPage: 20, total: 0, totalPage: 0 } });

        await tasksGET(get(`http://localhost/api/tasks?is_done=${value}`), {
          params: Promise.resolve({}),
        });

        expect(service.listTasks.mock.calls[0][1].is_done).toBe(false);
      }
    );

    it.each(["null", "none"])("maps id_project=%s to null", async (value) => {
      service.listTasks.mockResolvedValue({ data: [], meta: { page: 1, perPage: 20, total: 0, totalPage: 0 } });

      await tasksGET(get(`http://localhost/api/tasks?id_project=${value}`), {
        params: Promise.resolve({}),
      });

      expect(service.listTasks.mock.calls[0][1].id_project).toBeNull();
    });

    it.each(["abc", "0", "-1", "1.5", "Infinity"])("rejects invalid page=%s", async (page) => {
      const response = await tasksGET(get(`http://localhost/api/tasks?page=${page}`), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "page must be a positive integer",
      });
      expect(service.listTasks).not.toHaveBeenCalled();
    });

    it.each(["abc", "0", "-1", "1.5", "101"])("rejects invalid perPage=%s", async (perPage) => {
      const response = await tasksGET(get(`http://localhost/api/tasks?perPage=${perPage}`), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "perPage must be an integer between 1 and 100",
      });
      expect(service.listTasks).not.toHaveBeenCalled();
    });
  });

  describe("POST /api/tasks", () => {
    it("creates a task and returns 201", async () => {
      service.createTask.mockResolvedValue(task);

      const response = await tasksPOST(
        jsonRequest("POST", JSON.stringify({ title: "Task", deadline: "2026-01-02T15:04:00.000Z" })),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(201);
      await expect(response.json()).resolves.toEqual(task);
      expect(service.createTask).toHaveBeenCalledWith("user-1", {
        title: "Task",
        deadline: "2026-01-02T15:04:00.000Z",
      });
    });

    it("returns 401 without x-user-id", async () => {
      const response = await tasksPOST(jsonRequest("POST", "{}", null), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(401);
      expect(service.createTask).not.toHaveBeenCalled();
    });

    it("returns 400 for malformed JSON", async () => {
      const response = await tasksPOST(jsonRequest("POST", "{"), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        title: "Bad Request",
        status: 400,
        origin: "validation",
        message: "Invalid JSON body",
      });
    });

    it("passes service validation errors through", async () => {
      service.createTask.mockRejectedValue(
        new AppError("Bad Request", 400, "validation", "title is required")
      );

      const response = await tasksPOST(jsonRequest("POST", "{}"), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "title is required",
      });
    });
  });

  describe("/api/tasks/[id]", () => {
    it.each([
      ["GET", () => taskGET(get("http://localhost/api/tasks/task-1", null), idContext)],
      ["PATCH", () => taskPATCH(jsonRequest("PATCH", "{}", null), idContext)],
      ["DELETE", () => taskDELETE(get("http://localhost/api/tasks/task-1", null), idContext)],
    ])("%s returns 401 without x-user-id", async (_method, call) => {
      const response = await call();

      expect(response.status).toBe(401);
      expect(service.getTask).not.toHaveBeenCalled();
      expect(service.updateTask).not.toHaveBeenCalled();
      expect(service.deleteTask).not.toHaveBeenCalled();
    });

    it("GET returns the task", async () => {
      service.getTask.mockResolvedValue(task);

      const response = await taskGET(get("http://localhost/api/tasks/task-1"), idContext);

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual(task);
      expect(service.getTask).toHaveBeenCalledWith("user-1", "task-1");
    });

    it("PATCH parses JSON and returns the updated task", async () => {
      service.updateTask.mockResolvedValue({ ...task, title: "Updated" });

      const response = await taskPATCH(
        jsonRequest("PATCH", JSON.stringify({ title: "Updated" })),
        idContext
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ ...task, title: "Updated" });
      expect(service.updateTask).toHaveBeenCalledWith("user-1", "task-1", { title: "Updated" });
    });

    it("PATCH returns 400 for malformed JSON", async () => {
      const response = await taskPATCH(jsonRequest("PATCH", "nope"), idContext);

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({ message: "Invalid JSON body" });
      expect(service.updateTask).not.toHaveBeenCalled();
    });

    it("DELETE returns 204 with an empty body", async () => {
      service.deleteTask.mockResolvedValue(undefined);

      const response = await taskDELETE(get("http://localhost/api/tasks/task-1"), idContext);

      expect(response.status).toBe(204);
      expect(await response.text()).toBe("");
      expect(service.deleteTask).toHaveBeenCalledWith("user-1", "task-1");
    });
  });
});
