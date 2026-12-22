import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { sql } from "drizzle-orm";
import { bootstrapSql } from "./bootstrap-sql";
import { schema } from "./schema";

type AppDb =
  | ReturnType<typeof drizzlePglite<typeof schema>>
  | ReturnType<typeof drizzlePostgres<typeof schema>>;

const globalStore = globalThis as typeof globalThis & {
  __knowledgeDb?: Promise<AppDb>;
  __knowledgeCardPosition?: Promise<void>;
  __knowledgeStackClip?: Promise<void>;
  __knowledgeCurriculumRemoval?: Promise<void>;
};

export function getDb() {
  if (!globalStore.__knowledgeDb) {
    globalStore.__knowledgeDb = createDb();
  }
  return globalStore.__knowledgeDb.then(async (db) => {
    if (!globalStore.__knowledgeCardPosition) {
      globalStore.__knowledgeCardPosition = ensureCardPosition(db);
    }
    await globalStore.__knowledgeCardPosition;
    if (!globalStore.__knowledgeStackClip) {
      globalStore.__knowledgeStackClip = db.execute(sql`
        CREATE TABLE IF NOT EXISTS stack_clip (
          user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
          stack_id text NOT NULL REFERENCES stack(id) ON DELETE CASCADE,
          PRIMARY KEY (user_id, stack_id)
        )
      `).then(() => undefined);
    }
    await globalStore.__knowledgeStackClip;
    if (!globalStore.__knowledgeCurriculumRemoval) {
      globalStore.__knowledgeCurriculumRemoval = removeCurricula(db);
    }
    await globalStore.__knowledgeCurriculumRemoval;
    return db;
  });
}

async function ensureCardPosition(db: AppDb) {
  await db.execute(
    sql`ALTER TABLE card ADD COLUMN IF NOT EXISTS position integer NOT NULL DEFAULT 0`,
  );
  await db.execute(sql`
    UPDATE card
    SET position = ordered.n
    FROM (
      SELECT id, row_number() OVER (PARTITION BY stack_id ORDER BY created_at, id) AS n
      FROM card
    ) AS ordered
    WHERE card.id = ordered.id
      AND NOT EXISTS (
        SELECT 1 FROM card AS other
        WHERE other.stack_id = card.stack_id AND other.position <> 0
      )
  `);
}

async function removeCurricula(db: AppDb) {
  await db.execute(sql`DELETE FROM card_curriculum`);
  await db.execute(sql`DELETE FROM card_set_curriculum`);
  await db.execute(sql`DELETE FROM stack_curriculum`);
  await db.execute(sql`DELETE FROM card_outcome`);
  await db.execute(sql`DELETE FROM card_set_outcome`);
  await db.execute(sql`DELETE FROM stack_outcome`);
  await db.execute(sql`DELETE FROM outcome`);
  await db.execute(sql`DELETE FROM curriculum`);
  await db.execute(sql`DELETE FROM profile_stage WHERE stage_key = 'curriculum'`);
  await db.execute(sql`DELETE FROM stage WHERE key = 'curriculum'`);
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
