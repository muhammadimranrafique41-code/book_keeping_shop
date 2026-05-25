import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { userController } from "../controllers/user.controller";
import { asyncHandler } from "../middleware/asyncHandler";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { CreateUserSchema } from "../schemas/auth.schema";

const router = Router();
router.use(authenticate, authorize("owner"));

router.get("/", asyncHandler(userController.list));
router.post(
  "/",
  validate(CreateUserSchema),
  asyncHandler(authController.createUser),
);

export default router;
