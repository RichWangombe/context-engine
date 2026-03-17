# Context Engine

Context Engine is a production-style prototype for the DigitalOcean Gradient AI Hackathon. It turns every model invocation into a deterministic, auditable Context Transaction lifecycle:

1. Begin transaction
2. Route candidate context
3. Compress selected context
4. Apply policy
5. Persist the reasoning ledger
6. Complete the transaction with execution and outcome telemetry
7. Replay the exact model input package

The product thesis is simple: models are commoditizing, but context handling is still chaotic. Context Engine makes context selection, compression, governance, and replay observable infrastructure instead of prompt glue.

## Why This Demo Lands

- It shows what the model actually saw.
- It shows why chunks were selected or dropped.
- It shows when sensitive material was redacted or blocked.
- It shows token savings as an explicit engineering metric.
- It shows replay as a deterministic artifact, not a vague debug story.

## Stack

- TypeScript monorepo with `pnpm` workspaces
- Fastify API
- Next.js dashboard
- Prisma + PostgreSQL
- Docker for local database runtime

## Quick Start

```bash
copy .env.example .env
pnpm install
docker compose up -d
pnpm db:generate
pnpm db:bootstrap
pnpm build
pnpm runtime:probe
```

What `pnpm runtime:probe` does:

- starts the API if needed
- creates a real transaction
- completes it
- verifies the replay endpoint
- runs the demo-agent
- starts the dashboard if needed
- confirms the replay panel renders

## Seed The Judging Dataset

To reset the ledger and seed a curated set of golden demo transactions:

```bash
pnpm seed:golden
```

This seeds eight strong examples across:

- approved runs
- redacted runs
- blocked runs
- business reasoning
- incident analysis
- compliance review
- token-cost optimization

If you want to preserve existing transactions:

```bash
pnpm seed:golden -- --no-reset
```

## Run The Apps Manually

```bash
pnpm dev:api
pnpm dev:dashboard
pnpm dev:demo-agent
```

Dashboard:

- overview: `http://localhost:3000`
- ledger: `http://localhost:3000/transactions`

API:

- health: `http://localhost:4000/health`
- replay: `GET /v1/transactions/:id/replay`

## Submission Docs

- Architecture and repository map: [architecture.md](/d:/ContextEngine/docs/architecture.md)
- Live judging walkthrough: [demo-script.md](/d:/ContextEngine/docs/demo-script.md)
- 3-minute video narration: [video-narrative.md](/d:/ContextEngine/docs/video-narrative.md)

## Core Apps

- `apps/api`: Fastify API that executes and persists Context Transactions
- `apps/dashboard`: Next.js observability surface for the transaction ledger
- `apps/demo-agent`: deterministic sample agent that exercises the full transaction lifecycle

## Core Packages

- `packages/shared`: canonical Zod schemas, route constants, and shared types
- `packages/routing`: token-budgeted context selection
- `packages/compression`: structured context compression
- `packages/policy`: redaction and blocking rules for sensitive context
- `packages/observability`: token and latency metrics helpers
- `packages/core`: Context Transaction orchestration and replay builder
- `packages/sdk`: typed client for the API

## Best Transactions To Show Judges

After running `pnpm seed:golden`, lead with these ledger entries:

1. `Can we generate deployment instructions from these runbook fragments?`
   This is the blocked-secret example.
2. `Summarize the patient onboarding incident for compliance review.`
   This shows high-risk policy blocking on regulated context.
3. `Why is Context Engine an infrastructure category rather than a chatbot product?`
   This shows redaction plus category framing.
4. `Recommend the highest leverage token-cost optimizations from the FinOps audit.`
   This makes the token-savings story obvious.

## License

MIT. See [LICENSE](/d:/ContextEngine/LICENSE).
