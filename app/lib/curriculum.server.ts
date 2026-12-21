import { eq } from "drizzle-orm";
import { getDb } from "~/db/client";
import { curriculum, outcome } from "~/db/schema";

export async function readCurriculumFromDb() {
  const db = await getDb();
  const curricula = await db.select().from(curriculum);
  const outcomes = await db
    .select({
      id: outcome.id,
      curriculumId: outcome.curriculumId,
      code: outcome.code,
      title: outcome.title,
      curriculumName: curriculum.name,
    })
    .from(outcome)
    .innerJoin(curriculum, eq(outcome.curriculumId, curriculum.id));

  return {
    curricula: curricula.sort((left, right) => left.name.localeCompare(right.name)),
    outcomes: outcomes.sort((left, right) => left.id.localeCompare(right.id)),
  };
}
