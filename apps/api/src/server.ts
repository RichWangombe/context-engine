import { buildApp } from "./app";
import { env } from "./env";
import { prisma } from "./db";

const start = async () => {
  const app = await buildApp();

  try {
    await app.listen({
      host: env.API_HOST,
      port: env.API_PORT
    });
  } catch (error) {
    app.log.error(error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

void start();
