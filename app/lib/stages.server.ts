import { and, eq } from "drizzle-orm";
import { getDb } from "~/db/client";
import { profileStage, stage } from "~/db/schema";

export async function stageEnabledFor(userId: string, key: string) {
  const db = await getDb();
  const [site] = await db.select().from(stage).where(eq(stage.key, key)).limit(1);
  if (!site?.enabled) {
    return false;
  }
  const [toggle] = await db
    .select()
    .from(profileStage)
    .where(and(eq(profileStage.userId, userId), eq(profileStage.stageKey, key)))
    .limit(1);
  return toggle?.enabled ?? true;
}
