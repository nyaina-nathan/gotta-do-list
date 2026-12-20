import { prisma } from "@/libs/prisma";
import { AppError } from "@/libs/AppError";
import type { ListDto, CreateListInput, UpdateListInput, ListListResult } from "@/types/list.types";

const MAX_FAVORITE_LISTS = 5;

type ListRow = {
  id: string;
  id_user: string;
  title: string;
  is_favorite: boolean;
};

function toDto(list: ListRow): ListDto {
  return {
    id: list.id,
    id_user: list.id_user,
    title: list.title,
    isFavorite: list.is_favorite,
  };
}

function badRequest(message: string): never {
  throw new AppError("Bad Request", 400, "validation", message);
}

export async function listLists(
  userId: string,
  params: { page?: number; perPage?: number; isFavorite?: boolean }
): Promise<ListListResult> {
  const page = params.page ?? 1;
  const perPage = params.perPage ?? 20;

  if (page < 1) badRequest("page must be >= 1");
  if (perPage < 1 || perPage > 100) badRequest("perPage must be between 1 and 100");

  const where = {
    id_user: userId,
    ...(params.isFavorite !== undefined ? { is_favorite: params.isFavorite } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.lists.count({ where }),
    prisma.lists.findMany({
      where,
      orderBy: { title: "asc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  const totalPage = total === 0 ? 0 : Math.max(1, Math.ceil(total / perPage));

  return {
    data: rows.map(toDto),
    meta: { page, perPage, total, totalPage },
  };
}

export async function createList(userId: string, raw: unknown): Promise<ListDto> {
  const input = raw as Partial<CreateListInput>;
  const title = typeof input.title === "string" ? input.title.trim() : undefined;

  if (!title) badRequest("title is required");

  const allowed = new Set(["title"]);
  for (const key of Object.keys(input)) {
    if (!allowed.has(key)) badRequest(`unknown field: ${key}`);
  }

  try {
    const created = await prisma.lists.create({
      data: {
        id_user: userId,
        title,
      },
    });
    return toDto(created);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      throw new AppError("Conflict", 409, "lists", "A list with this title already exists");
    }
    throw error;
  }
}

async function findListOwnership(listId: string, userId: string): Promise<ListRow> {
  const list = await prisma.lists.findUnique({ where: { id: listId } });
  if (!list) {
    throw new AppError("Not Found", 404, "lists", "List not found");
  }
  if (list.id_user !== userId) {
    throw new AppError("Forbidden", 403, "lists", "You do not own this list");
  }
  return list;
}

export async function getList(userId: string, listId: string): Promise<ListDto> {
  const list = await findListOwnership(listId, userId);
  return toDto(list);
}

export async function updateList(userId: string, listId: string, raw: unknown): Promise<ListDto> {
  const existing = await findListOwnership(listId, userId);

  const input = raw as Partial<UpdateListInput>;
  const allowed = new Set(["title", "isFavorite"]);
  for (const key of Object.keys(input)) {
    if (!allowed.has(key)) badRequest(`unknown field: ${key}`);
  }

  if (Object.keys(input).length === 0) badRequest("at least one field must be provided");

  const data: { title?: string; is_favorite?: boolean } = {};

  if (input.title !== undefined) {
    const title = typeof input.title === "string" ? input.title.trim() : "";
    if (!title) badRequest("title must not be empty");
    data.title = title;
  }

  if (input.isFavorite !== undefined) {
    if (typeof input.isFavorite !== "boolean") badRequest("isFavorite must be a boolean");
    data.is_favorite = input.isFavorite;
  }

  const shouldCheckFavoriteLimit = input.isFavorite === true && !existing.is_favorite;

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (shouldCheckFavoriteLimit) {
        const favoriteCount = await tx.lists.count({
          where: { id_user: userId, is_favorite: true },
        });
        if (favoriteCount >= MAX_FAVORITE_LISTS) {
          throw new AppError("Conflict", 409, "lists", "You can pin at most 5 projects");
        }
      }

      return tx.lists.update({
        where: { id: listId },
        data,
      });
    });
    return toDto(updated);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      throw new AppError("Conflict", 409, "lists", "A list with this title already exists");
    }
    throw error;
  }
}

export async function deleteList(userId: string, listId: string): Promise<void> {
  await findListOwnership(listId, userId);
  await prisma.tasks.updateMany({
    where: { id_list: listId },
    data: { id_list: null },
  });
  await prisma.lists.delete({ where: { id: listId } });
}
