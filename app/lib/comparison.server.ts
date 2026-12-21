import { eq, inArray } from "drizzle-orm";
import { getDb } from "~/db/client";
import { classMember, profile } from "~/db/schema";
import { stageEnabledFor } from "./stages.server";
import { latentStats } from "./study.server";

export async function comparisonStackEstimates(
  userId: string,
  mode: string,
) {
  if (mode !== "class" && mode !== "global") {
    return null;
  }
  if (!(await stageEnabledFor(userId, "comparison"))) {
    return null;
  }

  const db = await getDb();
  let userIds = [userId];
  if (mode === "global") {
    const profiles = await db.select().from(profile);
    userIds = profiles.map((row) => row.userId);
  } else {
    const memberships = await db
      .select()
      .from(classMember)
      .where(eq(classMember.userId, userId));
    const ids = new Set<string>([userId]);
    for (const membership of memberships) {
      const members = await db
        .select()
        .from(classMember)
        .where(eq(classMember.classId, membership.classId));
      for (const member of members) ids.add(member.userId);
    }
    userIds = [...ids];
  }

  if (userIds.length < 2) {
    return null;
  }

  const profiles =
    userIds.length === 0
      ? []
      : await db.select().from(profile).where(inArray(profile.userId, userIds));
  const statsByUser = [];
  for (const row of profiles) {
    statsByUser.push({
      userId: row.userId,
      stats: await latentStats(row.userId),
    });
  }
  return statsByUser;
}

export function groupEstimateForStack(
  statsByUser: Array<{
    stats: Array<{ stackId: string; latent: number }>;
  }>,
  stackId: string,
) {
  const scores = statsByUser
    .map((row) => row.stats.find((stat) => stat.stackId === stackId)?.latent)
    .filter((score): score is number => typeof score === "number");
  if (scores.length < 2) {
    return null;
  }
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
}
