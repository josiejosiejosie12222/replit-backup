import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";
import { and, eq, sql } from "drizzle-orm";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });

// Exportiere Helper-Funktionen aus drizzle-orm
export { and, eq, sql } from "drizzle-orm";

// Exportiere alles aus schema (das exportiert bereits alle Tabellen)
export * from "./schema";
