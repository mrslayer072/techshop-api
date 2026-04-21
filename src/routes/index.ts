import { Router } from "express";
import authRoutes from "./auth.routes";
import productRoutes from "./product.routes";
import categoryRoutes from "./category.routes";
import orderRoutes from "./order.routes";
import userRoutes from "./user.routes";
import contactRoutes from "./contact.routes";
import adminRoutes from "./admin.routes";

/**
 * Single mount point. app.ts mounts this at /api, so every endpoint lives
 * under /api/<namespace>/... — keeps the URL space predictable and makes
 * it trivial to add a version prefix later (/api/v2, etc) without edits
 * to any per-namespace route file.
 */
const router = Router();

router.use("/auth", authRoutes);
router.use("/products", productRoutes);
router.use("/categories", categoryRoutes);
router.use("/orders", orderRoutes);
router.use("/user", userRoutes);
router.use("/contact", contactRoutes);
router.use("/admin", adminRoutes);

export default router;
