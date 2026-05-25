import { Router } from "express";
import { transactionController } from "../controllers/transaction.controller";
import { asyncHandler } from "../middleware/asyncHandler";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import {
    CreateTransactionSchema,
    TransactionListQuerySchema,
    VoidTransactionSchema,
} from "../schemas/transaction.schema";

const router = Router();
router.use(authenticate);

router.get(
  "/",
  validate(TransactionListQuerySchema, "query"),
  asyncHandler(transactionController.list),
);
router.get("/:id", asyncHandler(transactionController.getOne));
router.get(
  "/:id/ledger",
  authorize("owner", "manager", "auditor"),
  asyncHandler(transactionController.ledger),
);

router.post(
  "/",
  authorize("owner", "manager", "cashier"),
  validate(CreateTransactionSchema),
  asyncHandler(transactionController.create),
);
router.post(
  "/:id/confirm",
  authorize("owner", "manager"),
  asyncHandler(transactionController.confirm),
);
router.post(
  "/:id/cancel",
  authorize("owner", "manager"),
  asyncHandler(transactionController.cancel),
);
router.post(
  "/:id/void",
  authorize("owner"),
  validate(VoidTransactionSchema),
  asyncHandler(transactionController.void),
);

export default router;
