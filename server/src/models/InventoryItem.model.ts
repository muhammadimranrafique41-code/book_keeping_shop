import {
    DataTypes,
    Model,
    type CreationOptional,
    type ForeignKey,
    type InferAttributes,
    type InferCreationAttributes,
    type NonAttribute,
} from "sequelize";
import { sequelize } from "../config/database";
import type { Category } from "./Category.model";
import type { Supplier } from "./Supplier.model";
import type { User } from "./User.model";

export type UomType = "unit" | "dozen" | "ream" | "box" | "kg" | "litre" | "pack";
export type ItemStatus = "active" | "discontinued" | "pending";

export class InventoryItem extends Model<
  InferAttributes<InventoryItem>,
  InferCreationAttributes<InventoryItem>
> {
  declare id: CreationOptional<string>;
  declare sku: string;
  declare barcode: CreationOptional<string | null>;
  declare name: string;
  declare description: CreationOptional<string | null>;
  declare categoryId: ForeignKey<string | null>;
  declare supplierId: ForeignKey<string | null>;
  declare uom: CreationOptional<UomType>;
  declare costPrice: number;
  declare sellingPrice: number;
  declare quantityOnHand: CreationOptional<number>;
  declare reorderLevel: CreationOptional<number>;
  declare reorderQuantity: CreationOptional<number>;
  declare maxStockLevel: CreationOptional<number | null>;
  declare status: CreationOptional<ItemStatus>;
  declare taxRate: CreationOptional<number>;
  declare imageUrl: CreationOptional<string | null>;
  declare locationCode: CreationOptional<string | null>;
  declare version: CreationOptional<number>; // optimistic lock
  declare createdBy: ForeignKey<string>;
  declare updatedBy: ForeignKey<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;

  declare category?: NonAttribute<Category>;
  declare supplier?: NonAttribute<Supplier>;
  declare creator?: NonAttribute<User>;

  /** Convenience computed flag (not persisted). */
  get isLowStock(): NonAttribute<boolean> {
    return Number(this.quantityOnHand) <= Number(this.reorderLevel);
  }
}

InventoryItem.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    sku: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    barcode: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(250),
      allowNull: false,
    },
    description: { type: DataTypes.TEXT, allowNull: true },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "category_id",
    },
    supplierId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "supplier_id",
    },
    uom: {
      type: DataTypes.ENUM(
        "unit",
        "dozen",
        "ream",
        "box",
        "kg",
        "litre",
        "pack",
      ),
      defaultValue: "unit",
      allowNull: false,
    },
    costPrice: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      defaultValue: 0,
      field: "cost_price",
      validate: { min: 0 },
    },
    sellingPrice: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      defaultValue: 0,
      field: "selling_price",
      validate: { min: 0 },
    },
    quantityOnHand: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
      field: "quantity_on_hand",
    },
    reorderLevel: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
      field: "reorder_level",
    },
    reorderQuantity: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
      field: "reorder_quantity",
    },
    maxStockLevel: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: true,
      field: "max_stock_level",
    },
    status: {
      type: DataTypes.ENUM("active", "discontinued", "pending"),
      defaultValue: "active",
      allowNull: false,
    },
    taxRate: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      defaultValue: 0,
      field: "tax_rate",
    },
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: "image_url",
    },
    locationCode: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: "location_code",
    },
    version: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "created_by",
    },
    updatedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "updated_by",
    },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
    deletedAt: { type: DataTypes.DATE, field: "deleted_at" },
  },
  {
    sequelize,
    modelName: "InventoryItem",
    tableName: "inventory_items",
    paranoid: true,
    timestamps: true,
    /**
     * Optimistic locking — Sequelize auto-increments `version` on every
     * UPDATE and rejects the write if the version in memory doesn't match
     * the version in the database (raising OptimisticLockError).
     */
    version: true,
    indexes: [
      { unique: true, fields: ["sku"] },
      { unique: true, fields: ["barcode"] },
      { fields: ["category_id"] },
      { fields: ["supplier_id"] },
      { fields: ["status"] },
      { fields: ["quantity_on_hand", "reorder_level"] },
    ],
    scopes: {
      active: { where: { status: "active" } },
      withCategory: { include: [{ association: "category" }] },
      withSupplier: { include: [{ association: "supplier" }] },
    },
  },
);
