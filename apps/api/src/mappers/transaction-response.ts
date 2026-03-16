import {
  ContextMode as PrismaContextMode,
  ContextTransactionStatus as PrismaTransactionStatus,
  PolicyStatus as PrismaPolicyStatus,
  RiskLevel as PrismaRiskLevel,
  TransactionEventType as PrismaTransactionEventType,
  type ContextTransaction,
  type ContextCandidate,
  type ContextTransactionEvent,
  type Prisma
} from "@prisma/client";
import {
  compressionResultSchema,
  contextPackageSchema,
  contextTransactionDetailSchema,
  contextTransactionSummarySchema,
  contextTransactionTaskSchema,
  observabilityMetricsSchema,
  policyResultSchema,
  routedCandidateSchema,
  routingDecisionSchema,
  transactionExecutionSchema,
  transactionOutcomeSchema,
  transactionTimelineEventSchema,
  type ContextTransactionDetail,
  type ContextTransactionSummary
} from "@context-engine/shared";

const riskLevelFromPrisma: Record<PrismaRiskLevel, "low" | "medium" | "high"> = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high"
};

const modeFromPrisma: Record<PrismaContextMode, "economy" | "balanced" | "precision"> = {
  ECONOMY: "economy",
  BALANCED: "balanced",
  PRECISION: "precision"
};

const statusFromPrisma: Record<PrismaTransactionStatus, "pending" | "completed" | "failed"> = {
  PENDING: "pending",
  COMPLETED: "completed",
  FAILED: "failed"
};

const policyStatusFromPrisma: Record<PrismaPolicyStatus, "approved" | "redacted" | "blocked"> = {
  APPROVED: "approved",
  REDACTED: "redacted",
  BLOCKED: "blocked"
};

const eventTypeFromPrisma: Record<
  PrismaTransactionEventType,
  "begin" | "routed" | "compressed" | "policy_applied" | "completed" | "failed"
> = {
  BEGIN: "begin",
  ROUTED: "routed",
  COMPRESSED: "compressed",
  POLICY_APPLIED: "policy_applied",
  COMPLETED: "completed",
  FAILED: "failed"
};

export const riskLevelToPrisma: Record<"low" | "medium" | "high", PrismaRiskLevel> = {
  low: "LOW",
  medium: "MEDIUM",
  high: "HIGH"
};

export const modeToPrisma: Record<"economy" | "balanced" | "precision", PrismaContextMode> = {
  economy: "ECONOMY",
  balanced: "BALANCED",
  precision: "PRECISION"
};

export const statusToPrisma: Record<"pending" | "completed" | "failed", PrismaTransactionStatus> = {
  pending: "PENDING",
  completed: "COMPLETED",
  failed: "FAILED"
};

export const policyStatusToPrisma: Record<
  "approved" | "redacted" | "blocked",
  PrismaPolicyStatus
> = {
  approved: "APPROVED",
  redacted: "REDACTED",
  blocked: "BLOCKED"
};

export const eventTypeToPrisma: Record<
  "begin" | "routed" | "compressed" | "policy_applied" | "completed" | "failed",
  PrismaTransactionEventType
> = {
  begin: "BEGIN",
  routed: "ROUTED",
  compressed: "COMPRESSED",
  policy_applied: "POLICY_APPLIED",
  completed: "COMPLETED",
  failed: "FAILED"
};

type TransactionWithRelations = Prisma.ContextTransactionGetPayload<{
  include: {
    candidates: {
      orderBy: {
        createdAt: "asc";
      };
    };
    events: {
      orderBy: {
        createdAt: "asc";
      };
    };
  };
}>;

const mapTask = (transaction: ContextTransaction) =>
  contextTransactionTaskSchema.parse({
    type: transaction.taskType,
    query: transaction.taskQuery,
    riskLevel: riskLevelFromPrisma[transaction.riskLevel],
    mode: modeFromPrisma[transaction.mode],
    tokenBudget: transaction.tokenBudget,
    metadata: transaction.taskMetadata ?? {}
  });

const mapCandidate = (candidate: ContextCandidate) =>
  routedCandidateSchema.parse({
    chunkId: candidate.chunkId,
    sourceId: candidate.sourceId,
    sourceType: candidate.sourceType,
    title: candidate.title ?? undefined,
    content: candidate.content,
    tokenCount: candidate.tokenCount,
    metadata: candidate.metadata ?? {},
    estimatedTokenCount: candidate.tokenCount,
    routingScore: candidate.routingScore,
    selected: candidate.selected,
    selectedReason: candidate.selectedReason,
    position: candidate.position ?? undefined,
    compressedContent: candidate.compressedContent ?? undefined
  });

const mapTimelineEvent = (event: ContextTransactionEvent) =>
  transactionTimelineEventSchema.parse({
    type: eventTypeFromPrisma[event.type],
    phase: event.phase,
    message: event.message,
    payload: event.payload ?? {},
    createdAt: event.createdAt.toISOString()
  });

export const mapTransactionSummary = (
  transaction: ContextTransaction
): ContextTransactionSummary =>
  contextTransactionSummarySchema.parse({
    id: transaction.id,
    orgId: transaction.orgId,
    projectId: transaction.projectId,
    agentId: transaction.agentId,
    status: statusFromPrisma[transaction.status],
    policyStatus: policyStatusFromPrisma[transaction.policyStatus],
    task: mapTask(transaction),
    candidateCount: transaction.candidateCount,
    selectedCount: transaction.selectedCount,
    observability: observabilityMetricsSchema.parse(transaction.observability),
    createdAt: transaction.createdAt.toISOString(),
    completedAt: transaction.completedAt?.toISOString() ?? null
  });

export const mapTransactionDetail = (
  transaction: TransactionWithRelations
): ContextTransactionDetail =>
  contextTransactionDetailSchema.parse({
    ...mapTransactionSummary(transaction),
    routingDecision: routingDecisionSchema.parse(transaction.routingDecision),
    compressionResult: compressionResultSchema.parse(transaction.compressionResult),
    policyResult: policyResultSchema.parse(transaction.policyResult),
    contextPackage: contextPackageSchema.parse(transaction.contextPackage),
    execution: transaction.execution
      ? transactionExecutionSchema.parse(transaction.execution)
      : undefined,
    outcome: transaction.outcome ? transactionOutcomeSchema.parse(transaction.outcome) : undefined,
    candidateChunks: transaction.candidates.map(mapCandidate),
    timeline: transaction.events.map(mapTimelineEvent),
    updatedAt: transaction.updatedAt.toISOString(),
    tags: Array.isArray(transaction.tags) ? transaction.tags : []
  });
