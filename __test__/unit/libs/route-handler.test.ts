import { describe, expect, it } from "vitest";
import { withErrorHandler } from "@/libs/route-handler";
import { AppError } from "@/libs/AppError";

const ctx = { params: Promise.resolve({}) };

describe("withErrorHandler", () => {
  it("returns the handler response unchanged", async () => {
    const response = new Response("ok", { status: 201 });
    const handler = withErrorHandler(async () => response);

    await expect(handler(new Request("http://localhost/test"), ctx)).resolves.toBe(response);
  });

  it("converts AppError instances into the error envelope", async () => {
    const handler = withErrorHandler(async () => {
      throw new AppError("Conflict", 409, "projects", "A project with this title already exists");
    });

    const response = await handler(new Request("http://localhost/test"), ctx);

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      title: "Conflict",
      status: 409,
      origin: "projects",
      message: "A project with this title already exists",
    });
  });

  it("converts unknown errors into the generic internal error response", async () => {
    const handler = withErrorHandler(async () => {
      throw new Error("database exploded");
    });

    const response = await handler(new Request("http://localhost/test"), ctx);

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      title: "Internal Server Error",
      status: 500,
      origin: "server",
      message: "An unexpected error occurred",
    });
  });
});
