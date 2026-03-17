import type { FastifyInstance } from "fastify";
import { ZodError, z } from "zod";
import {
  beginTransactionRequestSchema,
  listTransactionsQuerySchema,
  listTransactionsResponseSchema,
  completeTransactionRequestSchema
} from "@context-engine/shared";
import {
  buildContextTransactionReplay,
  beginContextTransaction,
  prepareTransactionCompletion
} from "@context-engine/core";

import { TransactionRepository } from "../repositories/transaction-repository";

const transactionParamsSchema = z.object({
  id: z.string().min(1)
});

export const registerTransactionRoutes = async (
  app: FastifyInstance,
  repository: TransactionRepository
) => {
  app.get("/v1/transactions", async (request) => {
    const query = listTransactionsQuerySchema.parse(request.query);
    const transactions = await repository.list(query);

    return listTransactionsResponseSchema.parse({
      transactions
    });
  });

  app.get("/v1/transactions/:id", async (request, reply) => {
    const params = transactionParamsSchema.parse(request.params);
    const transaction = await repository.getById(params.id);

    if (!transaction) {
      return reply.code(404).send({
        message: "Transaction not found."
      });
    }

    return transaction;
  });

  app.get("/v1/transactions/:id/replay", async (request, reply) => {
    const params = transactionParamsSchema.parse(request.params);
    const transaction = await repository.getById(params.id);

    if (!transaction) {
      return reply.code(404).send({
        message: "Transaction not found."
      });
    }

    return buildContextTransactionReplay(transaction);
  });

  app.post("/v1/transactions/begin", async (request, reply) => {
    const payload = beginTransactionRequestSchema.parse(request.body);
    const prepared = beginContextTransaction(payload);
    const transaction = await repository.create({
      orgId: payload.orgId,
      projectId: payload.projectId,
      agentId: payload.agentId,
      prepared
    });

    return reply.code(201).send(transaction);
  });

  app.post("/v1/transactions/:id/complete", async (request, reply) => {
    const params = transactionParamsSchema.parse(request.params);
    const payload = completeTransactionRequestSchema.parse(request.body);
    const existing = await repository.getById(params.id);

    if (!existing) {
      return reply.code(404).send({
        message: "Transaction not found."
      });
    }

    if (existing.status !== "pending") {
      return reply.code(409).send({
        message: "Transaction is already completed."
      });
    }

    const completion = prepareTransactionCompletion(existing, payload);
    const transaction = await repository.complete(params.id, completion);

    return reply.send(transaction);
  });
};
