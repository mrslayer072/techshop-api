import type { Request, Response, NextFunction } from "express";
import { ZodError, type ZodSchema } from "zod";
import { ValidationError } from "../utils/errors";

type Source = "body" | "query" | "params";

/**
 * Returns an Express middleware that validates one of `body | query | params`
 * against a Zod schema and replaces the request value with the parsed output.
 *
 * This is intentionally single-source per call: composing three independent
 * `validate(schema, "body")`, `validate(schema, "query")` calls reads better
 * at the route than a mega-schema covering all three.
 */
export function validate(schema: ZodSchema, source: Source = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const data = schema.parse(req[source]);
      // Overwrite with parsed data so downstream handlers see coerced/stripped values.
      // `query` and `params` are typed as dictionaries, so assigning a wider
      // object is safe at runtime but needs a cast to satisfy TS.
      (req as unknown as Record<Source, unknown>)[source] = data;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        // Flatten to { field: [messages] } so the frontend can display per-input errors.
        const details = err.flatten().fieldErrors;
        return next(new ValidationError("Validation failed", details));
      }
      next(err);
    }
  };
}
