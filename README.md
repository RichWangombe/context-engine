# Context Engine

Context Engine is a production-style prototype for the DigitalOcean Gradient AI Hackathon. It turns every model invocation into a deterministic, auditable Context Transaction lifecycle:

1. Begin transaction
2. Route candidate context
3. Compress selected context
4. Apply policy
5. Persist the transaction ledger
6. Complete the transaction with execution and outcome telemetry

## Repository Map

The full scaffold, package responsibilities, API contract, dashboard structure, demo-agent flow, and local commands are documented in [docs/architecture.md](/d:/ContextEngine/docs/architecture.md).

## Quick Start

```bash
copy .env.example .env
docker compose up -d
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm dev:api
pnpm dev:dashboard
pnpm dev:demo-agent
```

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
- `packages/core`: Context Transaction orchestration
- `packages/sdk`: typed client for the API
