import type { FastifyInstance } from "fastify";
import { healthResponseSchema } from "@context-engine/shared";

export const registerHealthRoutes = async (app: FastifyInstance) => {
  app.get("/health", async () =>
    healthResponseSchema.parse({
      status: "ok",
      service: "context-engine-api"
    })
  );
};
