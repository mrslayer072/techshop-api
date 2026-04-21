import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { validate } from "../middleware/validate.middleware";
import { requireAuth } from "../middleware/auth.middleware";
import {
  loginSchema,
  refreshSchema,
  registerSchema,
} from "../schemas/auth.schema";
import { authLimiter, strictAuthLimiter } from "../config/rateLimit";

const router = Router();

// Register is strict-limited: 5 per 15min per IP. Signup spam is a real
// cost (email sending, DB churn) and legit users rarely hit this.
router.post(
  "/register",
  strictAuthLimiter,
  validate(registerSchema),
  authController.register,
);

// Login is limited to 10/15min per IP — tight enough to block credential
// stuffing, loose enough to not lock out fat-fingered legit users.
router.post("/login", authLimiter, validate(loginSchema), authController.login);

// Refresh doesn't need rate limiting beyond the global limiter — each
// refresh invalidates the previous token (rotation), so replay is useless.
router.post("/refresh", validate(refreshSchema), authController.refresh);

router.post("/logout", authController.logout);

router.get("/me", requireAuth, authController.me);

export default router;
