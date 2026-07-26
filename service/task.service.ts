import { prisma } from "@/libs/prisma";
import { AppError } from "@/libs/AppError";
import type { TaskDto, CreateTaskInput, UpdateTaskInput, TaskListResult } from "@/types/task.types";

type TaskRow = {
  id: string;
  id_user: string;
  title: string;
  deadline: Date;
  is_done: boolean | null;
  id_list: string | null;
  lists: { title: string } | null;
};

function toDto(task: TaskRow): TaskDto {
  return {
    id: task.id,
    id_user: task.id_user,
    title: task.title,
    deadline: task.deadline.toISOString(),
    is_done: task.is_done ?? false,
    id_list: task.id_list ?? null,
    list_title: task.lists?.title ?? null,
  };
}

function badRequest(message: string): never {
  throw new AppError("Bad Request", 400, "validation", message);
}

export async function listTasks(
  userId: string,
  params: { page?: number; perPage?: number; is_done?: boolean; id_list?: string | null }
): Promise<TaskListResult> {
  const page = params.page ?? 1;
  const perPage = params.perPage ?? 20;
  const is_done = params.is_done;
  const id_list = params.id_list;

  if (page < 1) badRequest("page must be >= 1");
  if (perPage < 1 || perPage > 100) badRequest("perPage must be between 1 and 100");

  const where = {
    id_user: userId,
    ...(is_done !== undefined ? { is_done } : {}),
    ...(id_list !== undefined ? { id_list } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.tasks.count({ where }),
    prisma.tasks.findMany({
      where,
      orderBy: { deadline: "asc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: { lists: { select: { title: true } } },
    }),
  ]);

  const totalPage = total === 0 ? 0 : Math.max(1, Math.ceil(total / perPage));

  return {
    data: rows.map(toDto),
    meta: { page, perPage, total, totalPage },
  };
}

export async function createTask(userId: string, raw: unknown): Promise<TaskDto> {
  const input = raw as Partial<CreateTaskInput>;
  const title = typeof input.title === "string" ? input.title.trim() : undefined;
  const deadline = typeof input.deadline === "string" ? input.deadline.trim() : undefined;
  const is_done = typeof input.is_done === "boolean" ? input.is_done : undefined;
  const id_list = input.id_list === null ? null : typeof input.id_list === "string" ? input.id_list : undefined;

  if (!title) badRequest("title is required");
  if (!deadline) badRequest("deadline is required");

  const deadlineDate = new Date(deadline);
  if (isNaN(deadlineDate.getTime())) badRequest("deadline must be a valid date-time");

  const allowed = new Set(["title", "deadline", "is_done", "id_list"]);
  for (const key of Object.keys(input)) {
    if (!allowed.has(key)) badRequest(`unknown field: ${key}`);
  }

  if (id_list !== undefined && id_list !== null) {
    const list = await prisma.lists.findUnique({ where: { id: id_list } });
    if (!list || list.id_user !== userId) {
      throw new AppError("Bad Request", 400, "validation", "id_list must reference a list you own");
    }
  }

  const created = await prisma.tasks.create({
    data: {
      id_user: userId,
      title,
      deadline: deadlineDate,
      is_done: is_done ?? false,
      id_list: id_list ?? undefined,
    },
    include: { lists: { select: { title: true } } },
  });

  return toDto(created);
}

async function findTaskOwnership(taskId: string, userId: string): Promise<TaskRow> {
  const task = await prisma.tasks.findUnique({
    where: { id: taskId },
    include: { lists: { select: { title: true } } },
  });
  if (!task) {
    throw new AppError("Not Found", 404, "tasks", "Task not found");
  }
  if (task.id_user !== userId) {
    throw new AppError("Forbidden", 403, "tasks", "You do not own this task");
  }
  return task;
}

export async function getTask(userId: string, taskId: string): Promise<TaskDto> {
  const task = await findTaskOwnership(taskId, userId);
  return toDto(task);
}

export async function updateTask(userId: string, taskId: string, raw: unknown): Promise<TaskDto> {
  await findTaskOwnership(taskId, userId);

  const input = raw as Partial<UpdateTaskInput>;
  const allowed = new Set(["title", "deadline", "is_done", "id_list"]);
  for (const key of Object.keys(input)) {
    if (!allowed.has(key)) badRequest(`unknown field: ${key}`);
  }

  if (Object.keys(input).length === 0) badRequest("at least one field must be provided");

  const data: { title?: string; deadline?: Date; is_done?: boolean; id_list?: string | null } = {};

  if (input.title !== undefined) {
    const t = typeof input.title === "string" ? input.title.trim() : "";
    if (!t) badRequest("title must not be empty");
    data.title = t;
  }

  if (input.deadline !== undefined) {
    const d = new Date(input.deadline);
    if (isNaN(d.getTime())) badRequest("deadline must be a valid date-time");
    data.deadline = d;
  }

  if (input.is_done !== undefined) {
    if (typeof input.is_done !== "boolean") badRequest("is_done must be a boolean");
    data.is_done = input.is_done;
  }

  if (input.id_list !== undefined) {
    if (input.id_list === null) {
      data.id_list = null;
    } else if (typeof input.id_list === "string") {
      const list = await prisma.lists.findUnique({ where: { id: input.id_list } });
      if (!list || list.id_user !== userId) {
        throw new AppError("Bad Request", 400, "validation", "id_list must reference a list you own");
      }
      data.id_list = input.id_list;
    } else {
      badRequest("id_list must be a string or null");
    }
  }

  const updated = await prisma.tasks.update({
    where: { id: taskId },
    data,
    include: { lists: { select: { title: true } } },
  });

  return toDto(updated);
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  await findTaskOwnership(taskId, userId);
  await prisma.tasks.delete({ where: { id: taskId } });
}
