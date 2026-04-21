import { Router } from "express";
import * as adminController from "../controllers/admin.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/admin.middleware";
import { validate } from "../middleware/validate.middleware";
import {
  listOrdersQuerySchema,
  updateOrderStatusSchema,
} from "../schemas/order.schema";

const router = Router();

// Guard the whole router: every admin endpoint requires auth + ADMIN role.
router.use(requireAuth, requireAdmin);

// Orders.
router.get(
  "/orders",
  validate(listOrdersQuerySchema, "query"),
  adminController.listOrders,
);
router.get("/orders/:id", adminController.getOrder);
router.patch(
  "/orders/:id/status",
  validate(updateOrderStatusSchema),
  adminController.updateOrderStatus,
);

// Users.
router.get("/users", adminController.listUsers);
router.get("/users/:id", adminController.getUser);
router.patch("/users/:id/role", adminController.setUserRole);

export default router;
