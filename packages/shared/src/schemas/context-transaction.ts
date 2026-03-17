import { z } from "zod";

import {
  contextModes,
  outcomeStatuses,
  policyStatuses,
  riskLevels,
  sourceTypes,
  taskTypes,
  transactionEventTypes,
  transactionStatuses
} from "../types/context-transaction";

export const metadataSchema = z.record(z.string(), z.unknown());

export const contextTransactionTaskSchema = z.object({
  type: z.enum(taskTypes),
  query: z.string().min(1),
  riskLevel: z.enum(riskLevels).default("medium"),
  mode: z.enum(contextModes).default("balanced"),
  tokenBudget: z.number().int().positive().max(24000).default(1800),
  metadata: metadataSchema.default({})
});

export const candidateChunkSchema = z.object({
  chunkId: z.string().min(1),
  sourceId: z.string().min(1),
  sourceType: z.enum(sourceTypes).default("document"),
  title: z.string().min(1).optional(),
  content: z.string().min(1),
  tokenCount: z.number().int().positive().optional(),
  relevanceScore: z.number().min(0).max(1).optional(),
  metadata: metadataSchema.default({})
});

export const routedCandidateSchema = candidateChunkSchema.extend({
  estimatedTokenCount: z.number().int().positive(),
  routingScore: z.number().nonnegative(),
  selected: z.boolean(),
  selectedReason: z.string(),
  position: z.number().int().nonnegative().optional(),
  compressedContent: z.string().optional()
});

export const routingDecisionSchema = z.object({
  strategy: z.string().min(1),
  budgetLimit: z.number().int().positive(),
  budgetUsed: z.number().int().nonnegative(),
  selectedChunkIds: z.array(z.string()),
  dropped: z.array(
    z.object({
      chunkId: z.string(),
      reason: z.string()
    })
  )
});

export const compressionResultSchema = z.object({
  strategy: z.string().min(1),
  originalTokenCount: z.number().int().nonnegative(),
  compressedTokenCount: z.number().int().nonnegative(),
  compressionRatio: z.number().nonnegative(),
  compressedContext: z.string().min(1)
});

export const policyResultSchema = z.object({
  status: z.enum(policyStatuses),
  flags: z.array(z.string()),
  redactions: z.array(
    z.object({
      matchType: z.string(),
      replacement: z.string()
    })
  ),
  protectedContext: z.string()
});

export const contextPackageSchema = z.object({
  finalContext: z.string().min(1),
  systemInstructions: z.array(z.string()),
  selectedChunks: z.array(routedCandidateSchema),
  tokenBudget: z.number().int().positive()
});

export const contextTransactionReplayModelInputSchema = z.object({
  systemInstructions: z.array(z.string()),
  finalContext: z.string().min(1),
  selectedChunkIds: z.array(z.string()),
  tokenBudget: z.number().int().positive()
});

export const observabilityMetricsSchema = z.object({
  inputTokenEstimate: z.number().int().nonnegative(),
  selectedTokenEstimate: z.number().int().nonnegative(),
  compressedTokenEstimate: z.number().int().nonnegative(),
  tokenSavings: z.number().int(),
  compressionRatio: z.number().nonnegative(),
  selectionRatio: z.number().nonnegative(),
  lifecycleLatencyMs: z.number().int().nonnegative().optional(),
  modelLatencyMs: z.number().int().nonnegative().optional()
});

export const transactionTimelineEventSchema = z.object({
  type: z.enum(transactionEventTypes),
  phase: z.string().min(1),
  message: z.string().min(1),
  payload: metadataSchema.default({}),
  createdAt: z.string().datetime()
});

export const transactionExecutionSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
  latencyMs: z.number().int().nonnegative(),
  promptTokens: z.number().int().nonnegative().optional(),
  completionTokens: z.number().int().nonnegative().optional(),
  totalTokens: z.number().int().nonnegative().optional(),
  responseText: z.string().optional(),
  metadata: metadataSchema.default({})
});

