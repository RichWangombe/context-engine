import { createHash } from "node:crypto";

import {
  contextTransactionReplaySchema,
  type ContextTransactionDetail,
  type ContextTransactionReplay
} from "@context-engine/shared";

const buildReplayKey = (transaction: ContextTransactionDetail): string =>
  createHash("sha256")
    .update(
      JSON.stringify({
        version: "ctxn-replay-v1",
        transactionId: transaction.id,
        contextPackage: {
          systemInstructions: transaction.contextPackage.systemInstructions,
          finalContext: transaction.contextPackage.finalContext,
          selectedChunkIds: transaction.routingDecision.selectedChunkIds,
          tokenBudget: transaction.contextPackage.tokenBudget
        },
        routingDecision: transaction.routingDecision,
        compressionResult: transaction.compressionResult,
        policyResult: transaction.policyResult
      })
    )
    .digest("hex");

export const buildContextTransactionReplay = (
  transaction: ContextTransactionDetail
): ContextTransactionReplay =>
  contextTransactionReplaySchema.parse({
    version: "ctxn-replay-v1",
    transactionId: transaction.id,
    replayKey: buildReplayKey(transaction),
    status: transaction.status,
    policyStatus: transaction.policyStatus,
    createdAt: transaction.createdAt,
    completedAt: transaction.completedAt ?? null,
    task: transaction.task,
    modelInput: {
      systemInstructions: transaction.contextPackage.systemInstructions,
      finalContext: transaction.contextPackage.finalContext,
      selectedChunkIds: transaction.routingDecision.selectedChunkIds,
      tokenBudget: transaction.contextPackage.tokenBudget
    },
    routingDecision: transaction.routingDecision,
    compressionResult: transaction.compressionResult,
    policyResult: transaction.policyResult
  });
