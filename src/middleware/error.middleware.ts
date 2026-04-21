import type { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";
import { env } from "../config/env";

/**
 * Single exit point for all errors. Known AppError subclasses carry their
 * own statusCode/code; Prisma errors are mapped to a sensible HTTP status;
 * anything else is logged and returns a generic 500 — we never leak stack
 * traces or internal messages to clients in production.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  // Our typed errors — trust their statusCode/code/details.
  if (err instanceof AppError) {
    // 4xx is expected (client mistake); 5xx is a bug worth investigating.
    const level = err.statusCode >= 500 ? "error" : "warn";
    logger[level]("Request failed", {
      path: req.path,
      method: req.method,
      code: err.code,
      message: err.message,
    });
    res.status(err.statusCode).json({
      error: {
        message: err.message,
        code: err.code,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  // Prisma: P2002 unique constraint → 409 Conflict; P2025 not found → 404.
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({
        error: {
          message: "Resource already exists",
          code: "CONFLICT",
          details: { target: err.meta?.target },
        },
      });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({
        error: { message: "Resource not found", code: "NOT_FOUND" },
      });
      return;
    }
  }

  // Unknown — log full error server-side, return opaque message to client.
  const message = err instanceof Error ? err.message : String(err);
  const stack = err instanceof Error ? err.stack : undefined;
  logger.error("Unhandled error", {
    path: req.path,
    method: req.method,
    message,
    ...(env.NODE_ENV !== "production" && stack ? { stack } : {}),
  });
  res.status(500).json({
    error: {
      message:
        env.NODE_ENV === "production" ? "Internal server error" : message,
      code: "INTERNAL_ERROR",
    },
  });
}
