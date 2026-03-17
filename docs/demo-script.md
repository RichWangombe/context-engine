# Demo Script

## Setup

```bash
docker compose up -d
pnpm db:bootstrap
pnpm seed:golden
pnpm dev:dashboard
```

Optional runtime smoke test:

```bash
pnpm runtime:probe
```

## 3-4 Minute Live Walkthrough

1. Open the ledger at `http://localhost:3000/transactions`.
   Frame the product as a reasoning control plane, not a chatbot.
2. Open `Can we generate deployment instructions from these runbook fragments?`
   Show that a secret-like string triggered a blocked policy outcome.
3. Highlight the replay panel.
   Point out the replay key and the deterministic model input package.
4. Open `Summarize the patient onboarding incident for compliance review.`
   Show that high-risk context blocked even without an API key because sensitive personal data was present.
5. Open `Why is Context Engine an infrastructure category rather than a chatbot product?`
   Show that the ledger preserved routing and replay while redacting private contact details.
6. Open `Recommend the highest leverage token-cost optimizations from the FinOps audit.`
   Use this one to narrate token savings, compression, and replayable cost controls.
7. Run `pnpm dev:demo-agent`.
   Refresh the ledger and show the newly created transaction proving the SDK and API work end to end.

## What To Emphasize

- Every model call is a Context Transaction.
- The ledger records what was considered, what was selected, and what the model actually saw.
- Replay is deterministic and inspectable.
- Safety is applied before the model call, not after.
- Token savings are measured explicitly, not guessed.

## What Not To Spend Time On

- generic cloud setup talk
- low-level monorepo details
- speculative future roadmap
- generic RAG explanation

The strongest judging story is: "Here is why the agent answered the way it did, and here is the exact governed context package that produced it."
