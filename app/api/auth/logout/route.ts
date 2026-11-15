import { NextResponse } from "next/server";
import { withErrorHandler } from "@/libs/route-handler";
import { getCurrentUserId, buildClearAuthCookies } from "@/libs/auth";
import { revokeAllRefreshTokens } from "@/service/auth.service";

export const POST = withErrorHandler(async () => {
  const userId = await getCurrentUserId();
  await revokeAllRefreshTokens(userId);

  const res = new NextResponse(null, { status: 204 });
  for (const cookie of buildClearAuthCookies()) {
    res.headers.append("Set-Cookie", cookie);
  }
  return res;
});
