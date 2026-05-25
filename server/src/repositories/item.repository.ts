import { Op, type FindAndCountOptions, type WhereOptions } from "sequelize";
import {
    Category,
    InventoryItem,
    Supplier,
} from "../models";
import type { InventoryListQuery } from "../schemas/inventory.schema";

const SORT_COLUMN_MAP: Record<
  NonNullable<InventoryListQuery["sortBy"]>,
  string
> = {
  name: "name",
  sku: "sku",
  quantityOnHand: "quantity_on_hand",
  createdAt: "created_at",
  sellingPrice: "selling_price",
};

export class ItemRepository {
  /**
   * Paginated list with filtering, search, and sort. Returns items + total
   * for the matching set so the controller can build a pagination envelope.
   */
  async list(query: InventoryListQuery) {
    const where: WhereOptions = {};

    if (query.search) {
      Object.assign(where, {
        [Op.or]: [
          { name: { [Op.iLike]: `%${query.search}%` } },
          { sku: { [Op.iLike]: `%${query.search}%` } },
          { barcode: { [Op.iLike]: `%${query.search}%` } },
        ],
      });
    }
    if (query.categoryId) Object.assign(where, { categoryId: query.categoryId });
    if (query.supplierId) Object.assign(where, { supplierId: query.supplierId });
    if (query.status) Object.assign(where, { status: query.status });

    if (query.lowStock) {
      // quantity_on_hand <= reorder_level — expressed via Op.lte on a column ref
      Object.assign(where, {
        [Op.and]: [
          { status: "active" },
          {
            quantityOnHand: {
              // Using literal column comparison
              [Op.lte]: { [Op.col]: "reorder_level" } as never,
            },
          },
        ],
      });
    }

    const opts: FindAndCountOptions = {
      where,
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
      order: [[SORT_COLUMN_MAP[query.sortBy], query.sortOrder.toUpperCase()]],
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
        { model: Supplier, as: "supplier", attributes: ["id", "name"] },
      ],
      distinct: true,
    };

    const { rows, count } = await InventoryItem.findAndCountAll(opts);
    return { rows, total: count };
  }

  findById(id: string) {
    return InventoryItem.findByPk(id, {
      include: [
        { model: Category, as: "category" },
        { model: Supplier, as: "supplier" },
      ],
    });
  }

  findBySku(sku: string) {
    return InventoryItem.findOne({ where: { sku } });
  }

  /**
   * Returns the count of currently-low-stock active items.
   */
  async lowStockCount(): Promise<number> {
    return InventoryItem.count({
      where: {
        status: "active",
        [Op.and]: [
          {
            quantityOnHand: {
              [Op.lte]: { [Op.col]: "reorder_level" } as never,
            },
          },
        ],
      },
    });
  }

  /** Items currently at or below their reorder level. */
  async findLowStock() {
    return InventoryItem.findAll({
      where: {
        status: "active",
        [Op.and]: [
          {
            quantityOnHand: {
              [Op.lte]: { [Op.col]: "reorder_level" } as never,
            },
          },
        ],
      },
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
        { model: Supplier, as: "supplier", attributes: ["id", "name"] },
      ],
      order: [["name", "ASC"]],
    });
  }
}

export const itemRepository = new ItemRepository();
