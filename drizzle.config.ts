import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ||
      "postgresql://access_id:access_id_dev_password@localhost:5432/access_indonesia",
  },
  strict: true,
  verbose: true,
});
