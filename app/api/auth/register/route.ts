import { NextResponse } from "next/server";
import { withErrorHandler } from "@/libs/route-handler";
import {
  signSession,
  buildSessionCookie,
  buildRefreshCookie,
} from "@/libs/auth";
import { registerUser, issueRefreshToken } from "@/service/auth.service";
import { AppError } from "@/libs/AppError";

export const POST = withErrorHandler(async (req) => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new AppError("Bad Request", 400, "validation", "Invalid JSON body");
  }

  const user = await registerUser(body);
  const [token, refreshToken] = await Promise.all([
    signSession(user.id),
    issueRefreshToken(user.id),
  ]);

  const res = NextResponse.json(user, { status: 201 });
  res.headers.append("Set-Cookie", buildSessionCookie(token));
  res.headers.append("Set-Cookie", buildRefreshCookie(refreshToken));
  return res;
});
