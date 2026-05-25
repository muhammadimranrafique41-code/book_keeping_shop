import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const EnvSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().positive().default(4000),

    /**
     * Either provide a single DATABASE_URL (recommended for Neon, Supabase,
     * Render, etc.) or the discrete DB_* fields. DATABASE_URL takes precedence
     * when present.
     */
    DATABASE_URL: z.string().url().optional(),
    DB_HOST: z.string().min(1).optional(),
    DB_PORT: z.coerce.number().int().positive().default(5432),
    DB_NAME: z.string().min(1).optional(),
    DB_USER: z.string().min(1).optional(),
    DB_PASSWORD: z.string().min(1).optional(),
    /** Set to "true" to force SSL. Auto-true when DATABASE_URL has sslmode=require. */
    DB_SSL: z
      .union([z.boolean(), z.enum(["true", "false"])])
      .transform((v) => v === true || v === "true")
      .optional(),

    JWT_SECRET: z.string().min(32, "JWT_SECRET must be ≥ 32 characters"),
  JWT_EXPIRES_IN: z.string().default("8h"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(14).default(12),

  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().default(200),

  CORS_ORIGIN: z.string().default("http://localhost:3000"),
})
  .refine(
    (v) =>
      Boolean(v.DATABASE_URL) ||
      Boolean(v.DB_HOST && v.DB_NAME && v.DB_USER && v.DB_PASSWORD),
    {
      message:
        "Provide DATABASE_URL or all of DB_HOST/DB_NAME/DB_USER/DB_PASSWORD",
      path: ["DATABASE_URL"],
    },
  );

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error("❌ Invalid environment variables:\n", parsed.error.format());
  // Don't crash in test runs that don't need a real env (jest setup will mock it)
  if (process.env.NODE_ENV !== "test") {
    process.exit(1);
  }
}

export const env = parsed.success
  ? parsed.data
  : ({
      NODE_ENV: "test",
      PORT: 4000,
      DB_HOST: "localhost",
      DB_PORT: 5432,
      DB_NAME: "test",
      DB_USER: "test",
      DB_PASSWORD: "test",
      JWT_SECRET: "test_jwt_secret_must_be_at_least_32_chars_long",
      JWT_EXPIRES_IN: "8h",
      BCRYPT_ROUNDS: 4,
      LOG_LEVEL: "fatal",
      RATE_LIMIT_WINDOW_MS: 60_000,
      RATE_LIMIT_MAX: 200,
      CORS_ORIGIN: "http://localhost:3000",
    } as z.infer<typeof EnvSchema>);

export type Env = typeof env;
