import { Sequelize, type Options } from "sequelize";
import { env } from "./env";

const isProd = env.NODE_ENV === "production";
const isDev = env.NODE_ENV === "development";

/**
 * Build Sequelize options.
 *
 * Two supported configurations:
 *   1. Single connection string in DATABASE_URL (recommended for Neon /
 *      Supabase / managed Postgres). SSL is auto-enabled when the URL
 *      contains `sslmode=require`.
 *   2. Discrete DB_HOST / DB_PORT / DB_NAME / DB_USER / DB_PASSWORD.
 */
const useUrl = Boolean(env.DATABASE_URL);

const sslEnabled =
  env.DB_SSL === true ||
  isProd ||
  (env.DATABASE_URL?.includes("sslmode=require") ?? false);

const sharedOptions: Pick<
  Options,
  "dialect" | "pool" | "logging" | "benchmark" | "define" | "timezone" | "dialectOptions"
> = {
  dialect: "postgres",

  pool: {
    max: 20,
    min: 2,
    acquire: 30_000,
    idle: 10_000,
  },

  logging: isDev ? (msg) => console.log(`\x1b[90m[sql]\x1b[0m ${msg}`) : false,
  benchmark: isDev,

  define: {
    underscored: true,
    paranoid: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
  },

  timezone: "+00:00",

  dialectOptions: {
    ssl: sslEnabled
      ? { require: true, rejectUnauthorized: false }
      : false,
    statement_timeout: 30_000,
    idle_in_transaction_session_timeout: 60_000,
  },
};

export const sequelize = useUrl
  ? new Sequelize(env.DATABASE_URL!, sharedOptions)
  : new Sequelize({
      ...sharedOptions,
      host: env.DB_HOST!,
      port: env.DB_PORT,
      database: env.DB_NAME!,
      username: env.DB_USER!,
      password: env.DB_PASSWORD!,
    });

export async function testDatabaseConnection(): Promise<void> {
  await sequelize.authenticate();
  // eslint-disable-next-line no-console
  console.info(
    `✅ PostgreSQL connection established${useUrl ? " (via DATABASE_URL)" : ""}`,
  );
}
