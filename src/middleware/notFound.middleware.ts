import type { Request, Response, NextFunction } from "express";
import { NotFoundError } from "../utils/errors";

/**
 * Fallback for unmatched routes. Must be registered AFTER all route mounts
 * but BEFORE the error handler. We throw rather than responding directly so
 * the error middleware owns the response shape.
 */
export function notFound(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(new NotFoundError(`Route not found: ${req.method} ${req.path}`));
}
