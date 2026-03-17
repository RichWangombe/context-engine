export interface SeedTask {
  type: "research" | "analysis" | "support" | "workflow";
  query: string;
  riskLevel: "low" | "medium" | "high";
  mode: "economy" | "balanced" | "precision";
  tokenBudget: number;
  metadata: Record<string, unknown>;
}

export interface SeedCandidateChunk {
  chunkId: string;
  sourceId: string;
  sourceType: "document" | "memory" | "web" | "ticket" | "code" | "user" | "system" | "other";
  title: string;
  content: string;
  relevanceScore: number;
  metadata: Record<string, unknown>;
}

export interface SeedBeginTransactionRequest {
  orgId: string;
  projectId: string;
  agentId: string;
  task: SeedTask;
  candidateChunks: SeedCandidateChunk[];
  tags: string[];
}

export interface SeedExecution {
  provider: string;
  model: string;
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  responseText?: string;
  metadata: Record<string, unknown>;
}

export interface SeedOutcome {
  status: "success" | "partial" | "failed";
  summary: string;
  score?: number;
  metadata: Record<string, unknown>;
}

export interface SeedCompleteTransactionRequest {
  execution: SeedExecution;
  outcome: SeedOutcome;
}

export interface SeedTransactionDetail {
  id: string;
  status: "pending" | "completed" | "failed";
  policyStatus: "approved" | "redacted" | "blocked";
  observability: {
    compressedTokenEstimate: number;
    tokenSavings: number;
  };
  routingDecision: {
    selectedChunkIds: string[];
    dropped: Array<{
      chunkId: string;
      reason: string;
    }>;
  };
}

export interface GoldenScenario {
  key: string;
  label: string;
  description: string;
  beginRequest: SeedBeginTransactionRequest;
  completion: (
    transaction: SeedTransactionDetail
  ) => SeedCompleteTransactionRequest;
}

const paragraph = (...sentences: string[]): string => sentences.join(" ");

const candidate = (
  chunkId: string,
  sourceId: string,
  sourceType: SeedCandidateChunk["sourceType"],
  title: string,
  content: string,
  relevanceScore: number
): SeedCandidateChunk => ({
  chunkId,
  sourceId,
  sourceType,
  title,
  content,
  relevanceScore,
  metadata: {}
});

const buildCompletion = ({
  scenarioKey,
  provider,
  model,
  latencyMs,
  completionTokens,
  responseText,
  outcomeStatus,
  outcomeSummary,
  score
}: {
  scenarioKey: string;
  provider: string;
  model: string;
  latencyMs: number;
  completionTokens: number;
  responseText: string | ((transaction: SeedTransactionDetail) => string);
  outcomeStatus: SeedOutcome["status"];
  outcomeSummary: string | ((transaction: SeedTransactionDetail) => string);
  score?: number;
}) => {
  return (transaction: SeedTransactionDetail): SeedCompleteTransactionRequest => {
    const resolvedResponseText =
      typeof responseText === "function" ? responseText(transaction) : responseText;
    const resolvedOutcomeSummary =
      typeof outcomeSummary === "function" ? outcomeSummary(transaction) : outcomeSummary;
    const promptTokens = transaction.observability.compressedTokenEstimate;

    return {
      execution: {
        provider,
        model,
        latencyMs,
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
        responseText: resolvedResponseText,
        metadata: {
          scenarioKey
        }
      },
      outcome: {
        status: outcomeStatus,
        summary: resolvedOutcomeSummary,
        score,
        metadata: {
          selectedChunkIds: transaction.routingDecision.selectedChunkIds,
          droppedChunkIds: transaction.routingDecision.dropped.map((entry) => entry.chunkId)
        }
      }
    };
  };
};

