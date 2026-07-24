import { NextResponse } from "next/server";
import { withErrorHandler } from "@/libs/route-handler";
import { signSession, buildSessionCookie } from "@/libs/auth";
import { loginUser } from "@/service/auth.service";
import { AppError } from "@/libs/AppError";

export const POST = withErrorHandler(async (req) => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new AppError("Bad Request", 400, "validation", "Invalid JSON body");
  }

  const user = await loginUser(body);
  const token = await signSession(user.id);

  const res = NextResponse.json(user, { status: 200 });
  res.headers.append("Set-Cookie", buildSessionCookie(token));
  return res;
});
