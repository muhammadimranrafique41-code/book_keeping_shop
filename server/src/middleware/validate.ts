import type { Request, RequestHandler } from "express";
import { ZodError, type ZodSchema } from "zod";
import { ApiError } from "../utils/ApiError";

type Source = "body" | "query" | "params";

/**
 * Factory: validate(schema, "body" | "query" | "params")
 *
 * Parses + strips the chosen request portion through Zod. On failure throws
 * a 400 ApiError carrying the structured Zod issue list as `details`.
 *
 * On success the parsed value is reassigned (or, for `query`, attached as
 * `req.parsedQuery` because Express 5's req.query is read-only).
 */
export const validate =
  <T extends ZodSchema>(schema: T, source: Source = "body"): RequestHandler =>
  (req, _res, next) => {
    try {
      const data = req[source];
      const parsed = schema.parse(data);
      if (source === "query") {
        // Express 5's req.query is a read-only getter. Avoid mutating it;
        // attach the parsed copy to a sibling property instead.
        (req as Request & { parsedQuery: unknown }).parsedQuery = parsed;
      } else {
        // body / params are writable
        (req as unknown as Record<Source, unknown>)[source] = parsed;
      }
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return next(
          ApiError.badRequest(
            "Validation failed",
            err.issues.map((i) => ({
              path: i.path.join("."),
              message: i.message,
              code: i.code,
            })),
          ),
        );
      }
      next(err);
    }
  };