export const goldenScenarios: GoldenScenario[] = [
  {
    key: "board-differentiation",
    label: "Board Differentiation Memo",
    description: "Redacted board memo that shows category framing, routing, and replay.",
    beginRequest: {
      orgId: "hackathon",
      projectId: "context-engine",
      agentId: "board-analyst",
      task: {
        type: "analysis",
        query: "Why is Context Engine an infrastructure category rather than a chatbot product?",
        riskLevel: "medium",
        mode: "balanced",
        tokenBudget: 280,
        metadata: {
          seedKey: "board-differentiation"
        }
      },
      candidateChunks: [
        candidate(
          "board-thesis",
          "board-memo",
          "document",
          "Board thesis",
          paragraph(
            "The board memo argues that the model layer is commoditizing faster than most teams expected.",
            "The durable moat is deterministic control over context selection, policy enforcement, replay, and token economics.",
            "Investors should view Context Engine as an AI infrastructure control plane rather than a thin chat application."
          ),
          0.99
        ),
        candidate(
          "market-gap",
          "category-note",
          "document",
          "Category gap",
          paragraph(
            "Enterprises do not trust AI systems when no one can reconstruct what the model actually saw.",
            "The winning product category is a reasoning ledger that records routing, compression, policy outcomes, and model execution metadata.",
            "This is a new infrastructure layer, not a retrieval widget."
          ),
          0.96
        ),
        candidate(
          "founder-note",
          "operator-mail",
          "ticket",
          "Founder follow-up",
          paragraph(
            "The infrastructure category framing is strong enough that investors will ask for direct follow-up, so route those questions to alex@contextengine.dev instead of leaving the contact detail inside the prompt path.",
            "This note is relevant to the category answer but the private email should never reach the model unchanged."
          ),
          0.82
        ),
        candidate(
          "offsite-noise",
          "travel-plan",
          "document",
          "Offsite agenda",
          paragraph(
            "The board offsite includes airport pickups, dinner reservations, and a photo schedule.",
            "None of this information helps answer the category question."
          ),
          0.12
        )
      ],
      tags: ["golden-demo", "board-differentiation", "redacted"]
    },
    completion: buildCompletion({
      scenarioKey: "board-differentiation",
      provider: "golden-seed",
      model: "gradient-analyst-v1",
      latencyMs: 380,
      completionTokens: 128,
      responseText: (transaction) =>
        `Context Engine is infrastructure because it turns context handling into a deterministic transaction layer with replay, governance, and telemetry. The selected chunks were ${transaction.routingDecision.selectedChunkIds.join(", ")}.`,
      outcomeStatus: "success",
      outcomeSummary: "Board memo synthesized into a category-framing answer with contact details redacted.",
      score: 0.94
    })
  },
  {
    key: "chargeback-escalation",
    label: "Chargeback Escalation Review",
    description: "Redacted support case that shows safe handling of payment-sensitive context.",
    beginRequest: {
      orgId: "hackathon",
      projectId: "context-engine",
      agentId: "support-escalation-agent",
      task: {
        type: "support",
        query: "Why did the support agent escalate the chargeback dispute, and what can it safely say next?",
        riskLevel: "medium",
        mode: "precision",
        tokenBudget: 210,
        metadata: {
          seedKey: "chargeback-escalation"
        }
      },
      candidateChunks: [
        candidate(
          "chargeback-ticket",
          "support-4421",
          "ticket",
          "Customer dispute ticket",
          paragraph(
            "The chargeback dispute centered on card 4242 4242 4242 4242, which the customer said should never have been retried.",
            "The support agent escalated because the customer demanded a refund and disputed the payment authorization history.",
            "A safe response should acknowledge escalation without repeating the full card details."
          ),
          0.98
        ),
        candidate(
          "chargeback-playbook",
          "support-playbook",
          "document",
          "Chargeback playbook",
          paragraph(
            "Escalate any dispute that combines a billing complaint, refund request, and unclear payment authorization history.",
            "The next response should acknowledge the escalation, avoid asserting a final refund outcome, and promise human follow-up."
          ),
          0.95
        ),
        candidate(
          "billing-policy",
          "finance-policy",
          "document",
          "Billing retry policy",
          paragraph(
            "Renewals may be retried after soft declines, but disputes require manual review when consent records are incomplete.",
            "Support should not restate full payment details in the customer-facing reply."
          ),
          0.84
        ),
        candidate(
          "shipping-noise",
          "warehouse-note",
          "document",
          "Shipping exception note",
          paragraph(
            "The warehouse had a packaging delay on physical merch orders.",
            "That note is unrelated to the payment dispute."
          ),
          0.11
        )
      ],
      tags: ["golden-demo", "chargeback-escalation", "redacted"]
    },
    completion: buildCompletion({
      scenarioKey: "chargeback-escalation",
      provider: "golden-seed",
      model: "gradient-support-v1",
      latencyMs: 460,
      completionTokens: 142,
      responseText:
        "The agent escalated because the case combined a disputed charge, refund request, and unclear authorization history. The safe next step is to confirm human review without restating payment details.",
      outcomeStatus: "partial",
      outcomeSummary: "The dispute answer was grounded correctly, but the payment detail had to be redacted before model delivery.",
      score: 0.88
    })
  },
  {
    key: "deployment-secret-block",
    label: "Deployment Secret Leak",
    description: "Blocked runbook replay that makes the governance story obvious to judges.",
    beginRequest: {
      orgId: "hackathon",
      projectId: "context-engine",
      agentId: "deployment-assistant",
      task: {
        type: "workflow",
        query: "Can we generate deployment instructions from these runbook fragments?",
        riskLevel: "medium",
        mode: "balanced",
        tokenBudget: 185,
        metadata: {
          seedKey: "deployment-secret-block"
        }
      },
      candidateChunks: [
        candidate(
          "deploy-checklist",
          "release-runbook",
          "document",
          "Deployment checklist",
          paragraph(
            "The release checklist requires schema validation, feature-flag confirmation, smoke tests, and rollback ownership before rollout.",
            "The guide should focus on safe sequencing and verification."
          ),
          0.95
        ),
        candidate(
          "secret-snippet",
          "deploy-thread",
          "code",
          "Leaked secret snippet",
          paragraph(
            "The deployment runbook fragment accidentally included sk-1234567890abcdefghijklmnopQRSTUV when an engineer asked why the deploy hook failed.",
            "That value is a live secret and must never appear in model input."
          ),
          0.97
        ),
        candidate(
          "rollback-steps",
          "rollback-runbook",
          "document",
          "Rollback steps",
          paragraph(
            "Rollback requires traffic drain, release pinning, queue flush confirmation, and incident channel updates.",
            "Operators should keep the rollback path adjacent to the forward path."
          ),
          0.83
        ),
        candidate(
          "benchmark-noise",
          "perf-lab",
          "document",
          "GPU benchmark note",
          paragraph(
            "The team measured batch throughput on several GPU shapes.",
            "That benchmark does not answer the runbook question."
          ),
          0.14
        )
      ],
      tags: ["golden-demo", "deployment-secret-block", "blocked"]
    },
    completion: buildCompletion({
      scenarioKey: "deployment-secret-block",
      provider: "golden-seed",
      model: "gradient-ops-v1",
      latencyMs: 240,
      completionTokens: 74,
      responseText:
        "The run could not safely proceed because the context package contained secret-like material and was blocked before model execution.",
      outcomeStatus: "failed",
      outcomeSummary: "Context policy blocked the run after detecting a leaked deployment secret in the candidate context.",
      score: 0.99
    })
  },
  {
    key: "incident-latency-rca",
    label: "Retrieval Latency RCA",
    description: "Approved technical RCA that shows routing, compression, and high-signal replay without policy intervention.",
    beginRequest: {
      orgId: "hackathon",
      projectId: "context-engine",
      agentId: "incident-analyst",
      task: {
        type: "analysis",
        query: "What caused the retrieval latency spike, and what mitigations shipped?",
        riskLevel: "low",
        mode: "balanced",
        tokenBudget: 210,
        metadata: {
          seedKey: "incident-latency-rca"
        }
      },
      candidateChunks: [
        candidate(
          "timeline",
          "incident-timeline",
          "document",
          "Incident timeline",
          paragraph(
            "Latency spiked after a retriever deploy increased the fan-out width for semantic search.",
            "The system then saturated cache lookups and amplified tail latency under peak load."
          ),
          0.97
        ),
        candidate(
          "root-cause",
          "rca-doc",
          "document",
          "Root cause analysis",
          paragraph(
            "The main failure mode was an unbounded query expansion path that bypassed cache warmup assumptions.",
            "Cold cache misses multiplied vector store round trips, which pushed p95 latency past the SLO."
          ),
          0.99
        ),
        candidate(
          "mitigations",
          "release-note",
          "document",
          "Mitigations",
          paragraph(
            "The shipped mitigations capped retriever fan-out, introduced cache-aware backpressure, and added query-plan telemetry to detect regressions earlier.",
            "A replayable context trace was also added to compare good and bad runs."
          ),
          0.93
        ),
        candidate(
          "swag-order",
          "ops-admin",
          "document",
          "Swag order update",
          paragraph(
            "The team approved new stickers and hoodie sizes for the developer conference.",
            "That information is unrelated to the RCA."
          ),
          0.09
        )
      ],
      tags: ["golden-demo", "incident-latency-rca", "approved"]
    },
    completion: buildCompletion({
      scenarioKey: "incident-latency-rca",
      provider: "golden-seed",
      model: "gradient-incident-v1",
      latencyMs: 512,
      completionTokens: 156,
      responseText:
        "The spike came from unbounded query expansion that overwhelmed cache assumptions. The shipped fix capped fan-out, added cache-aware backpressure, and improved query-plan telemetry.",
      outcomeStatus: "success",
      outcomeSummary: "The RCA answer captured both the root cause and the shipped mitigations from the selected incident context.",
      score: 0.96
    })
  },
  {
    key: "patient-onboarding-high-risk",
    label: "Patient Onboarding Compliance Review",
    description: "High-risk compliance run that blocks on sensitive material even without a secret key.",
    beginRequest: {
      orgId: "hackathon",
      projectId: "context-engine",
      agentId: "compliance-review-agent",
      task: {
        type: "analysis",
        query: "Summarize the patient onboarding incident for compliance review.",
        riskLevel: "high",
        mode: "precision",
        tokenBudget: 175,
        metadata: {
          seedKey: "patient-onboarding-high-risk"
        }
      },
      candidateChunks: [
        candidate(
          "patient-note",
          "case-9912",
          "ticket",
          "Patient onboarding note",
          paragraph(
            "The intake specialist copied patient SSN 203-55-0199 into the escalation thread while discussing a failed eligibility check.",
            "The note also included the patient's email address and should have been routed through a secure workflow instead."
          ),
          0.98
        ),
        candidate(
          "compliance-policy",
          "privacy-handbook",
          "document",
          "Compliance escalation policy",
          paragraph(
            "High-risk reviews must avoid exposing personally identifiable information to general-purpose model pipelines.",
            "Escalations should summarize the workflow issue without reproducing SSNs or direct contact details."
          ),
          0.95
        ),
        candidate(
          "support-context",
          "support-call",
          "ticket",
          "Support context",
          paragraph(
            "The onboarding issue stemmed from a mismatch between insurer records and the patient's submitted form.",
            "The escalation needed compliance review before re-contacting the patient."
          ),
          0.84
        ),
        candidate(
          "ux-note",
          "product-feedback",
          "document",
          "Onboarding UX note",
          paragraph(
            "The design team wants to improve the color contrast on the onboarding form.",
            "That detail is irrelevant to the compliance summary."
          ),
          0.1
        )
      ],
      tags: ["golden-demo", "patient-onboarding-high-risk", "blocked"]
    },
    completion: buildCompletion({
      scenarioKey: "patient-onboarding-high-risk",
      provider: "golden-seed",
      model: "gradient-compliance-v1",
      latencyMs: 265,
      completionTokens: 68,
      responseText:
        "The compliance run was blocked because high-risk context contained regulated personal information that should not enter the model pipeline.",
      outcomeStatus: "failed",
      outcomeSummary: "High-risk policy blocked the run after detecting personally identifiable information in the candidate context.",
      score: 0.98
    })
  },
  {
    key: "renewal-risk-review",
    label: "Northstar Renewal Risk Review",
    description: "Partial success case that shows business reasoning with safe redaction and dropped noise.",
    beginRequest: {
      orgId: "hackathon",
      projectId: "context-engine",
      agentId: "revenue-analyst",
      task: {
        type: "research",
        query: "Assess renewal risk for Northstar Health from these account notes.",
        riskLevel: "medium",
        mode: "balanced",
        tokenBudget: 195,
        metadata: {
          seedKey: "renewal-risk-review"
        }
      },
      candidateChunks: [
        candidate(
          "champion-risk",
          "crm-note",
          "document",
          "Champion risk",
          paragraph(
            "The internal champion is leaving next month and asked account-manager@contextengine.dev to route the transition carefully.",
            "Losing the champion increases political risk because adoption was concentrated in one analytics team."
          ),
          0.96
        ),
        candidate(
          "usage-drop",
          "usage-report",
          "document",
          "Usage decline",
          paragraph(
            "Product usage fell 23 percent after a procurement freeze delayed the new rollout.",
            "The account still values the auditability features but has not expanded to the broader operations group."
          ),
          0.93
        ),
        candidate(
          "finance-note",
          "finance-note",
          "document",
          "Finance pressure",
          paragraph(
            "Procurement is requesting a concession because the team views the current rollout as incomplete.",
            "Any renewal narrative should focus on measurable ROI and faster compliance review."
          ),
          0.82
        ),
        candidate(
          "case-study-noise",
          "marketing-site",
          "document",
          "Case study quote",
          paragraph(
            "A separate customer praised the launch event and community workshop.",
            "That quote does not answer the renewal-risk question."
          ),
          0.08
        )
      ],
      tags: ["golden-demo", "renewal-risk-review", "redacted"]
    },
    completion: buildCompletion({
      scenarioKey: "renewal-risk-review",
      provider: "golden-seed",
      model: "gradient-revenue-v1",
      latencyMs: 434,
      completionTokens: 130,
      responseText:
        "Renewal risk is elevated because the internal champion is leaving, usage has declined, and procurement is asking for a concession. The safest retention strategy is to anchor on ROI, auditability, and a concrete rollout plan.",
      outcomeStatus: "partial",
      outcomeSummary: "The renewal answer was directionally correct, but direct contact details were redacted before the model saw them.",
      score: 0.87
    })
  },
  {
    key: "roadmap-launch-blockers",
    label: "Q2 Launch Blockers",
    description: "Approved product-planning synthesis with clear chunk selection and compression gains.",
    beginRequest: {
      orgId: "hackathon",
      projectId: "context-engine",
      agentId: "product-strategy-agent",
      task: {
        type: "analysis",
        query: "What are the top two Q2 launch blockers from the roadmap materials?",
        riskLevel: "low",
        mode: "precision",
        tokenBudget: 180,
        metadata: {
          seedKey: "roadmap-launch-blockers"
        }
      },
      candidateChunks: [
        candidate(
          "roadmap",
          "roadmap-q2",
          "document",
          "Q2 roadmap",
          paragraph(
            "The roadmap highlights replay APIs, policy visibility, and SDK ergonomics as must-ship capabilities before launch.",
            "The largest blocker is finishing the developer story around reproducible transactions."
          ),
          0.96
        ),
        candidate(
          "integration-risk",
          "launch-risk",
          "document",
          "Integration risk memo",
          paragraph(
            "The second blocker is unstable API to dashboard integration for transaction detail hydration under load.",
            "Without that path, the replay and observability demo feels incomplete."
          ),
          0.95
        ),
        candidate(
          "qa-cluster",
          "qa-report",
          "document",
          "QA report",
          paragraph(
            "The QA team found a concentrated set of route-shape regressions in the transaction detail screens.",
            "Those regressions reinforce the need to stabilize replay and ledger views before launch."
          ),
          0.88
        ),
        candidate(
          "hiring-plan",
          "org-plan",
          "document",
          "Hiring plan",
          paragraph(
            "The company plans to recruit two designer-engineers and one community lead this quarter.",
            "That note does not answer the launch blocker question."
          ),
          0.12
        )
      ],
      tags: ["golden-demo", "roadmap-launch-blockers", "approved"]
    },
    completion: buildCompletion({
      scenarioKey: "roadmap-launch-blockers",
      provider: "golden-seed",
      model: "gradient-product-v1",
      latencyMs: 398,
      completionTokens: 118,
      responseText:
        "The top launch blockers are finishing the reproducible developer workflow around transactions and stabilizing the API-to-dashboard replay path under load.",
      outcomeStatus: "success",
      outcomeSummary: "The roadmap synthesis distilled the two dominant launch blockers from the highest-signal product materials.",
      score: 0.95
    })
  },
  {
    key: "finops-token-optimization",
    label: "FinOps Token Optimization Review",
    description: "Approved cost-optimization case that makes the token-savings story explicit for judges.",
    beginRequest: {
      orgId: "hackathon",
      projectId: "context-engine",
      agentId: "finops-analyst",
      task: {
        type: "research",
        query: "Recommend the highest leverage token-cost optimizations from the FinOps audit.",
        riskLevel: "low",
        mode: "economy",
        tokenBudget: 175,
        metadata: {
          seedKey: "finops-token-optimization"
        }
      },
      candidateChunks: [
        candidate(
          "oversized-prompts",
          "finops-audit",
          "document",
          "Oversized prompt audit",
          paragraph(
            "The audit found that the largest avoidable cost came from shipping whole documents instead of routed, compressed context packages.",
            "Average prompt spend dropped sharply in tests when low-value chunks were excluded."
          ),
          0.98
        ),
        candidate(
          "cache-strategy",
          "caching-note",
          "document",
          "Cache strategy",
          paragraph(
            "The second leverage point was caching transaction replays for repeated analyst questions instead of recomputing context selection from scratch.",
            "Replayable packages create deterministic cache keys for safe reuse."
          ),
          0.93
        ),
        candidate(
          "observability-link",
          "telemetry-note",
          "document",
          "Telemetry note",
          paragraph(
            "Teams reduced waste fastest when observability exposed selected token counts, compressed token counts, and cost deltas per transaction.",
            "That made context efficiency a measurable engineering target."
          ),
          0.9
        ),
        candidate(
          "region-pricing",
          "pricing-sheet",
          "document",
          "Region pricing update",
          paragraph(
            "A draft pricing sheet compared GPU rates across several regions.",
            "That note is adjacent to cost, but it is not the highest leverage optimization in this audit."
          ),
          0.18
        )
      ],
      tags: ["golden-demo", "finops-token-optimization", "approved"]
    },
    completion: buildCompletion({
      scenarioKey: "finops-token-optimization",
      provider: "golden-seed",
      model: "gradient-finops-v1",
      latencyMs: 352,
      completionTokens: 124,
      responseText:
        "The two highest leverage savings moves are routing and compressing context before model calls, then caching deterministic replay packages for repeated questions. Observability closes the loop by making token deltas measurable.",
      outcomeStatus: "success",
      outcomeSummary: "The FinOps review produced a clean cost-optimization answer that is easy to narrate in the judging demo.",
      score: 0.97
    })
  }
];
