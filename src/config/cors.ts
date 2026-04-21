import type { CorsOptions } from "cors";
import { env } from "./env";

/**
 * Strict CORS: only the configured frontend origin is allowed. Never use
 * wildcard — we send credentials-bearing requests (cookies or auth headers)
 * and `*` is incompatible with `credentials: true`.
 */
export const corsOptions: CorsOptions = {
  origin: env.CORS_ORIGIN,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["Retry-After"],
  maxAge: 86400, // cache preflight for a day
};
