import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Wrap an async route handler so any thrown / rejected error is forwarded
 * to Express's error-handling pipeline. Avoids try/catch in every handler.
 */
export const asyncHandler =
  (
    fn: (
      req: Request,
      res: Response,
      next: NextFunction,
    ) => Promise<unknown>,
  ): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
