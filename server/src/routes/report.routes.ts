import { Router } from "express";
import { reportController } from "../controllers/report.controller";
import { asyncHandler } from "../middleware/asyncHandler";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();
router.use(authenticate);

router.get(
  "/inventory-valuation",
  authorize("owner", "manager"),
  asyncHandler(reportController.inventoryValuation),
);
router.get(
  "/sales-summary",
  authorize("owner", "manager"),
  asyncHandler(reportController.salesSummary),
);
router.get("/low-stock", asyncHandler(reportController.lowStock));

export default router;
