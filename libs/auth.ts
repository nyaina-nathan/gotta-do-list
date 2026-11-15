import { SignJWT, jwtVerify } from "jose";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { AppError } from "@/libs/AppError";

const SESSION_COOKIE_NAME = "session";
export const REFRESH_COOKIE_NAME = "refresh_token";

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 15;
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 3;
export const REFRESH_ROTATE_THRESHOLD_SECONDS = 60 * 60 * 24;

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

function secureSuffix(): string {
  return process.env.NODE_ENV === "production" ? "; Secure" : "";
}

export type SessionPayload = { sub: string; iat: number; exp: number };

export async function signSession(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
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
  return (
    `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax` +
    `; Max-Age=${ACCESS_TOKEN_TTL_SECONDS}${secureSuffix()}`
  );
}

export function buildRefreshCookie(token: string): string {
  return (
    `${REFRESH_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax` +
    `; Max-Age=${REFRESH_TOKEN_TTL_SECONDS}${secureSuffix()}`
  );
}

export function buildClearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Max-Age=0`;
}

export function buildClearRefreshCookie(): string {
  return `${REFRESH_COOKIE_NAME}=; Path=/; HttpOnly; Max-Age=0`;
}

export function buildClearAuthCookies(): string[] {
  return [buildClearSessionCookie(), buildClearRefreshCookie()];
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createRefreshToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashRefreshToken(token) };
}

export async function getCurrentUserId(): Promise<string> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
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
