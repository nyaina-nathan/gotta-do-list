import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/libs/AppError";

const service = vi.hoisted(() => ({
  listLists: vi.fn(),
  createList: vi.fn(),
  getList: vi.fn(),
  updateList: vi.fn(),
  deleteList: vi.fn(),
}));

vi.mock("@/service/list.service", () => service);

import {
  GET as listsGET,
  POST as listsPOST,
} from "@/app/api/lists/route";
import {
  DELETE as listDELETE,
  GET as listGET,
  PATCH as listPATCH,
} from "@/app/api/lists/[id]/route";

const list = { id: "list-1", id_user: "user-1", title: "Work" };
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

const idContext = { params: Promise.resolve({ id: "list-1" }) };

describe("list routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/lists", () => {
    it("returns 401 without x-user-id", async () => {
      const response = await listsGET(request("http://localhost/api/lists", { userId: null }), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toMatchObject({
        origin: "auth",
        message: "Authentication required",
      });
      expect(service.listLists).not.toHaveBeenCalled();
    });

    it("parses pagination and returns the service result", async () => {
      service.listLists.mockResolvedValue({ data: [list], meta });

      const response = await listsGET(
        request("http://localhost/api/lists?page=2&perPage=5"),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ data: [list], meta });
      expect(service.listLists).toHaveBeenCalledWith("user-1", { page: 2, perPage: 5 });
    });

    it("maps absent pagination parameters to undefined", async () => {
      service.listLists.mockResolvedValue({ data: [], meta: { ...meta, total: 0, totalPage: 0 } });

      await listsGET(request("http://localhost/api/lists"), { params: Promise.resolve({}) });

      expect(service.listLists).toHaveBeenCalledWith("user-1", {
        page: undefined,
        perPage: undefined,
      });
    });

    it.each(["abc", "0", "-1", "1.5", "Infinity"])("rejects invalid page=%s", async (page) => {
      const response = await listsGET(
        request(`http://localhost/api/lists?page=${page}`),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "page must be a positive integer",
      });
      expect(service.listLists).not.toHaveBeenCalled();
    });

    it.each(["abc", "0", "-1", "1.5", "101"])("rejects invalid perPage=%s", async (perPage) => {
      const response = await listsGET(
        request(`http://localhost/api/lists?perPage=${perPage}`),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "perPage must be an integer between 1 and 100",
      });
      expect(service.listLists).not.toHaveBeenCalled();
    });
  });

  describe("POST /api/lists", () => {
    it("creates a list and returns 201", async () => {
      service.createList.mockResolvedValue(list);

      const response = await listsPOST(
        request("http://localhost/api/lists", {
          method: "POST",
          body: JSON.stringify({ title: "Work" }),
        }),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(201);
      await expect(response.json()).resolves.toEqual(list);
      expect(service.createList).toHaveBeenCalledWith("user-1", { title: "Work" });
    });

    it("returns 401 without x-user-id", async () => {
      const response = await listsPOST(
        request("http://localhost/api/lists", { method: "POST", body: "{}", userId: null }),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(401);
      expect(service.createList).not.toHaveBeenCalled();
    });

    it("returns 400 for malformed JSON", async () => {
      const response = await listsPOST(
        request("http://localhost/api/lists", { method: "POST", body: "{" }),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        origin: "validation",
        message: "Invalid JSON body",
      });
    });

    it("passes conflicts through", async () => {
      service.createList.mockRejectedValue(
        new AppError("Conflict", 409, "lists", "A list with this title already exists")
      );

      const response = await listsPOST(
        request("http://localhost/api/lists", {
          method: "POST",
          body: JSON.stringify({ title: "Work" }),
        }),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(409);
      await expect(response.json()).resolves.toMatchObject({
        origin: "lists",
        message: "A list with this title already exists",
      });
    });
  });

  describe("/api/lists/[id]", () => {
    it.each([
      ["GET", () => listGET(request("http://localhost/api/lists/list-1", { userId: null }), idContext)],
      [
        "PATCH",
        () =>
          listPATCH(
            request("http://localhost/api/lists/list-1", {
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
          listDELETE(request("http://localhost/api/lists/list-1", { method: "DELETE", userId: null }), idContext),
      ],
    ])("%s returns 401 without x-user-id", async (_method, call) => {
      const response = await call();

      expect(response.status).toBe(401);
      expect(service.getList).not.toHaveBeenCalled();
      expect(service.updateList).not.toHaveBeenCalled();
      expect(service.deleteList).not.toHaveBeenCalled();
    });

    it("GET returns the list", async () => {
      service.getList.mockResolvedValue(list);

      const response = await listGET(request("http://localhost/api/lists/list-1"), idContext);

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual(list);
      expect(service.getList).toHaveBeenCalledWith("user-1", "list-1");
    });

    it("PATCH parses JSON and returns the updated list", async () => {
      service.updateList.mockResolvedValue({ ...list, title: "Renamed" });

      const response = await listPATCH(
        request("http://localhost/api/lists/list-1", {
          method: "PATCH",
          body: JSON.stringify({ title: "Renamed" }),
        }),
        idContext
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ ...list, title: "Renamed" });
      expect(service.updateList).toHaveBeenCalledWith("user-1", "list-1", { title: "Renamed" });
    });

    it("PATCH returns 400 for malformed JSON", async () => {
      const response = await listPATCH(
        request("http://localhost/api/lists/list-1", { method: "PATCH", body: "{" }),
        idContext
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({ message: "Invalid JSON body" });
      expect(service.updateList).not.toHaveBeenCalled();
    });

    it("DELETE returns 204 with an empty body", async () => {
      service.deleteList.mockResolvedValue(undefined);

      const response = await listDELETE(
        request("http://localhost/api/lists/list-1", { method: "DELETE" }),
        idContext
      );

      expect(response.status).toBe(204);
      expect(await response.text()).toBe("");
      expect(service.deleteList).toHaveBeenCalledWith("user-1", "list-1");
    });
  });
});
