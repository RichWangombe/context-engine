import {
  apiBaseUrl,
  dashboardBaseUrl,
  ensureApiServer,
  ensureDashboardServer,
  fetchJson,
  killManagedProcesses,
  type ManagedProcess,
  runRepoCommand
} from "./lib/local-runtime";

interface ContextTransactionDetail {
  id: string;
  status: "pending" | "completed" | "failed";
  policyStatus: "approved" | "redacted" | "blocked";
  observability: {
    tokenSavings: number;
    compressedTokenEstimate: number;
  };
  routingDecision: {
    selectedChunkIds: string[];
  };
}

interface ContextTransactionReplay {
  replayKey: string;
  modelInput: {
    selectedChunkIds: string[];
  };
}

const runtimeBegin = {
  orgId: "hackathon",
  projectId: "context-engine",
  agentId: "manual-runtime-test",
  task: {
    type: "analysis",
    query: "Why is Context Engine more than basic retrieval?",
    riskLevel: "medium",
    mode: "balanced",
    tokenBudget: 1400,
    metadata: {
      source: "manual-runtime-test"
    }
  },
  candidateChunks: [
    {
      chunkId: "ctxn-thesis",
      sourceId: "architecture",
      sourceType: "document",
      title: "Context Transactions",
      content:
        "Context Transactions are the atomic, auditable, replayable unit of context passed into an AI reasoning step. They capture routing, compression, policy, and outcome telemetry.",
      relevanceScore: 0.98,
      metadata: {}
    },
    {
      chunkId: "rag-gap",
      sourceId: "market-notes",
      sourceType: "document",
      title: "Why RAG alone is insufficient",
      content:
        "Traditional retrieval systems rarely provide deterministic records of what the model actually saw. They lack explicit context budgeting, auditability, and policy-aware reasoning control.",
      relevanceScore: 0.93,
      metadata: {}
    },
    {
      chunkId: "operator-email",
      sourceId: "ops-note",
      sourceType: "ticket",
      title: "Operator escalation",
      content:
        "For escalation contact ops-owner@contextengine.dev. This should be governed before prompt delivery.",
      relevanceScore: 0.61,
      metadata: {}
    },
    {
      chunkId: "noise",
      sourceId: "misc",
      sourceType: "document",
      title: "Unrelated GPU note",
      content:
        "GPU instances can be resized on demand. This note is mostly unrelated to the core transaction thesis.",
      relevanceScore: 0.12,
      metadata: {}
    }
  ],
  tags: ["runtime-proof", "manual-test"]
};

const runtimeComplete = {
  execution: {
    provider: "deterministic-runtime-proof",
    model: "gradient-simulated-v1",
    latencyMs: 420,
    promptTokens: 206,
    completionTokens: 120,
    totalTokens: 326,
    responseText:
      "Context Engine is more than basic retrieval because it converts context handling into a deterministic, auditable transaction lifecycle with routing, compression, policy enforcement, and outcome telemetry.",
    metadata: {
      source: "manual-runtime-test"
    }
  },
  outcome: {
    status: "success",
    summary: "Completed the first manual runtime-proof transaction.",
    score: 0.94,
    metadata: {
      reviewed: true
    }
  }
};

const main = async (): Promise<void> => {
  const managedProcesses: ManagedProcess[] = [];

  try {
    await ensureApiServer(managedProcesses);

    const health = await fetchJson<{ status: string }>(`${apiBaseUrl}/health`);
    const begin = await fetchJson<ContextTransactionDetail>(`${apiBaseUrl}/v1/transactions/begin`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(runtimeBegin)
    });
    const complete = await fetchJson<ContextTransactionDetail>(
      `${apiBaseUrl}/v1/transactions/${begin.id}/complete`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify(runtimeComplete)
      }
    );
    const replay = await fetchJson<ContextTransactionReplay>(
      `${apiBaseUrl}/v1/transactions/${begin.id}/replay`
    );

    const demo = runRepoCommand("pnpm dev:demo-agent");
    const detailHtml = await ensureDashboardServer(begin.id, managedProcesses);

    console.log(`health=${health.status}`);
    console.log(`manual_transaction=${begin.id}`);
    console.log(`manual_status=${complete.status}`);
    console.log(`manual_policy=${complete.policyStatus}`);
    console.log(`manual_token_savings=${complete.observability.tokenSavings}`);
    console.log(`manual_replay_key=${replay.replayKey}`);
    console.log(`manual_selected=${replay.modelInput.selectedChunkIds.join(",")}`);
    console.log(`demo_exit=${demo.status ?? 1}`);
    console.log("demo_stdout=");
    console.log(demo.stdout.trim());
    if (demo.stderr.trim()) {
      console.log("demo_stderr=");
      console.log(demo.stderr.trim());
    }
    console.log(`dashboard_has_replay=${detailHtml.includes("Deterministic Model Input")}`);
    console.log(`dashboard_has_key=${detailHtml.includes(replay.replayKey)}`);
    console.log(`dashboard_url=${dashboardBaseUrl}/transactions/${begin.id}`);

    if ((demo.status ?? 1) !== 0) {
      process.exitCode = demo.status ?? 1;
    }
  } finally {
    killManagedProcesses(managedProcesses);
  }
};

void main();
