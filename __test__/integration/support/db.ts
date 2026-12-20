import { prisma } from "@/libs/prisma";

export function uniqueEmail(prefix = "user") {
  return `${prefix}-${crypto.randomUUID()}@example.com`;
}

export async function createUser(overrides: Partial<{
  username: string;
  email: string;
  password_hash: string;
  profile_picture_url: string | null;
}> = {}) {
  return prisma.users.create({
    data: {
      username: "Test User",
      email: uniqueEmail(),
      password_hash: "not-a-real-password-hash",
      ...overrides,
    },
  });
}

export async function createProject(userId: string, title = "Work") {
  return prisma.projects.create({
    data: { id_user: userId, title },
  });
}

export async function createTask(
  userId: string,
  overrides: Partial<{
    title: string;
    deadline: Date;
    is_done: boolean;
    id_project: string | null;
  }> = {}
) {
  return prisma.tasks.create({
    data: {
      id_user: userId,
      title: "Task",
      deadline: new Date("2026-01-02T15:04:00.000Z"),
      ...overrides,
    },
  });
}

export { prisma };
