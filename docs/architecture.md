# Context Engine Architecture

## Full Repo Tree

```text
context-engine/
|-- apps/
|   |-- api/
|   |   |-- src/
|   |   |   |-- app.ts
|   |   |   |-- db.ts
|   |   |   |-- env.ts
|   |   |   |-- server.ts
|   |   |   |-- mappers/
|   |   |   |   `-- transaction-response.ts
|   |   |   |-- repositories/
|   |   |   |   `-- transaction-repository.ts
|   |   |   `-- routes/
|   |   |       |-- health.ts
|   |   |       `-- transactions.ts
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- dashboard/
|   |   |-- app/
|   |   |   |-- globals.css
|   |   |   |-- layout.tsx
|   |   |   |-- page.tsx
|   |   |   `-- transactions/
|   |   |       |-- page.tsx
|   |   |       `-- [id]/
|   |   |           `-- page.tsx
|   |   |-- components/
|   |   |   `-- app-shell.tsx
|   |   |-- lib/
|   |   |   `-- api.ts
|   |   |-- next.config.mjs
|   |   |-- package.json
|   |   |-- postcss.config.mjs
|   |   |-- tailwind.config.ts
|   |   `-- tsconfig.json
|   `-- demo-agent/
|       |-- src/
|       |   `-- index.ts
|       |-- package.json
|       `-- tsconfig.json
|-- docs/
|   `-- architecture.md
|-- infra/
|   `-- README.md
|-- packages/
|   |-- compression/
|   |   |-- src/
|   |   |   |-- compressor.ts
|   |   |   `-- index.ts
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- core/
|   |   |-- src/
|   |   |   |-- index.ts
|   |   |   `-- services/
|   |   |       `-- context-transaction-orchestrator.ts
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- observability/
|   |   |-- src/
|   |   |   |-- index.ts
|   |   |   `-- metrics.ts
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- policy/
|   |   |-- src/
|   |   |   |-- index.ts
|   |   |   `-- policy-engine.ts
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- routing/
|   |   |-- src/
|   |   |   |-- index.ts
|   |   |   `-- router.ts
|   |   |-- package.json
|   |   `-- tsconfig.json
|   |-- sdk/
|   |   |-- src/
|   |   |   |-- client.ts
|   |   |   `-- index.ts
|   |   |-- package.json
|   |   `-- tsconfig.json
|   `-- shared/
|       |-- src/
|       |   |-- contracts/
|       |   |   `-- api.ts
|       |   |-- schemas/
|       |   |   `-- context-transaction.ts
|       |   |-- types/
|       |   |   `-- context-transaction.ts
|       |   `-- index.ts
|       |-- package.json
|       `-- tsconfig.json
|-- prisma/
|   |-- migrations/
|   |   `-- 202603150001_init/
|   |       `-- migration.sql
|   `-- schema.prisma
|-- .editorconfig
|-- .env.example
|-- .gitignore
|-- docker-compose.yml
|-- package.json
|-- pnpm-workspace.yaml
`-- tsconfig.base.json
```

## Package Responsibilities

- `@context-engine/shared`: source of truth for Context Transaction types, Zod schemas, API routes, and request/response contracts
- `@context-engine/routing`: deterministic selection of the best candidate chunks under a token budget
- `@context-engine/compression`: structured chunk trimming and context-package generation
- `@context-engine/policy`: sensitive-data detection, redaction, and blocking rules
- `@context-engine/observability`: token savings, selection ratio, and latency metric helpers
- `@context-engine/core`: orchestration of the full Context Transaction lifecycle
- `@context-engine/sdk`: typed client surface that applications and agents integrate with

## First-Pass Prisma Schema

`ContextTransaction` is the ledger row. It stores the task, summary counters, lifecycle status, and the canonical JSON payloads produced by routing, compression, policy, context packaging, execution, and observability.

`ContextCandidate` stores every candidate chunk presented to the engine, including whether it was selected, its position, its routing score, and any compressed variant used in the final package.

`ContextTransactionEvent` stores the replayable timeline of the transaction lifecycle from `begin` through `complete`.

## Canonical API Contract

### Routes

- `GET /health`
- `GET /v1/transactions`
- `GET /v1/transactions/:id`
- `POST /v1/transactions/begin`
- `POST /v1/transactions/:id/complete`

### `POST /v1/transactions/begin`

Request shape:

```ts
{
  orgId: string;
  projectId: string;
  agentId: string;
  task: {
    type: "research" | "analysis" | "support" | "workflow";
    query: string;
    riskLevel?: "low" | "medium" | "high";
    mode?: "economy" | "balanced" | "precision";
    tokenBudget?: number;
    metadata?: Record<string, unknown>;
  };
  candidateChunks: Array<{
    chunkId: string;
    sourceId: string;
    sourceType: "document" | "memory" | "web" | "ticket" | "code" | "user" | "system" | "other";
    title?: string;
    content: string;
    tokenCount?: number;
    relevanceScore?: number;
    metadata?: Record<string, unknown>;
  }>;
  tags?: string[];
}
```

Response shape:

```ts
ContextTransactionDetail
```

### `POST /v1/transactions/:id/complete`

Request shape:

```ts
{
  execution: {
    provider: string;
    model: string;
    latencyMs: number;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    responseText?: string;
    metadata?: Record<string, unknown>;
  };
  outcome: {
    status: "success" | "partial" | "failed";
    summary: string;
    score?: number;
    metadata?: Record<string, unknown>;
  };
}
```

Response shape:

```ts
ContextTransactionDetail
```

## Dashboard Pages

- `/`: control-plane overview with transaction counts, token-savings stats, and recent ledger entries
- `/transactions`: list view for the transaction ledger
- `/transactions/[id]`: detail view with routing, compression, policy, outcome, and timeline sections

## Demo Agent Flow

1. Build a deterministic set of candidate chunks.
2. Call `sdk.transactions.begin`.
3. Use the returned `contextPackage.finalContext` as the model input.
4. Simulate or replace with a real model invocation.
5. Call `sdk.transactions.complete`.
6. Print the transaction id and detail URL for the dashboard.

## Local Development Commands

```bash
docker compose up -d
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm dev:api
pnpm dev:dashboard
pnpm dev:demo-agent
pnpm check
```
