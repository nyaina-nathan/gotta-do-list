import { prisma } from "@/libs/prisma";
import { AppError } from "@/libs/AppError";
import type { ProjectDto, CreateProjectInput, UpdateProjectInput, ProjectListResult } from "@/types/project.types";

const MAX_FAVORITE_PROJECTS = 5;

type ProjectRow = {
  id: string;
  id_user: string;
  title: string;
  is_favorite: boolean;
};

function toDto(project: ProjectRow): ProjectDto {
  return {
    id: project.id,
    id_user: project.id_user,
    title: project.title,
    isFavorite: project.is_favorite,
  };
}

function badRequest(message: string): never {
  throw new AppError("Bad Request", 400, "validation", message);
}

export async function listProjects(
  userId: string,
  params: { page?: number; perPage?: number; isFavorite?: boolean }
): Promise<ProjectListResult> {
  const page = params.page ?? 1;
  const perPage = params.perPage ?? 20;

  if (page < 1) badRequest("page must be >= 1");
  if (perPage < 1 || perPage > 100) badRequest("perPage must be between 1 and 100");

  const where = {
    id_user: userId,
    ...(params.isFavorite !== undefined ? { is_favorite: params.isFavorite } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.projects.count({ where }),
    prisma.projects.findMany({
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

export async function createProject(userId: string, raw: unknown): Promise<ProjectDto> {
  const input = raw as Partial<CreateProjectInput>;
  const title = typeof input.title === "string" ? input.title.trim() : undefined;

  if (!title) badRequest("title is required");

  const allowed = new Set(["title"]);
  for (const key of Object.keys(input)) {
    if (!allowed.has(key)) badRequest(`unknown field: ${key}`);
  }

  try {
    const created = await prisma.projects.create({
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
      throw new AppError("Conflict", 409, "projects", "A project with this title already exists");
    }
    throw error;
  }
}

async function findProjectOwnership(projectId: string, userId: string): Promise<ProjectRow> {
  const project = await prisma.projects.findUnique({ where: { id: projectId } });
  if (!project) {
    throw new AppError("Not Found", 404, "projects", "Project not found");
  }
  if (project.id_user !== userId) {
    throw new AppError("Forbidden", 403, "projects", "You do not own this project");
  }
  return project;
}

export async function getProject(userId: string, projectId: string): Promise<ProjectDto> {
  const project = await findProjectOwnership(projectId, userId);
  return toDto(project);
}

export async function updateProject(userId: string, projectId: string, raw: unknown): Promise<ProjectDto> {
  const existing = await findProjectOwnership(projectId, userId);

  const input = raw as Partial<UpdateProjectInput>;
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
        const favoriteCount = await tx.projects.count({
          where: { id_user: userId, is_favorite: true },
        });
        if (favoriteCount >= MAX_FAVORITE_PROJECTS) {
          throw new AppError("Conflict", 409, "projects", "You can pin at most 5 projects");
        }
      }

      return tx.projects.update({
        where: { id: projectId },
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
      throw new AppError("Conflict", 409, "projects", "A project with this title already exists");
    }
    throw error;
  }
}

export async function deleteProject(userId: string, projectId: string): Promise<void> {
  await findProjectOwnership(projectId, userId);
  await prisma.tasks.updateMany({
    where: { id_project: projectId },
    data: { id_project: null },
  });
  await prisma.projects.delete({ where: { id: projectId } });
}
