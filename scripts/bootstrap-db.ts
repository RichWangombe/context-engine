import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { repoRoot } from "./lib/local-runtime";

const migrationPath = resolve(
  repoRoot,
  "prisma",
  "migrations",
  "202603150001_init",
  "migration.sql"
);

const main = async (): Promise<void> => {
  const existsResult = spawnSync(
    "docker",
    [
      "exec",
      "context-engine-postgres",
      "psql",
      "-U",
      "postgres",
      "-d",
      "context_engine",
      "-t",
      "-A",
      "-c",
      `SELECT to_regclass('public."ContextTransaction"');`
    ],
    {
      cwd: repoRoot,
      encoding: "utf-8",
      windowsHide: true
    }
  );

  if ((existsResult.status ?? 1) !== 0) {
    throw new Error(existsResult.stderr || existsResult.stdout || "Failed to inspect schema state.");
  }

  if (existsResult.stdout.trim().includes("ContextTransaction")) {
    console.log("Database schema already exists. Skipping bootstrap.");
    return;
  }

  const migration = readFileSync(migrationPath, "utf-8");
  const result = spawnSync(
    "docker",
    ["exec", "-i", "context-engine-postgres", "psql", "-U", "postgres", "-d", "context_engine"],
    {
      cwd: repoRoot,
      input: migration,
      encoding: "utf-8",
      windowsHide: true
    }
  );

  if ((result.status ?? 1) !== 0) {
    throw new Error(result.stderr || result.stdout || "Failed to bootstrap the database.");
  }

  console.log("Applied checked-in Prisma migration to context-engine-postgres.");
};

void main();
