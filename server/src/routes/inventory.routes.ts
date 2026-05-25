import { Router } from "express";
import { inventoryController } from "../controllers/inventory.controller";
import { asyncHandler } from "../middleware/asyncHandler";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import {
    CreateCategorySchema,
    CreateInventoryItemSchema,
    CreateSupplierSchema,
    InventoryListQuerySchema,
    StockAdjustmentSchema,
    UpdateInventoryItemSchema,
} from "../schemas/inventory.schema";

const router = Router();

router.use(authenticate);

// ── Read endpoints (any authenticated user) ─────────────────────────
router.get(
  "/items",
  validate(InventoryListQuerySchema, "query"),
  asyncHandler(inventoryController.list),
);
router.get("/items/low-stock", asyncHandler(inventoryController.lowStock));
router.get("/items/:id", asyncHandler(inventoryController.getOne));
router.get(
  "/dashboard-stats",
  asyncHandler(inventoryController.dashboardStats),
);

// ── Write endpoints (owner / manager) ───────────────────────────────
router.post(
  "/items",
  authorize("owner", "manager"),
  validate(CreateInventoryItemSchema),
  asyncHandler(inventoryController.create),
);
router.put(
  "/items/:id",
  authorize("owner", "manager"),
  validate(UpdateInventoryItemSchema),
  asyncHandler(inventoryController.update),
);
router.patch(
  "/items/:id",
  authorize("owner", "manager"),
  validate(UpdateInventoryItemSchema),
  asyncHandler(inventoryController.update),
);
router.delete(
  "/items/:id",
  authorize("owner"),
  asyncHandler(inventoryController.remove),
);
router.post(
  "/items/:id/adjust-stock",
  authorize("owner", "manager"),
  validate(StockAdjustmentSchema),
  asyncHandler(inventoryController.adjustStock),
);

// ── Categories ──────────────────────────────────────────────────────
router.get("/categories", asyncHandler(inventoryController.listCategories));
router.post(
  "/categories",
  authorize("owner", "manager"),
  validate(CreateCategorySchema),
  asyncHandler(inventoryController.createCategory),
);

// ── Suppliers ───────────────────────────────────────────────────────
router.get("/suppliers", asyncHandler(inventoryController.listSuppliers));
router.post(
  "/suppliers",
  authorize("owner", "manager"),
  validate(CreateSupplierSchema),
  asyncHandler(inventoryController.createSupplier),
);

export default router;
