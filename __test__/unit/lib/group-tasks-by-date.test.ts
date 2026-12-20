import { describe, expect, it } from "vitest";
import { groupTasksByDate } from "@/lib/group-tasks-by-date";
import type { TaskDto } from "@/types/task.types";

function task(overrides: Partial<TaskDto> & { id: string; deadline: string }): TaskDto {
  return {
    id_user: "user-1",
    title: overrides.id,
    is_done: false,
    id_project: null,
    project_title: null,
    ...overrides,
  };
}

describe("groupTasksByDate", () => {
  const now = new Date("2026-12-20T12:00:00.000Z");

  it("puts incomplete past-due tasks into a single leading Overdue group", () => {
    const tasks = [
      task({ id: "overdue-1", deadline: "2026-12-18T09:00:00.000Z" }),
      task({ id: "overdue-2", deadline: "2026-12-19T09:00:00.000Z" }),
      task({ id: "today", deadline: "2026-12-20T18:00:00.000Z" }),
    ];

    const groups = groupTasksByDate(tasks, now);

    expect(groups.map((g) => g.label)).toEqual(["Overdue", "December 20, 2026"]);
    expect(groups[0]).toMatchObject({ key: "overdue", isOverdue: true });
    expect(groups[0].tasks.map((t) => t.id)).toEqual(["overdue-1", "overdue-2"]);
    expect(groups[1].tasks.map((t) => t.id)).toEqual(["today"]);
  });

  it("groups remaining tasks by local calendar day in ascending date order", () => {
    const tasks = [
      task({ id: "dec-22", deadline: "2026-12-22T08:00:00.000Z" }),
      task({ id: "dec-21-a", deadline: "2026-12-21T08:00:00.000Z" }),
      task({ id: "dec-21-b", deadline: "2026-12-21T23:30:00.000Z" }),
    ];

    const groups = groupTasksByDate(tasks, now);

    expect(groups.map((g) => g.label)).toEqual([
      "December 21, 2026",
      "December 22, 2026",
    ]);
    expect(groups.map((g) => g.key)).toEqual(["2026-12-21", "2026-12-22"]);
    expect(groups[0].tasks.map((t) => t.id)).toEqual(["dec-21-a", "dec-21-b"]);
    expect(groups[1].tasks.map((t) => t.id)).toEqual(["dec-22"]);
  });

  it("does not mark completed past-due tasks as overdue and keeps them in their date group", () => {
    const tasks = [
      task({ id: "done-past", deadline: "2026-12-19T09:00:00.000Z", is_done: true }),
      task({ id: "future-done", deadline: "2026-12-21T09:00:00.000Z", is_done: true }),
    ];

    const groups = groupTasksByDate(tasks, now);

    expect(groups.map((g) => g.label)).toEqual(["December 19, 2026", "December 21, 2026"]);
    expect(groups.every((g) => !g.isOverdue)).toBe(true);
  });

  it("returns an empty array for no tasks and omits an empty Overdue group", () => {
    expect(groupTasksByDate([], now)).toEqual([]);
    expect(groupTasksByDate([task({ id: "future", deadline: "2026-12-21T09:00:00.000Z" })], now))
      .toHaveLength(1);
  });
});