export const transactionOutcomeSchema = z.object({
  status: z.enum(outcomeStatuses),
  summary: z.string().min(1),
  score: z.number().min(0).max(1).optional(),
  metadata: metadataSchema.default({})
});

export const beginTransactionRequestSchema = z.object({
  orgId: z.string().min(1),
  projectId: z.string().min(1),
  agentId: z.string().min(1),
  task: contextTransactionTaskSchema,
  candidateChunks: z.array(candidateChunkSchema).min(1),
  tags: z.array(z.string()).default([])
});

export const completeTransactionRequestSchema = z.object({
  execution: transactionExecutionSchema,
  outcome: transactionOutcomeSchema
});

export const listTransactionsQuerySchema = z.object({
  projectId: z.string().min(1).optional(),
  agentId: z.string().min(1).optional(),
  status: z.enum(transactionStatuses).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const contextTransactionSummarySchema = z.object({
  id: z.string(),
  orgId: z.string(),
  projectId: z.string(),
  agentId: z.string(),
  status: z.enum(transactionStatuses),
  policyStatus: z.enum(policyStatuses),
  task: contextTransactionTaskSchema,
  candidateCount: z.number().int().nonnegative(),
  selectedCount: z.number().int().nonnegative(),
  observability: observabilityMetricsSchema,
  createdAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable().optional()
});

export const contextTransactionDetailSchema = contextTransactionSummarySchema.extend({
  routingDecision: routingDecisionSchema,
  compressionResult: compressionResultSchema,
  policyResult: policyResultSchema,
  contextPackage: contextPackageSchema,
  execution: transactionExecutionSchema.optional(),
  outcome: transactionOutcomeSchema.optional(),
  candidateChunks: z.array(routedCandidateSchema),
  timeline: z.array(transactionTimelineEventSchema),
  updatedAt: z.string().datetime(),
  tags: z.array(z.string()).default([])
});

export const contextTransactionReplaySchema = z.object({
  version: z.literal("ctxn-replay-v1"),
  transactionId: z.string(),
  replayKey: z.string().length(64),
  status: z.enum(transactionStatuses),
  policyStatus: z.enum(policyStatuses),
  createdAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable().optional(),
  task: contextTransactionTaskSchema,
  modelInput: contextTransactionReplayModelInputSchema,
  routingDecision: routingDecisionSchema,
  compressionResult: compressionResultSchema,
  policyResult: policyResultSchema
});

export const listTransactionsResponseSchema = z.object({
  transactions: z.array(contextTransactionSummarySchema)
});

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.literal("context-engine-api")
});

export type ContextTransactionTask = z.infer<typeof contextTransactionTaskSchema>;
export type CandidateChunk = z.infer<typeof candidateChunkSchema>;
export type RoutedCandidateChunk = z.infer<typeof routedCandidateSchema>;
export type RoutingDecision = z.infer<typeof routingDecisionSchema>;
export type CompressionResult = z.infer<typeof compressionResultSchema>;
export type PolicyResult = z.infer<typeof policyResultSchema>;
export type ContextPackage = z.infer<typeof contextPackageSchema>;
export type ContextTransactionReplayModelInput = z.infer<
  typeof contextTransactionReplayModelInputSchema
>;
export type ObservabilityMetrics = z.infer<typeof observabilityMetricsSchema>;
export type TransactionTimelineEvent = z.infer<typeof transactionTimelineEventSchema>;
export type TransactionExecution = z.infer<typeof transactionExecutionSchema>;
export type TransactionOutcome = z.infer<typeof transactionOutcomeSchema>;
export type BeginTransactionRequest = z.infer<typeof beginTransactionRequestSchema>;
export type CompleteTransactionRequest = z.infer<typeof completeTransactionRequestSchema>;
export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>;
export type ContextTransactionSummary = z.infer<typeof contextTransactionSummarySchema>;
export type ContextTransactionDetail = z.infer<typeof contextTransactionDetailSchema>;
export type ContextTransactionReplay = z.infer<typeof contextTransactionReplaySchema>;
export type ListTransactionsResponse = z.infer<typeof listTransactionsResponseSchema>;
