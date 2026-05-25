import { Router } from "express";
import authRoutes from "./auth.routes";
import inventoryRoutes from "./inventory.routes";
import ledgerRoutes from "./ledger.routes";
import reportRoutes from "./report.routes";
import transactionRoutes from "./transaction.routes";
import userRoutes from "./user.routes";

const router = Router();

router.get("/health", (_req, res) =>
  res.json({ success: true, data: { status: "ok", time: new Date().toISOString() } }),
);

router.use("/auth", authRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/transactions", transactionRoutes);
router.use("/ledger", ledgerRoutes);
router.use("/reports", reportRoutes);
router.use("/users", userRoutes);

export default router;
