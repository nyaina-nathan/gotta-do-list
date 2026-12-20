import { execFile } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";

const execFileAsync = promisify(execFile);

const stateDirectory = path.join(process.cwd(), "node_modules", ".cache", "gotta-do-list");
const stateFile = path.join(stateDirectory, "integration-db.json");

let container: StartedPostgreSqlContainer | undefined;

async function pushSchema(databaseUrl: string) {
  const prismaBin = path.join(
    process.cwd(),
    "node_modules",
    ".bin",
    process.platform === "win32" ? "prisma.cmd" : "prisma"
  );

  try {
    await execFileAsync(prismaBin, ["db", "push", "--url", databaseUrl], {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: databaseUrl },
      timeout: 60_000,
    });
  } catch (error) {
    const failure = error as { stdout?: string; stderr?: string; message?: string };
    throw new Error(
      `Failed to push Prisma schema to the integration database:\n${
        failure.stderr || failure.stdout || failure.message
      }`
    );
  }
}

export async function setup() {
  container = await new PostgreSqlContainer("postgres:16-alpine")
    .withDatabase("todo_test")
    .withUsername("todo")
    .withPassword("todo")
    .start();

  try {
    const databaseUrl = container.getConnectionUri();
    await pushSchema(databaseUrl);
    await mkdir(stateDirectory, { recursive: true });
    await writeFile(stateFile, JSON.stringify({ databaseUrl }), "utf8");
    process.env.DATABASE_URL = databaseUrl;
  } catch (error) {
    await container.stop();
    container = undefined;
    throw error;
  }
}

export async function teardown() {
  await rm(stateFile, { force: true });
  await container?.stop();
  container = undefined;
}
