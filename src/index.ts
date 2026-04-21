import { buildApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/db";
import { logger } from "./utils/logger";

/**
 * Startup sequence:
 *   1. Validate env (already done on import of `./config/env`).
 *   2. Connect to Postgres — fail-fast if unreachable.
 *   3. Bind HTTP.
 *   4. Wire up graceful shutdown on SIGTERM/SIGINT so the DB pool drains
 *      cleanly and in-flight requests get a chance to finish.
 */
async function main() {
  await prisma.$connect();
  logger.info("Prisma connected");

  const app = buildApp();
  const server = app.listen(env.PORT, () => {
    logger.info("HTTP server listening", {
      port: env.PORT,
      env: env.NODE_ENV,
    });
  });

  // Graceful shutdown. We give in-flight requests up to 10s to finish
  // before we force-close the socket and disconnect Prisma.
  const shutdown = async (signal: string) => {
    logger.info("Shutdown signal received", { signal });
    const forceExit = setTimeout(() => {
      logger.error("Graceful shutdown timed out, forcing exit");
      process.exit(1);
    }, 10_000).unref();

    server.close(async (err) => {
      if (err) {
        logger.error("HTTP server close errored", { message: err.message });
      }
      await prisma.$disconnect().catch((e) => {
        logger.error("Prisma disconnect errored", {
          message: e instanceof Error ? e.message : String(e),
        });
      });
      clearTimeout(forceExit);
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  // Last-ditch nets — crashes that escape our error middleware still get
  // logged with full context before the process exits.
  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection", {
      reason: reason instanceof Error ? reason.message : String(reason),
    });
  });
  process.on("uncaughtException", (err) => {
    logger.error("Uncaught exception", {
      message: err.message,
      stack: err.stack,
    });
    // An uncaught exception leaves the process in an undefined state;
    // safest course is to exit and let the orchestrator restart us.
    process.exit(1);
  });
}

main().catch((err) => {
  logger.error("Fatal startup error", {
    message: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
  });
  process.exit(1);
});
