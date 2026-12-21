import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "~/db/client";
import {
  card,
  cardGrant,
  classMember,
  classStack,
  intention,
  profile,
  review,
  stack,
  studyDay,
  studyDayStack,
} from "~/db/schema";
import { canStudyStack, type Role } from "./access";
import { createId } from "./ids";
import {
  betaMean,
  pickNextCard,
  weightedCounts,
  type ReviewResult,
} from "./scheduler";
import { reviewedOnDay, studyReadyCount } from "./study-progress";
import {
  DEFAULT_NEW_CARD_GRANT,
  daysBetween,
  edmontonDayKey,
  grantForLogin,
  remainingCaps,
} from "./study-day";
import {
  forecastTomorrow,
  mostLikelyTomorrowFirst,
  newCardsGrantedOn,
  seededRng,
  type ForecastCard,
} from "./tomorrow";

export async function applyDailyGrant(userId: string, now = new Date()) {
  const db = await getDb();
  const today = edmontonDayKey(now);
  const [current] = await db
    .select()
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  if (!current) {
    throw new Error("Your profile could not be found. Please sign out and sign in again.");
  }
  const grant = grantForLogin({
    today,
    lastGrantDay: current.lastGrantDay,
  });
  const granted = grant.alreadyGranted ? current.newGranted : grant.granted;
  if (!grant.alreadyGranted) {
    await db
      .update(profile)
      .set({ lastGrantDay: today, newGranted: grant.granted })
      .where(eq(profile.userId, userId));
    await ensureStudyDay(userId, today);
  }
  await grantNewCards(userId, today, granted);
  return { today, granted };
}

export async function cardsByLikelihood(
  userId: string,
  stackId: string,
  now = new Date(),
) {
  const db = await getDb();
  const cards = await db.select().from(card).where(eq(card.stackId, stackId));
  const estimated = [];
  for (const current of cards) {
    const results = await reviewsFor(userId, current.id);
    const counts = weightedCounts(results, now);
    estimated.push({
      ...current,
      title: current.frontText,
      latent: betaMean(counts.successes, counts.failures),
    });
  }
  return estimated;
}

export async function latentStats(userId: string, now = new Date()) {
  const db = await getDb();
  const stacks = await studyableStacks(userId);
  const stats = [];
  for (const item of stacks) {
    const cards = await db.select().from(card).where(eq(card.stackId, item.id));
    const scores = [];
    let reviewCount = 0;
    for (const current of cards) {
      const results = await reviewsFor(userId, current.id);
      reviewCount += results.length;
      const counts = weightedCounts(results, now);
      scores.push(betaMean(counts.successes, counts.failures));
    }
    stats.push({
      stackId: item.id,
      title: item.title,
      latent:
        scores.length === 0
          ? 0.5
          : scores.reduce((sum, value) => sum + value, 0) / scores.length,
      cardCount: cards.length,
      reviewCount,
    });
  }
  return stats;
}

