import type { ErrorRequestHandler, RequestHandler } from "express";
import {
    EmptyResultError,
    OptimisticLockError,
    ValidationError as SequelizeValidationError,
    UniqueConstraintError,
} from "sequelize";
import { ZodError } from "zod";
import { logger } from "../config/logger";
import { ApiError } from "../utils/ApiError";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  // ── Map known errors to ApiError ──────────────────────────────────
  let apiError: ApiError;

  if (err instanceof ApiError) {
    apiError = err;
  } else if (err instanceof ZodError) {
    apiError = ApiError.badRequest(
      "Validation failed",
      err.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    );
  } else if (err instanceof UniqueConstraintError) {
    const field = err.errors[0]?.path ?? "field";
    apiError = ApiError.conflict(`Duplicate value for ${field}`, err.errors);
  } else if (err instanceof SequelizeValidationError) {
    apiError = ApiError.unprocessable(
      "Database validation failed",
      err.errors.map((e) => ({ path: e.path, message: e.message })),
    );
  } else if (err instanceof OptimisticLockError) {
    apiError = ApiError.conflict(
      "Stale resource — record was modified by another user. Please refresh and retry.",
    );
  } else if (err instanceof EmptyResultError) {
    apiError = ApiError.notFound();
  } else {
    apiError = ApiError.internal(
      err instanceof Error ? err.message : "Unknown error",
    );
  }

  // ── Log ───────────────────────────────────────────────────────────
  const log = {
    method: req.method,
    url: req.originalUrl,
    statusCode: apiError.statusCode,
    code: apiError.code,
    userId: req.user?.id,
  };

  if (apiError.statusCode >= 500) {
    logger.error({ ...log, err }, apiError.message);
  } else {
    logger.warn(log, apiError.message);
  }

  // ── Respond ───────────────────────────────────────────────────────
  res.status(apiError.statusCode).json({
    success: false,
    error: {
      code: apiError.code,
      message: apiError.message,
      ...(apiError.details ? { details: apiError.details } : {}),
    },
  });
};
