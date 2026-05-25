import type { Response } from "express";
import type { PaginationMeta } from "./pagination";

/**
 * Standard success envelope per §6.1 of the spec.
 */
export function ok<T>(
  res: Response,
  data: T,
  message?: string,
  meta?: PaginationMeta,
): Response {
  return res.json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
    ...(message ? { message } : {}),
  });
}

export function created<T>(res: Response, data: T, message?: string): Response {
  return res.status(201).json({
    success: true,
    data,
    ...(message ? { message } : {}),
  });
}

export function noContent(res: Response): Response {
  return res.status(204).send();
}
