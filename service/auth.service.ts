import bcrypt from "bcryptjs";
import { prisma } from "@/libs/prisma";
import { AppError } from "@/libs/AppError";
import type { UserDto, RegisterInput, LoginInput } from "@/types/auth.types";

export type { UserDto, RegisterInput, LoginInput };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_MAX = 255;
const EMAIL_MAX = 255;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

function toDto(user: {
  id: string;
  username: string;
  email: string;
  profile_picture_url: string | null;
}): UserDto {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    profile_picture_url: user.profile_picture_url,
  };
}

function badRequest(message: string): never {
  throw new AppError("Bad Request", 400, "validation", message);
}

function validateRegister(input: Partial<RegisterInput>): RegisterInput {
  const username = typeof input.username === "string" ? input.username.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!username) badRequest("username is required");
  if (username.length > USERNAME_MAX) {
    badRequest("username must be at most 255 characters");
  }
  if (!email) badRequest("email is required");
  if (email.length > EMAIL_MAX) {
    badRequest("email must be at most 255 characters");
  }
  if (!EMAIL_RE.test(email)) badRequest("email is not valid");
  if (!password) badRequest("password is required");
  if (password.length < PASSWORD_MIN) {
    badRequest("password must be at least 8 characters");
  }
  if (password.length > PASSWORD_MAX) {
    badRequest("password must be at most 72 characters");
  }

  const result: RegisterInput = { username, email, password };
  if (typeof input.profile_picture_url === "string" && input.profile_picture_url.length > 0) {
    result.profile_picture_url = input.profile_picture_url;
  }
  return result;
}

function validateLogin(input: Partial<LoginInput>): LoginInput {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!email) badRequest("email is required");
  if (!EMAIL_RE.test(email)) badRequest("email is not valid");
  if (!password) badRequest("password is required");

  return { email, password };
}

export async function registerUser(raw: unknown): Promise<UserDto> {
  const input = validateRegister(raw as Partial<RegisterInput>);

  const existing = await prisma.users.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError("Conflict", 409, "auth", "Email already registered");
  }

  const password_hash = await bcrypt.hash(input.password, 10);
  const created = await prisma.users.create({
    data: {
      username: input.username,
      email: input.email,
      password_hash,
      profile_picture_url: input.profile_picture_url ?? null,
    },
  });

  return toDto(created);
}

export async function loginUser(raw: unknown): Promise<UserDto> {
  const input = validateLogin(raw as Partial<LoginInput>);

  const user = await prisma.users.findUnique({ where: { email: input.email } });
  if (!user) {
    throw new AppError("Unauthorized", 401, "auth", "Invalid email or password");
  }

  const ok = await bcrypt.compare(input.password, user.password_hash);
  if (!ok) {
    throw new AppError("Unauthorized", 401, "auth", "Invalid email or password");
  }

  return toDto(user);
}

export async function getUserById(userId: string): Promise<UserDto> {
  const user = await prisma.users.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError("Unauthorized", 401, "auth", "Authentication required");
  }
  return toDto(user);
}
