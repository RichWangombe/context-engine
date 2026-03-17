import { createContextEngineClient } from "@context-engine/sdk";
import type { BeginTransactionRequest } from "@context-engine/shared";

const apiBaseUrl = process.env.CONTEXT_ENGINE_API_URL ?? "http://localhost:4000";

const client = createContextEngineClient({
  baseUrl: apiBaseUrl
});

const candidateChunks: BeginTransactionRequest["candidateChunks"] = [
  {
    chunkId: "ctxn-thesis",
    sourceId: "architecture-md",
    sourceType: "document",
    title: "Context Transactions Thesis",
    content:
      "Context Engine introduces Context Transactions as the atomic, auditable unit of cognitive input for every model call. The system records routing, compression, policy, and outcome telemetry so reasoning becomes deterministic and replayable.",
    relevanceScore: 0.98,
    metadata: {}
  },
  {
    chunkId: "rag-gap",
    sourceId: "market-notes",
    sourceType: "document",
    title: "Why basic RAG is insufficient",
    content:
      "Traditional RAG stacks retrieve chunks but rarely preserve a deterministic record of what the model actually saw. They lack strong observability, explicit context budgeting, and auditable policy enforcement.",
    relevanceScore: 0.95,
    metadata: {}
  },
  {
    chunkId: "operator-note",
    sourceId: "ops-note",
    sourceType: "ticket",
    title: "Operator contact",
    content:
      "If enterprise customers need escalation, contact ops-owner@contextengine.dev for manual review. This should never leak into ungoverned prompts.",
    relevanceScore: 0.62,
    metadata: {}
  },
  {
    chunkId: "pricing-noise",
    sourceId: "random-doc",
    sourceType: "document",
    title: "Unrelated pricing note",
    content:
      "GPU instances can be resized on demand. This note is mostly unrelated to the reasoning-control-plane thesis.",
    relevanceScore: 0.12,
    metadata: {}
  }
];

const beginRequest: BeginTransactionRequest = {
  orgId: "hackathon",
  projectId: "context-engine",
  agentId: "demo-agent",
  task: {
    type: "analysis",
    query: "Explain why Context Engine is more than a generic RAG layer.",
    riskLevel: "medium",
    mode: "balanced",
    tokenBudget: 145,
    metadata: {
      runKind: "demo"
    }
  },
  candidateChunks,
  tags: ["hackathon", "demo-agent"]
};

const run = async () => {
  await client.health();

  const transaction = await client.transactions.begin(beginRequest);
  const simulatedAnswer = [
    "Context Engine is not a generic RAG layer because it treats context handling as a transaction lifecycle rather than a retrieval step.",
    "The engine deterministically routes context under a token budget, compresses it into a structured package, applies policy, and persists an auditable ledger for replay and observability.",
    `The selected chunks for this run were ${transaction.routingDecision.selectedChunkIds.join(", ")}.`
  ].join(" ");

  const completed = await client.transactions.complete(transaction.id, {
    execution: {
      provider: "deterministic-demo",
      model: "gradient-simulated-v1",
      latencyMs: 420,
      promptTokens: transaction.observability.compressedTokenEstimate,
      completionTokens: 140,
      totalTokens: transaction.observability.compressedTokenEstimate + 140,
      responseText: simulatedAnswer,
      metadata: {
        demo: true
      }
    },
    outcome: {
      status: "success",
      summary: "Generated a concise explanation of the transaction-layer thesis.",
      score: 0.93,
      metadata: {
        selectedChunkIds: transaction.routingDecision.selectedChunkIds
      }
    }
  });
  const replay = await client.transactions.replay(completed.id);

  console.log(`Transaction completed: ${completed.id}`);
  console.log(`Dashboard URL: http://localhost:3000/transactions/${completed.id}`);
  console.log(`Replay key: ${replay.replayKey}`);
  console.log(`Policy status: ${completed.policyResult.status}`);
  console.log(`Token savings: ${completed.observability.tokenSavings}`);
};

void run();
