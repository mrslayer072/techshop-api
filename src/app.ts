import express, { type Express } from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import { corsOptions } from "./config/cors";
import { generalLimiter } from "./config/rateLimit";
import routes from "./routes";
import { notFound } from "./middleware/notFound.middleware";
import { errorHandler } from "./middleware/error.middleware";
import { env } from "./config/env";

/**
 * Middleware ordering matters. Left to right is the order a request sees:
 *
 *   helmet → cors → body-parsers → morgan → rate-limit → /api → notFound → error
 *
 * - Security headers first so everything downstream benefits from them.
 * - CORS before any route so preflights short-circuit cleanly.
 * - Body parsers before routes (obvious), but after CORS so malformed
 *   preflights still get CORS headers back.
 * - Rate limiter AFTER parsing so 429 responses carry a proper JSON body.
 * - notFound + errorHandler are last; Express won't reach them unless
 *   nothing else matched / a handler called next(err).
 */
export function buildApp(): Express {
  const app = express();

  // Trust proxy so rate-limiting sees real client IPs when we're behind
  // a reverse proxy (nginx, Railway, Fly.io etc). Set to 1 — we don't
  // want to blindly trust arbitrarily deep X-Forwarded-For chains.
  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));

  // Morgan: dev format locally (short + colored), combined in prod (access-log).
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

  // Health-check BEFORE rate limiter so orchestrators (Docker, k8s, Fly)
  // never get 429'd and kill the container by mistake.
  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use(generalLimiter);

  app.use("/api", routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
