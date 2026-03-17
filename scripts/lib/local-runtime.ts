import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createWriteStream, existsSync, type WriteStream } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = dirname(fileURLToPath(import.meta.url));

export const repoRoot = resolve(currentDir, "..", "..");
export const apiBaseUrl = process.env.CONTEXT_ENGINE_API_URL ?? "http://localhost:4000";
export const dashboardBaseUrl =
  process.env.CONTEXT_ENGINE_DASHBOARD_URL ?? "http://localhost:3000";

export interface ManagedProcess {
  name: string;
  logPath: string;
  logStream: WriteStream;
  process: ChildProcessWithoutNullStreams;
}

export const sleep = async (ms: number): Promise<void> =>
  new Promise((resolvePromise) => {
    setTimeout(resolvePromise, ms);
  });

export const fetchJson = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, init);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Request failed: ${response.status} ${response.statusText} - ${body}`);
  }

  return (await response.json()) as T;
};

export const fetchText = async (url: string): Promise<string> => {
  const response = await fetch(url);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Request failed: ${response.status} ${response.statusText} - ${body}`);
  }

  return response.text();
};

export const waitForUrl = async (url: string, timeoutMs = 60_000): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);

      if (response.status < 500) {
        return;
      }
    } catch (error) {
      lastError = error;
    }

    await sleep(1_000);
  }

  throw new Error(`Timed out waiting for ${url}: ${String(lastError)}`);
};

export const waitForTextMatch = async (
  url: string,
  matcher: string,
  timeoutMs = 90_000
): Promise<string> => {
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;

  while (Date.now() < deadline) {
    try {
      const html = await fetchText(url);

      if (html.includes(matcher)) {
        return html;
      }
    } catch (error) {
      lastError = error;
    }

    await sleep(1_000);
  }

  throw new Error(`Timed out waiting for ${url}: ${String(lastError)}`);
};

export const startManagedProcess = (name: string, command: string, args: string[]): ManagedProcess => {
  const logPath = resolve(repoRoot, `${name}.log`);
  const logStream = createWriteStream(logPath, { flags: "w" });
  const process = spawn(command, args, {
    cwd: repoRoot,
    windowsHide: true
  });

  process.stdout.pipe(logStream);
  process.stderr.pipe(logStream);

  return {
    name,
    logPath,
    logStream,
    process
  };
};

export const ensureApiServer = async (managedProcesses: ManagedProcess[]): Promise<void> => {
  try {
    await waitForUrl(`${apiBaseUrl}/health`, 1_500);
    return;
  } catch {
    const process = startManagedProcess("api-runtime", "cmd", ["/c", "run-api-local.cmd"]);
    managedProcesses.push(process);
    await waitForUrl(`${apiBaseUrl}/health`);
  }
};

export const ensureDashboardServer = async (
  transactionId: string,
  managedProcesses: ManagedProcess[]
): Promise<string> => {
  const detailUrl = `${dashboardBaseUrl}/transactions/${transactionId}`;
  const buildMarkerPath = resolve(repoRoot, "apps", "dashboard", ".next", "BUILD_ID");

  try {
    return await waitForTextMatch(detailUrl, "Deterministic Model Input", 2_000);
  } catch {
    if (!existsSync(buildMarkerPath)) {
      const build = runRepoCommand("pnpm --filter @context-engine/dashboard build");

      if ((build.status ?? 1) !== 0) {
        throw new Error(build.stderr || build.stdout || "Failed to build the dashboard.");
      }
    }

    const process = startManagedProcess("dashboard-runtime", "cmd", [
      "/c",
      "pnpm --filter @context-engine/dashboard start"
    ]);
    managedProcesses.push(process);
    return waitForTextMatch(detailUrl, "Deterministic Model Input");
  }
};

export const killManagedProcesses = (managedProcesses: ManagedProcess[]): void => {
  for (const managed of [...managedProcesses].reverse()) {
    if (managed.process.exitCode === null) {
      spawnSync("taskkill", ["/PID", String(managed.process.pid), "/T", "/F"], {
        cwd: repoRoot,
        windowsHide: true
      });
    }

    managed.logStream.close();
  }
};

export const resetGoldenTransactions = (): void => {
  const truncateStatement =
    'TRUNCATE TABLE "ContextTransactionEvent", "ContextCandidate", "ContextTransaction" RESTART IDENTITY CASCADE;';
  const result = spawnSync(
    "docker",
    [
      "exec",
      "context-engine-postgres",
      "psql",
      "-U",
      "postgres",
      "-d",
      "context_engine",
      "-c",
      truncateStatement
    ],
    {
      cwd: repoRoot,
      encoding: "utf-8",
      windowsHide: true
    }
  );

  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || "Failed to reset golden transactions.");
  }
};

export const runRepoCommand = (command: string): { status: number | null; stdout: string; stderr: string } => {
  const result = spawnSync("cmd", ["/c", command], {
    cwd: repoRoot,
    encoding: "utf-8",
    windowsHide: true
  });

  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? ""
  };
};
