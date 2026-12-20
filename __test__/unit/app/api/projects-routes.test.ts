import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/libs/AppError";

const service = vi.hoisted(() => ({
  listProjects: vi.fn(),
  createProject: vi.fn(),
  getProject: vi.fn(),
  updateProject: vi.fn(),
  deleteProject: vi.fn(),
}));

vi.mock("@/service/project.service", () => service);

import {
  GET as projectsGET,
  POST as projectsPOST,
} from "@/app/api/projects/route";
import {
  DELETE as projectDELETE,
  GET as projectGET,
  PATCH as projectPATCH,
} from "@/app/api/projects/[id]/route";

const project = { id: "project-1", id_user: "user-1", title: "Work", isFavorite: false };
const meta = { page: 1, perPage: 20, total: 1, totalPage: 1 };

function request(
  url: string,
  options: { method?: string; body?: string; userId?: string | null } = {}
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.userId !== null) headers["x-user-id"] = options.userId ?? "user-1";
  return new Request(url, { method: options.method, headers, body: options.body });
}

const idContext = { params: Promise.resolve({ id: "project-1" }) };

describe("project routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/projects", () => {
    it("returns 401 without x-user-id", async () => {
      const response = await projectsGET(request("http://localhost/api/projects", { userId: null }), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toMatchObject({
        origin: "auth",
        message: "Authentication required",
      });
      expect(service.listProjects).not.toHaveBeenCalled();
    });

    it("parses pagination and returns the service result", async () => {
      service.listProjects.mockResolvedValue({ data: [project], meta });

      const response = await projectsGET(
        request("http://localhost/api/projects?page=2&perPage=5"),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ data: [project], meta });
      expect(service.listProjects).toHaveBeenCalledWith("user-1", {
        page: 2,
        perPage: 5,
        isFavorite: undefined,
      });
    });

    it("maps absent pagination parameters to undefined", async () => {
      service.listProjects.mockResolvedValue({ data: [], meta: { ...meta, total: 0, totalPage: 0 } });

      await projectsGET(request("http://localhost/api/projects"), { params: Promise.resolve({}) });

      expect(service.listProjects).toHaveBeenCalledWith("user-1", {
        page: undefined,
        perPage: undefined,
        isFavorite: undefined,
      });
    });

    it.each([
      ["true", true],
      ["false", false],
    ])("parses isFavorite=%s into %s", async (raw, expected) => {
      service.listProjects.mockResolvedValue({ data: [], meta: { ...meta, total: 0, totalPage: 0 } });

      const response = await projectsGET(
        request(`http://localhost/api/projects?isFavorite=${raw}`),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(200);
      expect(service.listProjects).toHaveBeenCalledWith("user-1", {
        page: undefined,
        perPage: undefined,
        isFavorite: expected,
      });
    });

    it.each(["maybe", "1", "TRUE", ""])("rejects invalid isFavorite=%s", async (isFavorite) => {
      const response = await projectsGET(
        request(`http://localhost/api/projects?isFavorite=${isFavorite}`),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "isFavorite must be true or false",
      });
      expect(service.listProjects).not.toHaveBeenCalled();
    });

    it.each(["abc", "0", "-1", "1.5", "Infinity"])("rejects invalid page=%s", async (page) => {
      const response = await projectsGET(
        request(`http://localhost/api/projects?page=${page}`),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "page must be a positive integer",
      });
      expect(service.listProjects).not.toHaveBeenCalled();
    });

    it.each(["abc", "0", "-1", "1.5", "101"])("rejects invalid perPage=%s", async (perPage) => {
      const response = await projectsGET(
        request(`http://localhost/api/projects?perPage=${perPage}`),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "perPage must be an integer between 1 and 100",
      });
      expect(service.listProjects).not.toHaveBeenCalled();
    });
  });

  describe("POST /api/projects", () => {
    it("creates a project and returns 201", async () => {
      service.createProject.mockResolvedValue(project);

      const response = await projectsPOST(
        request("http://localhost/api/projects", {
          method: "POST",
          body: JSON.stringify({ title: "Work" }),
        }),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(201);
      await expect(response.json()).resolves.toEqual(project);
      expect(service.createProject).toHaveBeenCalledWith("user-1", { title: "Work" });
    });

    it("returns 401 without x-user-id", async () => {
      const response = await projectsPOST(
        request("http://localhost/api/projects", { method: "POST", body: "{}", userId: null }),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(401);
      expect(service.createProject).not.toHaveBeenCalled();
    });

    it("returns 400 for malformed JSON", async () => {
      const response = await projectsPOST(
        request("http://localhost/api/projects", { method: "POST", body: "{" }),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "Invalid JSON body",
      });
    });

    it("passes conflicts through", async () => {
      service.createProject.mockRejectedValue(
        new AppError("Conflict", 409, "projects", "A project with this title already exists")
      );

      const response = await projectsPOST(
        request("http://localhost/api/projects", {
          method: "POST",
          body: JSON.stringify({ title: "Work" }),
        }),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(409);
      await expect(response.json()).resolves.toMatchObject({
        origin: "projects",
        message: "A project with this title already exists",
      });
    });
  });

  describe("/api/projects/[id]", () => {
    it.each([
      ["GET", () => projectGET(request("http://localhost/api/projects/project-1", { userId: null }), idContext)],
      [
        "PATCH",
        () =>
          projectPATCH(
            request("http://localhost/api/projects/project-1", {
              method: "PATCH",
              body: "{}",
              userId: null,
            }),
            idContext
          ),
      ],
      [
        "DELETE",
        () =>
          projectDELETE(request("http://localhost/api/projects/project-1", { method: "DELETE", userId: null }), idContext),
      ],
    ])("%s returns 401 without x-user-id", async (_method, call) => {
      const response = await call();

      expect(response.status).toBe(401);
      expect(service.getProject).not.toHaveBeenCalled();
      expect(service.updateProject).not.toHaveBeenCalled();
      expect(service.deleteProject).not.toHaveBeenCalled();
    });

    it("GET returns the project", async () => {
      service.getProject.mockResolvedValue(project);

      const response = await projectGET(request("http://localhost/api/projects/project-1"), idContext);

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual(project);
      expect(service.getProject).toHaveBeenCalledWith("user-1", "project-1");
    });

    it("PATCH parses JSON and returns the updated project", async () => {
      service.updateProject.mockResolvedValue({ ...project, title: "Renamed" });

      const response = await projectPATCH(
        request("http://localhost/api/projects/project-1", {
          method: "PATCH",
          body: JSON.stringify({ title: "Renamed" }),
        }),
        idContext
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ ...project, title: "Renamed" });
      expect(service.updateProject).toHaveBeenCalledWith("user-1", "project-1", { title: "Renamed" });
    });

    it("PATCH forwards isFavorite and returns the updated project", async () => {
      service.updateProject.mockResolvedValue({ ...project, isFavorite: true });

      const response = await projectPATCH(
        request("http://localhost/api/projects/project-1", {
          method: "PATCH",
          body: JSON.stringify({ isFavorite: true }),
        }),
        idContext
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ ...project, isFavorite: true });
      expect(service.updateProject).toHaveBeenCalledWith("user-1", "project-1", { isFavorite: true });
    });

    it("PATCH passes the 5-favorite limit conflict through", async () => {
      service.updateProject.mockRejectedValue(
        new AppError("Conflict", 409, "projects", "You can pin at most 5 projects")
      );

      const response = await projectPATCH(
        request("http://localhost/api/projects/project-1", {
          method: "PATCH",
          body: JSON.stringify({ isFavorite: true }),
        }),
        idContext
      );

      expect(response.status).toBe(409);
      await expect(response.json()).resolves.toMatchObject({
        origin: "projects",
        message: "You can pin at most 5 projects",
      });
    });

    it("PATCH returns 400 for malformed JSON", async () => {
      const response = await projectPATCH(
        request("http://localhost/api/projects/project-1", { method: "PATCH", body: "{" }),
        idContext
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({ message: "Invalid JSON body" });
      expect(service.updateProject).not.toHaveBeenCalled();
    });

    it("DELETE returns 204 with an empty body", async () => {
      service.deleteProject.mockResolvedValue(undefined);

      const response = await projectDELETE(
        request("http://localhost/api/projects/project-1", { method: "DELETE" }),
        idContext
      );

      expect(response.status).toBe(204);
      expect(await response.text()).toBe("");
      expect(service.deleteProject).toHaveBeenCalledWith("user-1", "project-1");
    });
  });
});
