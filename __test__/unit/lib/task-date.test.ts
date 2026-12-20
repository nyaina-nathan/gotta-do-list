import { afterEach, describe, expect, it, vi } from "vitest";
import { formatTaskDate, isoToDatetimeLocal, isOverdue } from "@/lib/task-date";
import type { TaskDto } from "@/types/task.types";

function task(overrides: Partial<TaskDto> = {}): TaskDto {
  return {
    id: "task-1",
    id_user: "user-1",
    title: "Task",
    deadline: "2026-01-02T15:04:00.000Z",
    is_done: false,
    id_project: null,
    project_title: null,
    ...overrides,
  };
}

describe("task-date", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("formats a deadline in US English with month, day, and 24-hour-independent time", () => {
    expect(formatTaskDate("2026-01-02T15:04:00.000Z")).toBe("Jan 2, 03:04 PM");
    expect(formatTaskDate("2026-12-31T00:05:00.000Z")).toBe("Dec 31, 12:05 AM");
  });

  it("converts an ISO timestamp to a local datetime-local value", () => {
    expect(isoToDatetimeLocal("2026-01-02T15:04:59.999Z")).toBe("2026-01-02T15:04");
    expect(isoToDatetimeLocal("2026-11-09T05:06:00.000Z")).toBe("2026-11-09T05:06");
  });

  it("treats tasks with a deadline before now as overdue", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-02T15:04:00.000Z"));

    expect(isOverdue(task({ deadline: "2026-01-02T15:03:59.999Z" }))).toBe(true);
    expect(isOverdue(task({ deadline: "2026-01-02T15:04:00.000Z" }))).toBe(false);
    expect(isOverdue(task({ deadline: "2026-01-02T15:04:00.001Z" }))).toBe(false);
  });

  it("never marks a completed task as overdue", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-02T15:04:00.000Z"));

    expect(isOverdue(task({ deadline: "2020-01-01T00:00:00.000Z", is_done: true }))).toBe(false);
  });
});
