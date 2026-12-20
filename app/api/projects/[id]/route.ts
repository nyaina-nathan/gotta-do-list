import { NextResponse } from "next/server";
import { withErrorHandler } from "@/libs/route-handler";
import { AppError } from "@/libs/AppError";
import { getProject, updateProject, deleteProject } from "@/service/project.service";

export const GET = withErrorHandler(async (req, ctx) => {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError("Unauthorized", 401, "auth", "Authentication required");

  const { id } = await ctx.params;
  const project = await getProject(userId, id);
  return NextResponse.json(project, { status: 200 });
});

export const PATCH = withErrorHandler(async (req, ctx) => {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError("Unauthorized", 401, "auth", "Authentication required");

  const { id } = await ctx.params;

  let body: unknown;
  try { body = await req.json(); }
  catch { throw new AppError("Bad Request", 400, "validation", "Invalid JSON body"); }

  const project = await updateProject(userId, id, body);
  return NextResponse.json(project, { status: 200 });
});

export const DELETE = withErrorHandler(async (req, ctx) => {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError("Unauthorized", 401, "auth", "Authentication required");

  const { id } = await ctx.params;
  await deleteProject(userId, id);
  return new NextResponse(null, { status: 204 });
});
