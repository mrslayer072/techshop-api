import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt";
import { UnauthorizedError } from "../utils/errors";
import { prisma } from "../config/db";

/**
 * Extracts the bearer token, verifies it, and attaches a minimal principal
 * to `req.user`. We re-check that the user still exists so tokens belonging
 * to deleted accounts don't linger until expiry.
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new UnauthorizedError("Authentication required");
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) throw new UnauthorizedError("Authentication required");

    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true },
    });
    if (!user) throw new UnauthorizedError("Account no longer exists");

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Same as requireAuth but never rejects — attaches the user if a valid
 * token is present, otherwise sets `req.user = null` and proceeds. Used on
 * routes where auth is optional (e.g., public product browse that could
 * still benefit from knowing who's logged in).
 */
export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      req.user = null;
      return next();
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      req.user = null;
      return next();
    }
    try {
      const payload = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { id: true, email: true, role: true },
      });
      req.user = user ?? null;
    } catch {
      req.user = null;
    }
    next();
  } catch (err) {
    next(err);
  }
}
