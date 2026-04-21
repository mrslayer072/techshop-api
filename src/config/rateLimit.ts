import rateLimit, { type Options } from "express-rate-limit";

/**
 * Shared factory so every limiter returns the same JSON error shape and
 * sets `Retry-After`. We deliberately disable legacy `X-RateLimit-*`
 * headers and rely on the standard `RateLimit-*` family instead.
 */
function createLimiter(opts: Partial<Options>) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: true,
    legacyHeaders: false,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    handler: (_req, res, _next, options) => {
      res.status(options.statusCode).json({
        error: {
          message:
            "تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً بعداً تلاش کنید.",
          code: "RATE_LIMITED",
        },
      });
    },
    ...opts,
  });
}

/** Applied to every route under /api/v1 */
export const generalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 100,
});

/** Applied to /auth/login. Higher than register — legit users may typo. */
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
});

/** Applied to /auth/register. Strictest — no reason for 6+ signups from one IP. */
export const strictAuthLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
});

/** Applied to the public contact form. Spam mitigation. */
export const contactLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 3,
});
