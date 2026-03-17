import { Prisma, type ContextTransaction } from "@prisma/client";
import type { PrismaClient } from "@prisma/client";
import type {
  ContextTransactionDetail,
  ContextTransactionSummary
} from "@context-engine/shared";
import type {
  PreparedContextTransaction,
  PreparedTransactionCompletion
} from "@context-engine/core";

import {
  eventTypeToPrisma,
  mapTransactionDetail,
  mapTransactionSummary,
  modeToPrisma,
  policyStatusToPrisma,
  riskLevelToPrisma,
  statusToPrisma
} from "../mappers/transaction-response";

const detailInclude = {
  candidates: {
    orderBy: {
      createdAt: "asc"
    }
  },
  events: {
    orderBy: {
      createdAt: "asc"
    }
  }
} satisfies Prisma.ContextTransactionInclude;

const toJson = (value: unknown): Prisma.InputJsonValue => value as Prisma.InputJsonValue;

export class TransactionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: {
    orgId: string;
    projectId: string;
    agentId: string;
    prepared: PreparedContextTransaction;
  }): Promise<ContextTransactionDetail> {
    const createdId = await this.prisma.$transaction(async (tx) => {
      const created = await tx.contextTransaction.create({
        data: {
          orgId: input.orgId,
          projectId: input.projectId,
          agentId: input.agentId,
          status: statusToPrisma[input.prepared.status],
          taskType: input.prepared.task.type,
          taskQuery: input.prepared.task.query,
          taskMetadata: toJson(input.prepared.task.metadata),
          riskLevel: riskLevelToPrisma[input.prepared.task.riskLevel],
          mode: modeToPrisma[input.prepared.task.mode],
          tokenBudget: input.prepared.task.tokenBudget,
          candidateCount: input.prepared.candidateChunks.length,
          selectedCount: input.prepared.candidateChunks.filter((candidate) => candidate.selected).length,
          inputTokenEstimate: input.prepared.observability.inputTokenEstimate,
          selectedTokenEstimate: input.prepared.observability.selectedTokenEstimate,
          compressedTokenEstimate: input.prepared.observability.compressedTokenEstimate,
          tokenSavings: input.prepared.observability.tokenSavings,
          routingStrategy: input.prepared.routingDecision.strategy,
          compressionStrategy: input.prepared.compressionResult.strategy,
          policyStatus: policyStatusToPrisma[input.prepared.policyResult.status],
          routingDecision: toJson(input.prepared.routingDecision),
          compressionResult: toJson(input.prepared.compressionResult),
          policyResult: toJson(input.prepared.policyResult),
          contextPackage: toJson(input.prepared.contextPackage),
          observability: toJson(input.prepared.observability),
          tags: toJson(input.prepared.tags)
        }
      });

      if (input.prepared.candidateChunks.length > 0) {
        await tx.contextCandidate.createMany({
          data: input.prepared.candidateChunks.map((candidate) => ({
            transactionId: created.id,
            chunkId: candidate.chunkId,
            sourceId: candidate.sourceId,
            sourceType: candidate.sourceType,
            title: candidate.title,
            content: candidate.content,
            tokenCount: candidate.estimatedTokenCount,
            metadata: toJson(candidate.metadata),
            routingScore: candidate.routingScore,
            selected: candidate.selected,
            selectedReason: candidate.selectedReason,
            position: candidate.position,
            compressedContent: candidate.compressedContent
          }))
        });
      }

      if (input.prepared.timeline.length > 0) {
        await tx.contextTransactionEvent.createMany({
          data: input.prepared.timeline.map((event) => ({
            transactionId: created.id,
            type: eventTypeToPrisma[event.type],
            phase: event.phase,
            message: event.message,
            payload: toJson(event.payload),
            createdAt: new Date(event.createdAt)
          }))
        });
      }

      return created.id;
    });

    const transaction = await this.prisma.contextTransaction.findUniqueOrThrow({
      where: {
        id: createdId
      },
      include: detailInclude
    });

    return mapTransactionDetail(transaction);
  }

  async complete(
    id: string,
    completion: PreparedTransactionCompletion
  ): Promise<ContextTransactionDetail> {
    await this.prisma.$transaction(async (tx) => {
      await tx.contextTransaction.update({
        where: {
          id
        },
        data: {
          status: statusToPrisma[completion.status],
          execution: toJson(completion.execution),
          outcome: toJson(completion.outcome),
          observability: toJson(completion.observability),
          completedAt: new Date(completion.completedAt)
        }
      });

      await tx.contextTransactionEvent.create({
        data: {
          transactionId: id,
          type: eventTypeToPrisma[completion.timelineEvent.type],
          phase: completion.timelineEvent.phase,
          message: completion.timelineEvent.message,
          payload: toJson(completion.timelineEvent.payload),
          createdAt: new Date(completion.timelineEvent.createdAt)
        }
      });
    });

    const transaction = await this.prisma.contextTransaction.findUniqueOrThrow({
      where: {
        id
      },
      include: detailInclude
    });

    return mapTransactionDetail(transaction);
  }

  async getById(id: string): Promise<ContextTransactionDetail | null> {
    const transaction = await this.prisma.contextTransaction.findUnique({
      where: {
        id
      },
      include: detailInclude
    });

    return transaction ? mapTransactionDetail(transaction) : null;
  }

  async list(filters: {
    projectId?: string;
    agentId?: string;
    status?: "pending" | "completed" | "failed";
    limit: number;
  }): Promise<ContextTransactionSummary[]> {
    const where: Prisma.ContextTransactionWhereInput = {
      projectId: filters.projectId,
      agentId: filters.agentId,
      status: filters.status ? statusToPrisma[filters.status] : undefined
    };

    const transactions = await this.prisma.contextTransaction.findMany({
      where,
      orderBy: {
        createdAt: "desc"
      },
      take: filters.limit
    });

    return transactions.map((transaction: ContextTransaction) => mapTransactionSummary(transaction));
  }
}
