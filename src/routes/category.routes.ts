import { Router } from "express";
import * as categoryController from "../controllers/category.controller";

const router = Router();

// Categories are read-only from the public API. Admin can manage them
// via direct DB / Prisma Studio — we don't expose write endpoints for
// a fixed 5-category taxonomy; adding one would be YAGNI right now.
router.get("/", categoryController.list);
router.get("/:slug", categoryController.getBySlug);

export default router;
