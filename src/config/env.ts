import dotenv from "dotenv";
import { z } from "zod";

// Load .env into process.env before we parse.
dotenv.config();

/**
 * All env access in the codebase goes through this module. Direct
 * process.env reads elsewhere are a bug — they bypass validation.
 */
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
  JWT_ACCESS_EXPIRY: z.string().default("15m"),
  JWT_REFRESH_EXPIRY: z.string().default("7d"),

  CORS_ORIGIN: z.string().url(),

  ADMIN_EMAIL: z.string().email(),
  ADMIN_PASSWORD: z.string().min(8),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error(
    "\n❌ Invalid environment configuration. The server will not start.",
  );
  for (const issue of parsed.error.issues) {
    // eslint-disable-next-line no-console
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

// Additional cross-field validation: access and refresh secrets must differ.
if (parsed.data.JWT_ACCESS_SECRET === parsed.data.JWT_REFRESH_SECRET) {
  // eslint-disable-next-line no-console
  console.error(
    "\n❌ JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different values.",
  );
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
