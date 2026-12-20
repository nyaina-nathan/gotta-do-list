import { readFileSync } from "node:fs";
import path from "node:path";

const stateFile = path.join(
  process.cwd(),
  "node_modules",
  ".cache",
  "gotta-do-list",
  "integration-db.json"
);

const state = JSON.parse(readFileSync(stateFile, "utf8")) as { databaseUrl: string };

process.env.DATABASE_URL = state.databaseUrl;
process.env.JWT_SECRET = "integration-test-secret";
