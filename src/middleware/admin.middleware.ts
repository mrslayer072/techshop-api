import type { Request, Response, NextFunction } from "express";
import { ForbiddenError, UnauthorizedError } from "../utils/errors";

/**
 * Must run AFTER requireAuth. Rejects any non-admin principal.
 * Kept deliberately thin — role logic lives on the User record, not here.
 */
export function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!req.user) return next(new UnauthorizedError("Authentication required"));
  if (req.user.role !== "ADMIN") {
    return next(new ForbiddenError("Admin access required"));
  }
  next();
}
