import { describe, expect, it } from "vitest";
import { TASK_TONES, getTaskTone } from "@/lib/task-tone";

describe("getTaskTone", () => {
  it("returns a stable tone from the shared palette for the same task id", () => {
    const first = getTaskTone("task-1");

    expect(TASK_TONES).toContain(first);
    expect(getTaskTone("task-1")).toBe(first);
  });

  it("uses the full pastel palette across different ids", () => {
    const tones = new Set(
      Array.from({ length: 40 }, (_, index) => getTaskTone(`task-${index}`))
    );

    expect(tones).toEqual(new Set(TASK_TONES));
  });
});
