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
import type { InventoryItem } from "./InventoryItem.model";
import type { Transaction } from "./Transaction.model";

export class TransactionLine extends Model<
  InferAttributes<TransactionLine>,
  InferCreationAttributes<TransactionLine>
> {
  declare id: CreationOptional<string>;
  declare transactionId: ForeignKey<Transaction["id"]>;
  declare inventoryItemId: ForeignKey<InventoryItem["id"]>;
  declare quantity: number;
  declare unitPrice: number;
  declare taxRate: CreationOptional<number>;
  declare taxAmount: CreationOptional<number>;
  declare discountPct: CreationOptional<number>;
  declare discountAmount: CreationOptional<number>;
  declare lineTotal: CreationOptional<number>;
  declare costPriceAtTxn: CreationOptional<number>;
  declare notes: CreationOptional<string | null>;

  declare item?: NonAttribute<InventoryItem>;
}

TransactionLine.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    transactionId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "transaction_id",
    },
    inventoryItemId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "inventory_item_id",
    },
    quantity: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      validate: { min: 0.001 },
    },
    unitPrice: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      field: "unit_price",
      validate: { min: 0 },
    },
    taxRate: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      allowNull: false,
      field: "tax_rate",
    },
    taxAmount: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0,
      allowNull: false,
      field: "tax_amount",
    },
    discountPct: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      allowNull: false,
      field: "discount_pct",
    },
    discountAmount: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0,
      allowNull: false,
      field: "discount_amount",
    },
    lineTotal: {
      type: DataTypes.DECIMAL(14, 2),
      defaultValue: 0,
      allowNull: false,
      field: "line_total",
    },
    costPriceAtTxn: {
      type: DataTypes.DECIMAL(12, 4),
      defaultValue: 0,
      allowNull: false,
      field: "cost_price_at_txn",
    },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    modelName: "TransactionLine",
    tableName: "transaction_lines",
    timestamps: false,
    paranoid: false,
    indexes: [
      { fields: ["transaction_id"] },
      { fields: ["inventory_item_id"] },
    ],
  },
);
