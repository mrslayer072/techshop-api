import { Router } from "express";
import * as userController from "../controllers/user.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import {
  changePasswordSchema,
  createAddressSchema,
  updateAddressSchema,
  updateProfileSchema,
} from "../schemas/user.schema";

const router = Router();

router.use(requireAuth);

router.patch(
  "/profile",
  validate(updateProfileSchema),
  userController.updateProfile,
);
router.post(
  "/password",
  validate(changePasswordSchema),
  userController.changePassword,
);

// Address book — all routes are user-scoped; the service rejects access
// to addresses owned by other users.
router.get("/addresses", userController.listAddresses);
router.post(
  "/addresses",
  validate(createAddressSchema),
  userController.createAddress,
);
router.patch(
  "/addresses/:id",
  validate(updateAddressSchema),
  userController.updateAddress,
);
router.delete("/addresses/:id", userController.deleteAddress);

export default router;
