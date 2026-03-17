from __future__ import annotations

import json
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
API_BASE_URL = "http://localhost:4000"
DASHBOARD_BASE_URL = "http://localhost:3000"


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def request_json(url: str, method: str = "GET", payload: dict | None = None) -> dict:
    data = None
    headers: dict[str, str] = {}

    if payload is not None:
      data = json.dumps(payload).encode("utf-8")
      headers["content-type"] = "application/json"

    request = urllib.request.Request(url, data=data, headers=headers, method=method)

    with urllib.request.urlopen(request, timeout=30) as response:
      return json.loads(response.read().decode("utf-8"))


def request_text(url: str) -> str:
    with urllib.request.urlopen(url, timeout=30) as response:
      return response.read().decode("utf-8", errors="replace")


def wait_for_url(url: str, timeout_s: int = 60) -> None:
    deadline = time.time() + timeout_s
    last_error: Exception | None = None

    while time.time() < deadline:
      try:
        with urllib.request.urlopen(url, timeout=5) as response:
          if response.status < 500:
            return
      except Exception as error:  # noqa: BLE001
        last_error = error
        time.sleep(1)

    raise RuntimeError(f"Timed out waiting for {url}: {last_error}")


def wait_for_dashboard_detail(transaction_id: str, timeout_s: int = 90) -> str:
    url = f"{DASHBOARD_BASE_URL}/transactions/{transaction_id}"
    deadline = time.time() + timeout_s
    last_error: Exception | None = None

    while time.time() < deadline:
      try:
        html = request_text(url)
        if "Deterministic Model Input" in html:
          return html
      except Exception as error:  # noqa: BLE001
        last_error = error

      time.sleep(1)

    raise RuntimeError(f"Timed out waiting for dashboard detail page: {last_error}")


def start_process(name: str, command: list[str], log_handles: list, processes: list) -> subprocess.Popen:
    log_path = REPO_ROOT / f"{name}.log"
    log_handle = log_path.open("w", encoding="utf-8")
    process = subprocess.Popen(
      command,
      cwd=REPO_ROOT,
      stdout=log_handle,
      stderr=subprocess.STDOUT,
      text=True
    )
    log_handles.append(log_handle)
    processes.append(process)
    return process


def kill_process_tree(process: subprocess.Popen) -> None:
    if process.poll() is not None:
      return

    subprocess.run(
      ["taskkill", "/PID", str(process.pid), "/T", "/F"],
      cwd=REPO_ROOT,
      stdout=subprocess.DEVNULL,
      stderr=subprocess.DEVNULL,
      check=False
    )


def main() -> int:
    log_handles: list = []
    processes: list[subprocess.Popen] = []

    try:
      start_process("api-runtime", ["cmd", "/c", "run-api-local.cmd"], log_handles, processes)
      wait_for_url(f"{API_BASE_URL}/health")

      health = request_json(f"{API_BASE_URL}/health")
      begin = request_json(
        f"{API_BASE_URL}/v1/transactions/begin",
        method="POST",
        payload=read_json(REPO_ROOT / "runtime-begin.json")
      )
      complete = request_json(
        f"{API_BASE_URL}/v1/transactions/{begin['id']}/complete",
        method="POST",
        payload=read_json(REPO_ROOT / "runtime-complete.json")
      )
      replay = request_json(f"{API_BASE_URL}/v1/transactions/{begin['id']}/replay")

      demo = subprocess.run(
        ["cmd", "/c", "pnpm dev:demo-agent"],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        timeout=120,
        check=False
      )

      start_process("dashboard-runtime", ["cmd", "/c", "pnpm dev:dashboard"], log_handles, processes)
      detail_html = wait_for_dashboard_detail(begin["id"])

      print(f"health={health['status']}")
      print(f"manual_transaction={begin['id']}")
      print(f"manual_status={complete['status']}")
      print(f"manual_policy={complete['policyStatus']}")
      print(f"manual_token_savings={complete['observability']['tokenSavings']}")
      print(f"manual_replay_key={replay['replayKey']}")
      print(f"manual_selected={','.join(replay['modelInput']['selectedChunkIds'])}")
      print(f"demo_exit={demo.returncode}")
      print("demo_stdout=")
      print(demo.stdout.strip())
      if demo.stderr.strip():
        print("demo_stderr=")
        print(demo.stderr.strip())
      print(f"dashboard_has_replay={'Deterministic Model Input' in detail_html}")
      print(f"dashboard_has_key={replay['replayKey'] in detail_html}")

      if demo.returncode != 0:
        return demo.returncode

      return 0
    finally:
      for process in reversed(processes):
        kill_process_tree(process)

      for handle in log_handles:
        handle.close()


if __name__ == "__main__":
    sys.exit(main())
