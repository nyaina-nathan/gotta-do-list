import { NextResponse } from "next/server";
import { withErrorHandler } from "@/libs/route-handler";
import { getCurrentUserId, buildClearCookie } from "@/libs/auth";

export const POST = withErrorHandler(async () => {
  await getCurrentUserId();
  const res = new NextResponse(null, { status: 204 });
  res.headers.append("Set-Cookie", buildClearCookie());
  return res;
});
