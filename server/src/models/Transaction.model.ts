import {
    DataTypes,
    Model,
    type CreationOptional,
    type ForeignKey,
    type HasManyGetAssociationsMixin,
    type InferAttributes,
    type InferCreationAttributes,
    type NonAttribute,
} from "sequelize";
import { sequelize } from "../config/database";
import type { TransactionLine } from "./TransactionLine.model";

export type TxnType =
  | "sale"
  | "purchase"
  | "return_sale"
  | "return_purchase"
  | "adjustment_in"
  | "adjustment_out"
  | "opening_stock";

export type TxnStatus = "draft" | "confirmed" | "cancelled" | "void";

export class Transaction extends Model<
  InferAttributes<Transaction>,
  InferCreationAttributes<Transaction>
> {
  declare id: CreationOptional<string>;
  declare txnNumber: string;
  declare txnType: TxnType;
  declare txnStatus: CreationOptional<TxnStatus>;
  declare txnDate: string | Date;
  declare referenceNo: CreationOptional<string | null>;
  declare partyId: CreationOptional<string | null>;
  declare partyType: CreationOptional<"supplier" | "customer" | null>;
  declare subtotal: CreationOptional<number>;
  declare taxAmount: CreationOptional<number>;
  declare discountAmount: CreationOptional<number>;
  declare totalAmount: CreationOptional<number>;
  declare paidAmount: CreationOptional<number>;
  declare notes: CreationOptional<string | null>;
  declare createdBy: ForeignKey<string>;
  declare confirmedBy: ForeignKey<string | null>;
  declare confirmedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;

  declare lines?: NonAttribute<TransactionLine[]>;
  declare getLines: HasManyGetAssociationsMixin<TransactionLine>;
}

Transaction.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    txnNumber: {
      type: DataTypes.STRING(30),
      allowNull: false,
      unique: true,
      field: "txn_number",
    },
    txnType: {
      type: DataTypes.ENUM(
        "sale",
        "purchase",
        "return_sale",
        "return_purchase",
        "adjustment_in",
        "adjustment_out",
        "opening_stock",
      ),
      allowNull: false,
      field: "txn_type",
    },
    txnStatus: {
      type: DataTypes.ENUM("draft", "confirmed", "cancelled", "void"),
      defaultValue: "draft",
      allowNull: false,
      field: "txn_status",
    },
    txnDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: "txn_date",
    },
    referenceNo: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "reference_no",
    },
    partyId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "party_id",
    },
    partyType: {
      type: DataTypes.STRING(20),
      allowNull: true,
      field: "party_type",
    },
    subtotal: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      allowNull: false,
    },
    taxAmount: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      allowNull: false,
      field: "tax_amount",
    },
    discountAmount: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      allowNull: false,
      field: "discount_amount",
    },
    totalAmount: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      allowNull: false,
      field: "total_amount",
    },
    paidAmount: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      allowNull: false,
      field: "paid_amount",
    },
    notes: { type: DataTypes.TEXT, allowNull: true },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "created_by",
    },
    confirmedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "confirmed_by",
    },
    confirmedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "confirmed_at",
    },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
    deletedAt: { type: DataTypes.DATE, field: "deleted_at" },
  },
  {
    sequelize,
    modelName: "Transaction",
    tableName: "transactions",
    paranoid: true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ["txn_number"] },
      { fields: ["txn_type", "txn_date"] },
      { fields: ["txn_status"] },
      { fields: ["party_id", "party_type"] },
      { fields: ["txn_date"] },
      { fields: ["created_by"] },
    ],
  },
);
