import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { bootstrapSql } from "./bootstrap-sql";
import { schema } from "./schema";

type AppDb =
  | ReturnType<typeof drizzlePglite<typeof schema>>
  | ReturnType<typeof drizzlePostgres<typeof schema>>;

const globalStore = globalThis as typeof globalThis & {
  __knowledgeDb?: Promise<AppDb>;
};

export function getDb() {
  if (!globalStore.__knowledgeDb) {
    globalStore.__knowledgeDb = createDb();
  }
  return globalStore.__knowledgeDb;
}

async function createDb(): Promise<AppDb> {
  if (process.env.DATABASE_URL) {
    const client = postgres(process.env.DATABASE_URL, { max: 1 });
    const db = drizzlePostgres(client, { schema });
    await client.unsafe(bootstrapSql);
    return db;
  }

  mkdirSync("pglite", { recursive: true });
  const client = new PGlite("pglite/knowledge-cards");
  const db = drizzlePglite(client, { schema });
  await client.exec(bootstrapSql);
  return db;
}
