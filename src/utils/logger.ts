import { env } from "../config/env";

type Level = "info" | "warn" | "error";

/**
 * A tiny structured logger. JSON in production (greppable), human-readable
 * in dev. Pluggable for a real transport later (Pino/Winston/OTel) without
 * touching call sites.
 */
function write(level: Level, message: string, meta?: Record<string, unknown>) {
  const entry = {
    level,
    time: new Date().toISOString(),
    message,
    ...(meta ?? {}),
  };

  const line =
    env.NODE_ENV === "production"
      ? JSON.stringify(entry)
      : `[${entry.time}] ${level.toUpperCase()} — ${message}${
          meta ? " " + JSON.stringify(meta) : ""
        }`;

  // eslint-disable-next-line no-console
  (level === "error" ? console.error : console.log)(line);
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) =>
    write("info", message, meta),
  warn: (message: string, meta?: Record<string, unknown>) =>
    write("warn", message, meta),
  error: (message: string, meta?: Record<string, unknown>) =>
    write("error", message, meta),
};
