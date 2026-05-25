import {
    DataTypes,
    Model,
    type CreationOptional,
    type ForeignKey,
    type InferAttributes,
    type InferCreationAttributes,
} from "sequelize";
import { sequelize } from "../config/database";

export type AccountType =
  | "asset"
  | "liability"
  | "equity"
  | "revenue"
  | "expense";

export class Account extends Model<
  InferAttributes<Account>,
  InferCreationAttributes<Account>
> {
  declare id: CreationOptional<string>;
  declare accountCode: string;
  declare name: string;
  declare accountType: AccountType;
  declare parentId: ForeignKey<string | null>;
  declare isSystem: CreationOptional<boolean>;
  declare openingBalance: CreationOptional<number>;
  declare currentBalance: CreationOptional<number>;
  declare description: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Account.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    accountCode: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
      field: "account_code",
    },
    name: { type: DataTypes.STRING(150), allowNull: false },
    accountType: {
      type: DataTypes.ENUM("asset", "liability", "equity", "revenue", "expense"),
      allowNull: false,
      field: "account_type",
    },
    parentId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "parent_id",
    },
    isSystem: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "is_system",
    },
    openingBalance: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      field: "opening_balance",
    },
    currentBalance: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      field: "current_balance",
    },
    description: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at" },
    deletedAt: { type: DataTypes.DATE, field: "deleted_at" },
  },
  {
    sequelize,
    modelName: "Account",
    tableName: "accounts",
    paranoid: true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ["account_code"] },
      { fields: ["account_type"] },
      { fields: ["parent_id"] },
    ],
  },
);
