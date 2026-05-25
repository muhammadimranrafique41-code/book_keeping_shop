import { createApp } from "./app";
import { sequelize, testDatabaseConnection } from "./config/database";
import { env } from "./config/env";
import { logger } from "./config/logger";

async function start() {
  try {
    await testDatabaseConnection();
  } catch (err) {
    logger.error({ err }, "Failed to connect to PostgreSQL");
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(
      `🚀 BookKeeping Shop API listening on http://localhost:${env.PORT}`,
    );
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully`);
    server.close(() => logger.info("HTTP server closed"));
    try {
      await sequelize.close();
      logger.info("Database pool closed");
    } catch (err) {
      logger.error({ err }, "Error closing database pool");
    }
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

void start();
