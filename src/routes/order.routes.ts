import { Router } from "express";
import * as orderController from "../controllers/order.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import {
  createOrderSchema,
  listOrdersQuerySchema,
} from "../schemas/order.schema";

const router = Router();

// All order routes require auth — guests can't checkout. This matches the
// frontend's auth gate on /checkout.
router.use(requireAuth);

router.post("/", validate(createOrderSchema), orderController.create);
router.get(
  "/",
  validate(listOrdersQuerySchema, "query"),
  orderController.listMine,
);
router.get("/:id", orderController.getMine);

export default router;
