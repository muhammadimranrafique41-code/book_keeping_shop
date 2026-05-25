import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { asyncHandler } from "../middleware/asyncHandler";
import { authenticate } from "../middleware/authenticate";
import { authRateLimiter } from "../middleware/rateLimiter";
import { validate } from "../middleware/validate";
import { LoginSchema } from "../schemas/auth.schema";

const router = Router();

router.post(
  "/login",
  authRateLimiter,
  validate(LoginSchema),
  asyncHandler(authController.login),
);

router.get("/me", authenticate, asyncHandler(authController.me));

export default router;
