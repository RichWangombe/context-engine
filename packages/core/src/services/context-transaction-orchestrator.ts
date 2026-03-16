import { compressContext } from "@context-engine/compression";
import { calculateObservability } from "@context-engine/observability";
import { applyContextPolicy } from "@context-engine/policy";
import { routeContext } from "@context-engine/routing";
import type {
  BeginTransactionRequest,
  CompleteTransactionRequest,
  ContextPackage,
  ContextTransactionDetail,
  ObservabilityMetrics,
  TransactionTimelineEvent
} from "@context-engine/shared";

const nowIso = (): string => new Date().toISOString();

const buildEvent = (
  type: TransactionTimelineEvent["type"],
  phase: string,
  message: string,
  payload: Record<string, unknown>
): TransactionTimelineEvent => ({
  type,
  phase,
  message,
  payload,
  createdAt: nowIso()
});

export interface PreparedContextTransaction {
  status: "pending";
  task: BeginTransactionRequest["task"];
  routingDecision: ContextTransactionDetail["routingDecision"];
  compressionResult: ContextTransactionDetail["compressionResult"];
  policyResult: ContextTransactionDetail["policyResult"];
  contextPackage: ContextPackage;
  observability: ObservabilityMetrics;
  candidateChunks: ContextTransactionDetail["candidateChunks"];
  timeline: TransactionTimelineEvent[];
  tags: string[];
}

export interface PreparedTransactionCompletion {
  status: "completed" | "failed";
  execution: CompleteTransactionRequest["execution"];
  outcome: CompleteTransactionRequest["outcome"];
  observability: ObservabilityMetrics;
  timelineEvent: TransactionTimelineEvent;
  completedAt: string;
}

export const beginContextTransaction = (
  input: BeginTransactionRequest
): PreparedContextTransaction => {
  const routed = routeContext(input);
  const compressed = compressContext({
    task: input.task,
    candidates: routed.candidates
  });
  const policy = applyContextPolicy({
    task: input.task,
    contextPackage: compressed.contextPackage
  });
  const protectedContextPackage: ContextPackage = {
    ...compressed.contextPackage,
    finalContext: policy.protectedContext
  };
  const observability = calculateObservability({
    candidates: compressed.candidates,
    compressedTokenEstimate: compressed.compressionResult.compressedTokenCount
  });

  const timeline: TransactionTimelineEvent[] = [
    buildEvent("begin", "begin", "Transaction initialized.", {
      candidateCount: input.candidateChunks.length,
      taskType: input.task.type
    }),
    buildEvent("routed", "route", "Context routing completed.", {
      selectedChunkIds: routed.routingDecision.selectedChunkIds,
      budgetUsed: routed.routingDecision.budgetUsed
    }),
    buildEvent("compressed", "compress", "Selected context compressed.", {
      compressedTokenCount: compressed.compressionResult.compressedTokenCount
    }),
    buildEvent("policy_applied", "policy", "Context policy applied.", {
      policyStatus: policy.status,
      flags: policy.flags
    })
  ];

  return {
    status: "pending",
    task: input.task,
    routingDecision: routed.routingDecision,
    compressionResult: compressed.compressionResult,
    policyResult: policy,
    contextPackage: protectedContextPackage,
    observability,
    candidateChunks: compressed.candidates,
    timeline,
    tags: input.tags
  };
};

export const prepareTransactionCompletion = (
  transaction: ContextTransactionDetail,
  input: CompleteTransactionRequest
): PreparedTransactionCompletion => {
  const completedAt = nowIso();
  const lifecycleLatencyMs = Math.max(
    0,
    new Date(completedAt).getTime() - new Date(transaction.createdAt).getTime()
  );
  const observability = {
    ...transaction.observability,
    lifecycleLatencyMs,
    modelLatencyMs: input.execution.latencyMs
  };
  const status = input.outcome.status === "failed" ? "failed" : "completed";

  return {
    status,
    execution: input.execution,
    outcome: input.outcome,
    observability,
    timelineEvent: buildEvent(
      status === "failed" ? "failed" : "completed",
      "complete",
      status === "failed"
        ? "Transaction completed with a failed outcome."
        : "Transaction completed successfully.",
      {
        provider: input.execution.provider,
        model: input.execution.model,
        outcomeStatus: input.outcome.status
      }
    ),
    completedAt
  };
};
