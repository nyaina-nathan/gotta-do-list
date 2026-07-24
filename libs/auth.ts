import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { AppError } from "@/libs/AppError";

const COOKIE_NAME = "session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(
      "Internal Server Error",
      500,
      "auth",
      "JWT_SECRET is not configured"
    );
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = { sub: string; iat: number; exp: number };

export async function signSession(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecret());
}

export async function verifySession(token: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(token, getSecret());
  if (typeof payload.sub !== "string") {
    throw new AppError(
      "Unauthorized",
      401,
      "auth",
      "Authentication required"
    );
  }
  return payload as unknown as SessionPayload;
}

export function buildSessionCookie(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return (
    `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax` +
    `; Max-Age=${SESSION_TTL_SECONDS}${secure}`
  );
}

export function buildClearCookie(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Max-Age=0`;
}

export async function getCurrentUserId(): Promise<string> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) {
    throw new AppError(
      "Unauthorized",
      401,
      "auth",
      "Authentication required"
    );
  }
  const payload = await verifySession(token);
  return payload.sub;
}
