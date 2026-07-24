import { NextResponse } from "next/server";
import { withErrorHandler } from "@/libs/route-handler";
import { getCurrentUserId } from "@/libs/auth";
import { getUserById } from "@/service/auth.service";

export const GET = withErrorHandler(async () => {
  const userId = await getCurrentUserId();
  const user = await getUserById(userId);
  return NextResponse.json(user, { status: 200 });
});
