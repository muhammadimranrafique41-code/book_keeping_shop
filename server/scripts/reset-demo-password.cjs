/**
 * One-shot script: reset the password_hash for the four demo users to a
 * known-good bcrypt hash for the password "demo". Useful when an earlier
 * seed run wrote a stale hash.
 *
 * Run with: node scripts/reset-demo-password.cjs
 */
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { Sequelize } = require("sequelize");

const useUrl = Boolean(process.env.DATABASE_URL);
const sslEnabled =
  process.env.DB_SSL === "true" ||
  process.env.NODE_ENV === "production" ||
  (process.env.DATABASE_URL || "").includes("sslmode=require");

const dialectOptions = sslEnabled
  ? { ssl: { require: true, rejectUnauthorized: false } }
  : undefined;

const sequelize = useUrl
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: "postgres",
      dialectOptions,
      logging: false,
    })
  : new Sequelize({
      dialect: "postgres",
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME,
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      dialectOptions,
      logging: false,
    });

const DEMO_USERNAMES = ["owner", "manager", "cashier", "auditor"];

(async () => {
  try {
    const hash = bcrypt.hashSync("demo", 4);
    const [, count] = await sequelize.query(
      `UPDATE users
         SET password_hash = :hash, updated_at = NOW()
       WHERE username IN (:names)`,
      {
        replacements: { hash, names: DEMO_USERNAMES },
      },
    );
    // eslint-disable-next-line no-console
    console.info(
      `✅ Reset password for ${Array.isArray(count) ? count.length : count} demo user(s). Password is now "demo".`,
    );
    await sequelize.close();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("❌ Failed:", err.message);
    process.exit(1);
  }
})();
