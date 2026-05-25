import compression from "compression";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { apiRateLimiter } from "./middleware/rateLimiter";
import "./models"; // eager-load model registry + associations
import routes from "./routes";

export function createApp(): Express {
  const app = express();

  app.set("trust proxy", 1);

  // Security & infra middleware
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((s) => s.trim()),
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false }));
  app.use(
    pinoHttp({
      logger,
      autoLogging: env.NODE_ENV !== "test",
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
      },
    }),
  );

  // Versioned API
  app.use("/api/v1", apiRateLimiter, routes);

  // Health probe at root
  app.get("/", (_req, res) =>
    res.json({
      success: true,
      data: {
        name: "BookKeeping Shop API",
        version: "1.0.0",
        env: env.NODE_ENV,
      },
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
