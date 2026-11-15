import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { withErrorHandler } from "@/libs/route-handler";
import {
  REFRESH_COOKIE_NAME,
  signSession,
  buildSessionCookie,
  buildRefreshCookie,
  buildClearAuthCookies,
} from "@/libs/auth";
import { refreshSession } from "@/service/auth.service";
import { AppError } from "@/libs/AppError";

export const POST = withErrorHandler(async () => {
  const store = await cookies();
  const rawToken = store.get(REFRESH_COOKIE_NAME)?.value;

  let session: Awaited<ReturnType<typeof refreshSession>>;
  try {
    session = await refreshSession(rawToken);
  } catch (error) {
    if (error instanceof AppError && error.status === 401) {
      const res = NextResponse.json(
        {
          title: error.title,
          status: error.status,
          origin: error.origin,
          message: error.message,
        },
        { status: error.status }
      );
      for (const cookie of buildClearAuthCookies()) {
        res.headers.append("Set-Cookie", cookie);
      }
      return res;
    }
    throw error;
  }

  const accessToken = await signSession(session.userId);

  const res = new NextResponse(null, { status: 204 });
  res.headers.append("Set-Cookie", buildSessionCookie(accessToken));
  if (session.refreshToken) {
    res.headers.append("Set-Cookie", buildRefreshCookie(session.refreshToken));
  }
  return res;
});
