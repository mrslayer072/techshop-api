import { Router } from "express";
import * as productController from "../controllers/product.controller";
import { validate } from "../middleware/validate.middleware";
import { requireAuth } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/admin.middleware";
import {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from "../schemas/product.schema";

const router = Router();

// Public browse + detail.
router.get(
  "/",
  validate(listProductsQuerySchema, "query"),
  productController.list,
);
router.get("/slug/:slug", productController.getBySlug);
router.get("/:id", productController.getById);

// Admin write operations.
router.post(
  "/",
  requireAuth,
  requireAdmin,
  validate(createProductSchema),
  productController.create,
);
router.patch(
  "/:id",
  requireAuth,
  requireAdmin,
  validate(updateProductSchema),
  productController.update,
);
router.delete("/:id", requireAuth, requireAdmin, productController.remove);

export default router;
