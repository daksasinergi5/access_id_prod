import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import path from "path";
import fs from "fs";
import * as schema from "./schema";

export type Database =
  | ReturnType<typeof drizzlePg<typeof schema>>
  | ReturnType<typeof drizzlePglite<typeof schema>>;

const globalForDb = globalThis as unknown as {
  __accessDb?: Database;
  __accessPgPool?: Pool;
  __accessPglite?: PGlite;
  __accessDbReady?: Promise<void>;
};

export function isUsingExternalPostgres(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getDb(): Database {
  if (globalForDb.__accessDb) {
    return globalForDb.__accessDb;
  }

  if (isUsingExternalPostgres()) {
    const pool =
      globalForDb.__accessPgPool ??
      new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 10,
      });
    globalForDb.__accessPgPool = pool;
    globalForDb.__accessDb = drizzlePg(pool, { schema });
    return globalForDb.__accessDb;
  }

  const dataDir =
    process.env.PGLITE_DATA_DIR || path.join(process.cwd(), ".data", "pglite");
  if (dataDir !== "memory://") {
    fs.mkdirSync(dataDir, { recursive: true });
    // Clear stale PID lock if a prior local dev process terminated abruptly
    const pidFile = path.join(dataDir, "postmaster.pid");
    if (!globalForDb.__accessPglite && fs.existsSync(pidFile)) {
      try {
        fs.unlinkSync(pidFile);
      } catch {
        // ignore
      }
    }
  }
  const client =
    globalForDb.__accessPglite ??
    new PGlite(dataDir === "memory://" ? undefined : dataDir);
  globalForDb.__accessPglite = client;
  globalForDb.__accessDb = drizzlePglite(client, { schema });
  return globalForDb.__accessDb;
}

export async function closeDb(): Promise<void> {
  if (globalForDb.__accessPgPool) {
    await globalForDb.__accessPgPool.end();
    globalForDb.__accessPgPool = undefined;
  }
  if (globalForDb.__accessPglite) {
    await globalForDb.__accessPglite.close();
    globalForDb.__accessPglite = undefined;
  }
  globalForDb.__accessDb = undefined;
}

export async function execRawSql(sqlText: string): Promise<void> {
  if (isUsingExternalPostgres()) {
    getDb();
    await globalForDb.__accessPgPool!.query(sqlText);
  } else {
    getDb();
    await globalForDb.__accessPglite!.exec(sqlText);
  }
}

export const db = new Proxy({} as Database, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