export async function nextStudyCard(userId: string, role: Role, now = new Date()) {
  const db = await getDb();
  const { today } = await applyDailyGrant(userId, now);
  const [currentProfile] = await db
    .select()
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  const intended = await intendedStackIds(userId);
  if (intended.length === 0) {
    return { kind: "no-intention" as const };
  }

  const day = await ensureStudyDay(userId, today);
  const remaining = remainingCaps({
    newCap: Math.min(currentProfile?.newCap ?? 20, currentProfile?.newGranted ?? 0),
    olderCap: currentProfile?.olderCap ?? 400,
    newStudied: day.newStudied,
    olderStudied: day.olderStudied,
  });

  const eligible = [];
  const stackProgress = [];
  let done = 0;
  for (const stackId of intended) {
    const stackRow = await getStack(stackId);
    if (!stackRow) continue;
    const allowed = await canUserStudyStack(userId, role, stackRow);
    if (!allowed) continue;
    const stackDay = await ensureStudyDayStack(userId, today, stackId);
    const stackRemaining = remainingCaps({
      newCap: stackDay.newCap ?? currentProfile?.newCap ?? 20,
      olderCap: stackDay.olderCap ?? currentProfile?.olderCap ?? 400,
      newStudied: stackDay.newStudied,
      olderStudied: stackDay.olderStudied,
    });
    const cards = await db.select().from(card).where(eq(card.stackId, stackId));
    let unreviewedNew = 0;
    let unreviewedOlder = 0;
    for (const current of cards) {
      const results = await reviewsFor(userId, current.id);
      const isNew = results.length === 0;
      const [grant] = await db
        .select()
        .from(cardGrant)
        .where(and(eq(cardGrant.userId, userId), eq(cardGrant.cardId, current.id)))
        .limit(1);
      if (isNew && grant?.grantedDay !== today) {
        continue;
      }
      if (reviewedOnDay(results, today)) {
        done += 1;
        continue;
      }
      if (isNew && (remaining.newRemaining <= 0 || stackRemaining.newRemaining <= 0)) {
        continue;
      }
      if (!isNew && (remaining.olderRemaining <= 0 || stackRemaining.olderRemaining <= 0)) {
        continue;
      }
      if (isNew) {
        unreviewedNew += 1;
      } else {
        unreviewedOlder += 1;
      }
      eligible.push({
        id: current.id,
        stackId,
        frontText: current.frontText,
        backText: current.backText,
        results,
        isNew,
        unseenDays:
          isNew && grant ? daysBetween(grant.grantedDay, today) : 0,
      });
    }
    stackProgress.push({
      newRemaining: stackRemaining.newRemaining,
      olderRemaining: stackRemaining.olderRemaining,
      unreviewedNew,
      unreviewedOlder,
    });
  }

  const ready = studyReadyCount({
    done,
    newRemaining: remaining.newRemaining,
    olderRemaining: remaining.olderRemaining,
    stacks: stackProgress,
  });

  if (eligible.length === 0) {
    return { kind: "done" as const, today, done, ready };
  }
  const next = pickNextCard(eligible, { now });
  return { kind: "card" as const, card: next, today, done, ready };
}

export async function recordReview({
  userId,
  cardId,
  result,
  now = new Date(),
}: {
  userId: string;
  cardId: string;
  result: boolean;
  now?: Date;
}) {
  const db = await getDb();
  const today = edmontonDayKey(now);
  const dbForCard = await getDb();
  const [ownedCard] = await dbForCard
    .select()
    .from(card)
    .where(eq(card.id, cardId))
    .limit(1);
  if (!ownedCard) {
    throw new Error(
      "That card is no longer available. Please return to study setup and choose another stack.",
    );
  }
  const previous = await reviewsFor(userId, cardId);
  const isNew = previous.length === 0;
  await db.insert(review).values({
    id: createId(),
    userId,
    cardId,
    result,
    createdAt: now,
  });
  const [currentCard] = await db.select().from(card).where(eq(card.id, cardId)).limit(1);
  if (!currentCard) {
    throw new Error("That card is no longer available. Please return to study setup and choose another stack.");
  }
  const day = await ensureStudyDay(userId, today);
  await db
    .update(studyDay)
    .set(
      isNew
        ? { newStudied: day.newStudied + 1 }
        : { olderStudied: day.olderStudied + 1 },
    )
    .where(and(eq(studyDay.userId, userId), eq(studyDay.day, today)));
  const stackDay = await ensureStudyDayStack(userId, today, currentCard.stackId);
  await db
    .update(studyDayStack)
    .set(
      isNew
        ? { newStudied: stackDay.newStudied + 1 }
        : { olderStudied: stackDay.olderStudied + 1 },
    )
    .where(
      and(
        eq(studyDayStack.userId, userId),
        eq(studyDayStack.day, today),
        eq(studyDayStack.stackId, currentCard.stackId),
      ),
    );
}

export async function userCanStudyStack(
  userId: string,
  role: Role,
  stackRow: { id: string; ownerId: string; visibility: string },
) {
  return canUserStudyStack(userId, role, stackRow);
}

