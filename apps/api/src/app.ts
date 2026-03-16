import Fastify from "fastify";
import cors from "@fastify/cors";
import { ZodError } from "zod";

import { prisma } from "./db";
import { TransactionRepository } from "./repositories/transaction-repository";
import { registerHealthRoutes } from "./routes/health";
import { registerTransactionRoutes } from "./routes/transactions";

export const buildApp = async () => {
  const app = Fastify({
    logger: true
  });
  const repository = new TransactionRepository(prisma);

  await app.register(cors, {
    origin: true
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({
        message: "Validation failed.",
        issues: error.issues
      });
    }

    app.log.error(error);
    return reply.code(500).send({
      message: "Internal server error."
    });
  });

  await registerHealthRoutes(app);
  await registerTransactionRoutes(app, repository);

  return app;
};
