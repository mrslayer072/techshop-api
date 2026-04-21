import { PrismaClient } from "@prisma/client";
import { env } from "./env";

/**
 * Singleton Prisma client. In dev with HMR we'd otherwise open a new
 * connection pool on every reload and exhaust the database.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