export async function studyableStacks(userId: string) {
  const db = await getDb();
  const owned = await db.select().from(stack);
  const memberships = await db
    .select()
    .from(classMember)
    .where(eq(classMember.userId, userId));
  const classIds = memberships.map((row) => row.classId);
  const assigned =
    classIds.length === 0
      ? []
      : await db
          .select()
          .from(classStack)
          .where(inArray(classStack.classId, classIds));
  const assignedIds = new Set(assigned.map((row) => row.stackId));
  return owned.filter(
    (item) =>
      item.ownerId === userId ||
      item.visibility === "public" ||
      assignedIds.has(item.id),
  );
}

async function grantNewCards(userId: string, today: string, granted: number) {
  const db = await getDb();
  const existingGrants = await db
    .select()
    .from(cardGrant)
    .where(eq(cardGrant.userId, userId));
  const grantedToday = existingGrants.filter((row) => row.grantedDay === today).length;
  const remainingSlots = Math.max(0, granted - grantedToday);
  if (remainingSlots === 0) {
    return;
  }
  const stacks = await studyableStacks(userId);
  const unseen: string[] = [];
  for (const item of stacks) {
    const cards = await db.select().from(card).where(eq(card.stackId, item.id));
    for (const current of cards) {
      const results = await reviewsFor(userId, current.id);
      const existing = existingGrants.find((row) => row.cardId === current.id);
      if (results.length === 0 && existing?.grantedDay !== today) {
        unseen.push(current.id);
      }
    }
  }
  for (const cardId of unseen.slice(0, remainingSlots)) {
    const existing = existingGrants.find((row) => row.cardId === cardId);
    if (existing) {
      await db
        .update(cardGrant)
        .set({ grantedDay: today })
        .where(and(eq(cardGrant.userId, userId), eq(cardGrant.cardId, cardId)));
    } else {
      await db.insert(cardGrant).values({
        userId,
        cardId,
        grantedDay: today,
      });
    }
  }
}

async function reviewsFor(userId: string, cardId: string): Promise<ReviewResult[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(review)
    .where(and(eq(review.userId, userId), eq(review.cardId, cardId)));
  return rows
    .sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime())
    .map((row) => ({ result: row.result, date: row.createdAt }));
}

export async function setStudyIntention(userId: string, stackIds: string[]) {
  const db = await getDb();
  await db.delete(intention).where(eq(intention.userId, userId));
  for (const stackId of stackIds) {
    await db.insert(intention).values({ userId, stackId });
  }
}

export async function beginStudyOfStack({
  userId,
  role,
  stackId,
}: {
  userId: string;
  role: Role;
  stackId: string;
}) {
  const db = await getDb();
  const [current] = await db
    .select()
    .from(stack)
    .where(eq(stack.id, stackId))
    .limit(1);
  if (!current || !(await canUserStudyStack(userId, role, current))) {
    throw new Response(
      "That stack is private. Please ask the owner to share it, or open a public stack instead.",
      { status: 403 },
    );
  }
  const cards = await db.select().from(card).where(eq(card.stackId, current.id));
  if (cards.length === 0) {
    return { kind: "empty" as const, stackId: current.id };
  }
  await setStudyIntention(userId, [current.id]);
  return { kind: "ready" as const, stackId: current.id };
}

async function intendedStackIds(userId: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(intention)
    .where(eq(intention.userId, userId));
  return rows.map((row) => row.stackId);
}

async function ensureStudyDay(userId: string, day: string) {
  const db = await getDb();
  const [existing] = await db
    .select()
    .from(studyDay)
    .where(and(eq(studyDay.userId, userId), eq(studyDay.day, day)))
    .limit(1);
  if (existing) return existing;
  const created = { userId, day, newStudied: 0, olderStudied: 0 };
  await db.insert(studyDay).values(created);
  return created;
}

async function ensureStudyDayStack(userId: string, day: string, stackId: string) {
  const db = await getDb();
  const [existing] = await db
    .select()
    .from(studyDayStack)
    .where(
      and(
        eq(studyDayStack.userId, userId),
        eq(studyDayStack.day, day),
        eq(studyDayStack.stackId, stackId),
      ),
    )
    .limit(1);
  if (existing) return existing;
  const created = {
    userId,
    day,
    stackId,
    newCap: null,
    olderCap: null,
    newStudied: 0,
    olderStudied: 0,
  };
  await db.insert(studyDayStack).values(created);
  return created;
}

