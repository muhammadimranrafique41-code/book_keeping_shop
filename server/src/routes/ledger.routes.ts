import { Router } from "express";
import { ledgerController } from "../controllers/ledger.controller";
import { asyncHandler } from "../middleware/asyncHandler";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { LedgerListQuerySchema } from "../schemas/ledger.schema";

const router = Router();
router.use(authenticate);

const ledgerRoles = authorize("owner", "manager", "auditor");

router.get(
  "/entries",
  ledgerRoles,
  validate(LedgerListQuerySchema, "query"),
  asyncHandler(ledgerController.listEntries),
);
router.get("/entries/:id", ledgerRoles, asyncHandler(ledgerController.getEntry));
router.get("/accounts", ledgerRoles, asyncHandler(ledgerController.listAccounts));
router.get(
  "/accounts/:id/balance",
  ledgerRoles,
  asyncHandler(ledgerController.accountBalance),
);
router.get(
  "/trial-balance",
  authorize("owner", "auditor"),
  asyncHandler(ledgerController.trialBalance),
);

export default router;
