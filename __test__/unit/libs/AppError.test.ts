import { describe, expect, it } from "vitest";
import { AppError } from "@/libs/AppError";

describe("AppError", () => {
  it("stores the title, status, origin, and message", () => {
    const error = new AppError("Bad Request", 400, "validation", "title is required");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("Error");
    expect(error.message).toBe("title is required");
    expect(error.title).toBe("Bad Request");
    expect(error.status).toBe(400);
    expect(error.origin).toBe("validation");
  });
});