async function getStack(stackId: string) {
  const db = await getDb();
  const [row] = await db.select().from(stack).where(eq(stack.id, stackId)).limit(1);
  return row;
}

async function canUserStudyStack(
  userId: string,
  role: Role,
  stackRow: { id: string; ownerId: string; visibility: string },
) {
  const db = await getDb();
  const memberships = await db
    .select()
    .from(classMember)
    .where(eq(classMember.userId, userId));
  const assigned = await db
    .select()
    .from(classStack)
    .where(eq(classStack.stackId, stackRow.id));
  return canStudyStack({
    visibility: stackRow.visibility === "public" ? "public" : "private",
    ownerId: stackRow.ownerId,
    userId,
    role,
    assignedClassIds: assigned.map((row) => row.classId),
    userClassIds: memberships.map((row) => row.classId),
  });
}

export async function tomorrowCardForecast(
  userId: string,
  role: Role,
  now = new Date(),
) {
  const db = await getDb();
  await applyDailyGrant(userId, now);
  const [currentProfile] = await db
    .select()
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  const stacks = [];
  for (const item of await studyableStacks(userId)) {
    if (await canUserStudyStack(userId, role, item)) {
      stacks.push(item);
    }
  }
  const intended = await intendedStackIds(userId);
  const intendedSet = new Set(intended);
  const forecastStacks =
    intendedSet.size === 0
      ? stacks
      : stacks.filter((item) => intendedSet.has(item.id));
  const forecastStackIds = new Set(forecastStacks.map((item) => item.id));
  const today = edmontonDayKey(now);
  const tomorrowDay = nextDayKey(today);
  const reviews = await db
    .select()
    .from(review)
    .where(eq(review.userId, userId));
  const grants = await db
    .select()
    .from(cardGrant)
    .where(eq(cardGrant.userId, userId));
  const reviewsByCard = new Map<string, ReviewResult[]>();
  for (const row of reviews) {
    const list = reviewsByCard.get(row.cardId) ?? [];
    list.push({ result: row.result, date: row.createdAt });
    reviewsByCard.set(row.cardId, list);
  }
  for (const [cardId, results] of reviewsByCard) {
    results.sort((left, right) => left.date.getTime() - right.date.getTime());
    reviewsByCard.set(cardId, results);
  }
  const grantByCard = new Map(grants.map((row) => [row.cardId, row.grantedDay]));
  const unseenCardIdsInGrantOrder: string[] = [];
  const cards: ForecastCard[] = [];
  for (const item of stacks) {
    const stackCards = await db.select().from(card).where(eq(card.stackId, item.id));
    for (const current of stackCards) {
      const results = reviewsByCard.get(current.id) ?? [];
      if (results.length === 0) {
        unseenCardIdsInGrantOrder.push(current.id);
      }
      if (!forecastStackIds.has(item.id)) {
        continue;
      }
      cards.push({
        id: current.id,
        stackId: item.id,
        stackTitle: item.title,
        frontText: current.frontText,
        results,
        grantedDay: grantByCard.get(current.id) ?? null,
      });
    }
  }
  const grantedTomorrowIds = new Set(
    newCardsGrantedOn({
      unseenCardIdsInGrantOrder,
      grantCount: DEFAULT_NEW_CARD_GRANT,
    }),
  );
  const newCap = Math.min(
    currentProfile?.newCap ?? DEFAULT_NEW_CARD_GRANT,
    DEFAULT_NEW_CARD_GRANT,
  );
  return {
    today,
    tomorrowDay,
    usedIntention: intendedSet.size > 0,
    stackCount: forecastStacks.length,
    cards: mostLikelyTomorrowFirst(
      forecastTomorrow({
        cards,
        now,
        newCap,
        olderCap: currentProfile?.olderCap ?? 400,
        grantedTomorrowIds,
        tomorrowDay,
        rng: seededRng(`${userId}:${tomorrowDay}`),
      }),
    ),
  };
}

function nextDayKey(day: string) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}
