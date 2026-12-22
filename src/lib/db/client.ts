import "server-only";
import path from "node:path";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { isLocalMode } from "@/lib/config";
import * as schema from "./schema";
import { encryptedUrl } from "./url";

export type Db = PostgresJsDatabase<typeof schema>;

const cache = globalThis as typeof globalThis & { __rumoDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  cache.__rumoDb ??= connect().catch((error: unknown) => {
    cache.__rumoDb = undefined; // let the next request retry
    throw error;
  });
  return cache.__rumoDb;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    // prepare:false is required by Supabase's transaction-mode pooler.
    return drizzle(postgres(encryptedUrl(url), { prepare: false, max: 5 }), { schema });
  }
  if (!isLocalMode()) throw new Error("DATABASE_URL is not set. See README, “Connect Supabase”.");
  // Browser tests set RUMO_DATA_DIR so they never touch your own practice data.
  return connectLocal(path.resolve(process.env.RUMO_DATA_DIR || ".data", "pg"));
}

/** Postgres compiled to WASM with pgvector, so `npm run dev` works with no accounts or Docker. */
export async function connectLocal(dataDir?: string): Promise<Db> {
  const [{ PGlite }, { vector }, { drizzle: drizzlePglite }, { migrate }, fs] = await Promise.all([
    import("@electric-sql/pglite"),
    import("@electric-sql/pglite-pgvector"),
    import("drizzle-orm/pglite"),
    import("drizzle-orm/pglite/migrator"),
    import("node:fs/promises"),
  ]);
  if (dataDir) await fs.mkdir(path.dirname(dataDir), { recursive: true });
  const client = new PGlite({ dataDir, extensions: { vector } });
  const db = drizzlePglite(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  // Both drivers share Drizzle's Postgres query API, which is all the app uses.
  return db as unknown as Db;
}
