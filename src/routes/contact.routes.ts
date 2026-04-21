import { Router } from "express";
import * as contactController from "../controllers/contact.controller";
import { validate } from "../middleware/validate.middleware";
import { requireAuth } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/admin.middleware";
import {
  createContactSchema,
  listContactQuerySchema,
} from "../schemas/contact.schema";
import { contactLimiter } from "../config/rateLimit";

const router = Router();

// Public submit — tight rate limit (3/15min) to deter abuse.
router.post(
  "/",
  contactLimiter,
  validate(createContactSchema),
  contactController.create,
);

// Admin-only inbox.
router.get(
  "/",
  requireAuth,
  requireAdmin,
  validate(listContactQuerySchema, "query"),
  contactController.list,
);
router.patch(
  "/:id/read",
  requireAuth,
  requireAdmin,
  contactController.markRead,
);

export default router;
