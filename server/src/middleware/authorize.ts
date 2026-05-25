import type { RequestHandler } from "express";
import { ApiError } from "../utils/ApiError";

/**
 * Factory: authorize('owner', 'manager')
 *
 * Passes if the authenticated user holds ANY of the specified roles.
 * Must be mounted AFTER the `authenticate` middleware.
 */
export const authorize =
  (...roles: string[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    const allowed = roles.some((r) => req.user!.roles.includes(r));
    if (!allowed) {
      return next(
        ApiError.forbidden(`Required roles: ${roles.join(", ")}`),
      );
    }
    next();
  };
