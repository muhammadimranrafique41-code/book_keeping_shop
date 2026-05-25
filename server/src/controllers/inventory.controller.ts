import type { Request, Response } from "express";
import { Category, Supplier } from "../models";
import type {
    CreateInventoryItemDto,
    InventoryListQuery,
    StockAdjustmentDto,
    UpdateInventoryItemDto,
} from "../schemas/inventory.schema";
import { inventoryService } from "../services/inventory.service";
import { buildMeta } from "../utils/pagination";
import { created, noContent, ok } from "../utils/response";

export const inventoryController = {
  async list(req: Request, res: Response) {
    const query =
      ((req as Request & { parsedQuery: InventoryListQuery }).parsedQuery) ??
      ({} as InventoryListQuery);
    const { rows, total } = await inventoryService.list(query);
    return ok(res, rows, undefined, buildMeta(query.page, query.limit, total));
  },

  async getOne(req: Request, res: Response) {
    const item = await inventoryService.getById(req.params.id);
    return ok(res, item);
  },

  async lowStock(_req: Request, res: Response) {
    const items = await inventoryService.getLowStock();
    return ok(res, items);
  },

  async create(req: Request, res: Response) {
    const dto = req.body as CreateInventoryItemDto;
    const item = await inventoryService.create(dto, req.user!.id);
    return created(res, item, "Inventory item created");
  },

  async update(req: Request, res: Response) {
    const item = await inventoryService.update(
      req.params.id,
      req.body as UpdateInventoryItemDto,
      req.user!.id,
    );
    return ok(res, item, "Inventory item updated");
  },

  async remove(req: Request, res: Response) {
    await inventoryService.softDelete(req.params.id);
    return noContent(res);
  },

  async adjustStock(req: Request, res: Response) {
    const item = await inventoryService.adjustStock(
      req.params.id,
      req.body as StockAdjustmentDto,
      req.user!.id,
    );
    return ok(res, item, "Stock adjusted");
  },

  async dashboardStats(_req: Request, res: Response) {
    return ok(res, await inventoryService.dashboardStats());
  },

  async listCategories(_req: Request, res: Response) {
    const categories = await Category.findAll({ order: [["name", "ASC"]] });
    return ok(res, categories);
  },

  async createCategory(req: Request, res: Response) {
    const cat = await Category.create(req.body);
    return created(res, cat, "Category created");
  },

  async listSuppliers(_req: Request, res: Response) {
    const suppliers = await Supplier.findAll({ order: [["name", "ASC"]] });
    return ok(res, suppliers);
  },

  async createSupplier(req: Request, res: Response) {
    const sup = await Supplier.create({ ...req.body, createdBy: req.user!.id });
    return created(res, sup, "Supplier created");
  },
};
