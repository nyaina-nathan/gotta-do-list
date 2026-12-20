import { NextResponse } from "next/server";
import { withErrorHandler } from "@/libs/route-handler";
import { AppError } from "@/libs/AppError";
import { listProjects, createProject } from "@/service/project.service";

export const GET = withErrorHandler(async (req) => {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError("Unauthorized", 401, "auth", "Authentication required");

  const { searchParams } = new URL(req.url);
  const page = searchParams.get("page") ? Number(searchParams.get("page")) : undefined;
  const perPage = searchParams.get("perPage") ? Number(searchParams.get("perPage")) : undefined;
  const isFavoriteRaw = searchParams.get("isFavorite");
  let isFavorite: boolean | undefined;

  if (page !== undefined && (!Number.isInteger(page) || page < 1)) {
    throw new AppError("Bad Request", 400, "validation", "page must be a positive integer");
  }
  if (perPage !== undefined && (!Number.isInteger(perPage) || perPage < 1 || perPage > 100)) {
    throw new AppError("Bad Request", 400, "validation", "perPage must be an integer between 1 and 100");
  }
  if (isFavoriteRaw !== null) {
    if (isFavoriteRaw !== "true" && isFavoriteRaw !== "false") {
      throw new AppError("Bad Request", 400, "validation", "isFavorite must be true or false");
    }
    isFavorite = isFavoriteRaw === "true";
  }

  const result = await listProjects(userId, { page, perPage, isFavorite });
  return NextResponse.json(result, { status: 200 });
});

export const POST = withErrorHandler(async (req) => {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError("Unauthorized", 401, "auth", "Authentication required");

  let body: unknown;
  try { body = await req.json(); }
  catch { throw new AppError("Bad Request", 400, "validation", "Invalid JSON body"); }

  const project = await createProject(userId, body);
  return NextResponse.json(project, { status: 201 });
});
