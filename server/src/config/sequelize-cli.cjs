require("dotenv").config();

/**
 * sequelize-cli reads this file when running `db:migrate`, `db:seed`, etc.
 *
 * Two configurations are supported (matching src/config/database.ts):
 *  1. DATABASE_URL  → single connection string (recommended for Neon /
 *                     Supabase / managed Postgres). SSL is auto-enabled
 *                     when the URL contains "sslmode=require".
 *  2. DB_HOST/DB_NAME/DB_USER/DB_PASSWORD → discrete fields (local dev).
 */

const useUrl = Boolean(process.env.DATABASE_URL);
const sslEnabled =
  process.env.DB_SSL === "true" ||
  process.env.NODE_ENV === "production" ||
  (process.env.DATABASE_URL || "").includes("sslmode=require");

const sharedDefine = {
  underscored: true,
  timestamps: true,
  createdAt: "created_at",
  updatedAt: "updated_at",
  deletedAt: "deleted_at",
};

const sharedDialect = {
  dialect: "postgres",
  define: sharedDefine,
  ...(sslEnabled && {
    dialectOptions: {
      ssl: { require: true, rejectUnauthorized: false },
    },
  }),
};

const baseConfig = useUrl
  ? { url: process.env.DATABASE_URL, ...sharedDialect }
  : {
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || "bookkeeping_shop_dev",
      username: process.env.DB_USER || "bks_dev_user",
      password: process.env.DB_PASSWORD || "dev_password_change_me",
      ...sharedDialect,
    };

module.exports = {
  development: { ...baseConfig },
  test: { ...baseConfig },
  production: {
    ...baseConfig,
    dialectOptions: {
      ssl: { require: true, rejectUnauthorized: false },
    },
  },
};
