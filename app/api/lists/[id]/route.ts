import { NextResponse } from "next/server";
import { withErrorHandler } from "@/libs/route-handler";
import { AppError } from "@/libs/AppError";
import { getList, updateList, deleteList } from "@/service/list.service";

export const GET = withErrorHandler(async (req, ctx) => {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError("Unauthorized", 401, "auth", "Authentication required");

  const { id } = await ctx.params;
  const list = await getList(userId, id);
  return NextResponse.json(list, { status: 200 });
});

export const PATCH = withErrorHandler(async (req, ctx) => {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError("Unauthorized", 401, "auth", "Authentication required");

  const { id } = await ctx.params;

  let body: unknown;
  try { body = await req.json(); }
  catch { throw new AppError("Bad Request", 400, "validation", "Invalid JSON body"); }

  const list = await updateList(userId, id, body);
  return NextResponse.json(list, { status: 200 });
});

export const DELETE = withErrorHandler(async (req, ctx) => {
  const userId = req.headers.get("x-user-id");
  if (!userId) throw new AppError("Unauthorized", 401, "auth", "Authentication required");

  const { id } = await ctx.params;
  await deleteList(userId, id);
  return new NextResponse(null, { status: 204 });
});
