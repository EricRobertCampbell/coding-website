import {
  betaMean,
  pickNextCard,
  sampleBeta,
  weightedCounts,
  type ReviewResult,
} from "./scheduler";

const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;
export const DEFAULT_FORECAST_TRIALS = 160;

export type ForecastCard = {
  id: string;
  stackId: string;
  stackTitle: string;
  frontText: string;
  results: ReviewResult[];
  grantedDay: string | null;
};

export type ForecastRow = ForecastCard & {
  latent: number;
  seenProbability: number;
  expectedViews: number;
};

export function tomorrowInstant(now: Date) {
  return new Date(now.getTime() + MILLISECONDS_PER_DAY);
}

export function newCardsGrantedOn({
  unseenCardIdsInGrantOrder,
  grantCount,
}: {
  unseenCardIdsInGrantOrder: string[];
  grantCount: number;
}) {
  return unseenCardIdsInGrantOrder.slice(0, Math.max(0, grantCount));
}

export function seededRng(seedText: string) {
  let seed = hashSeed(seedText);
  return () => {
    seed += 0x6d2b79f5;
    let next = seed;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

export function forecastTomorrow({
  cards,
  now,
  newCap,
  olderCap,
  grantedTomorrowIds,
  tomorrowDay,
  trials = DEFAULT_FORECAST_TRIALS,
  rng = Math.random,
}: {
  cards: ForecastCard[];
  now: Date;
  newCap: number;
  olderCap: number;
  grantedTomorrowIds: Set<string>;
  tomorrowDay?: string;
  trials?: number;
  rng?: () => number;
}): ForecastRow[] {
  const tomorrow = tomorrowInstant(now);
  const seenCounts = new Map(cards.map((card) => [card.id, 0]));
  const viewCounts = new Map(cards.map((card) => [card.id, 0]));
  const sample = (successes: number, failures: number) =>
    sampleBeta(successes, failures, rng);

  for (let trial = 0; trial < trials; trial += 1) {
    const state = cards.map((card) => ({
      ...card,
      results: card.results.map((result) => ({ ...result })),
    }));
    let newRemaining = Math.max(0, newCap);
    let olderRemaining = Math.max(0, olderCap);
    const seen = new Set<string>();

    while (true) {
      const eligible = [];
      for (const card of state) {
        const isNew = card.results.length === 0;
        if (isNew && !grantedTomorrowIds.has(card.id)) {
          continue;
        }
        if (isNew && newRemaining <= 0) {
          continue;
        }
        if (!isNew && olderRemaining <= 0) {
          continue;
        }
        eligible.push({
          id: card.id,
          results: card.results,
          unseenDays: isNew
            ? unseenDaysFor(card.grantedDay, tomorrowDay, grantedTomorrowIds.has(card.id))
            : 0,
          card,
        });
      }
      if (eligible.length === 0) {
        break;
      }
      const next = pickNextCard(eligible, { now: tomorrow, sample });
      if (!next) {
        break;
      }
      seen.add(next.id);
      viewCounts.set(next.id, (viewCounts.get(next.id) ?? 0) + 1);
      const wasNew = next.card.results.length === 0;
      const counts = weightedCounts(next.card.results, tomorrow);
      const correctChance = betaMean(counts.successes, counts.failures);
      next.card.results.push({
        result: rng() < correctChance,
        date: tomorrow,
      });
      if (wasNew) {
        newRemaining -= 1;
      } else {
        olderRemaining -= 1;
      }
    }

    for (const id of seen) {
      seenCounts.set(id, (seenCounts.get(id) ?? 0) + 1);
    }
  }

  return cards.map((card) => {
    const counts = weightedCounts(card.results, tomorrow);
    const trialCount = Math.max(1, trials);
    return {
      ...card,
      latent: betaMean(counts.successes, counts.failures),
      seenProbability: (seenCounts.get(card.id) ?? 0) / trialCount,
      expectedViews: (viewCounts.get(card.id) ?? 0) / trialCount,
    };
  });
}

export function mostLikelyTomorrowFirst<
  T extends { seenProbability: number; frontText: string },
>(items: T[]) {
  return [...items].sort(
    (left, right) =>
      right.seenProbability - left.seenProbability ||
      left.frontText.localeCompare(right.frontText),
  );
}

export function appearancePercent(probability: number) {
  if (probability > 0 && probability < 0.005) {
    return "<1%";
  }
  return `${Math.round(probability * 100)}%`;
}

function unseenDaysFor(
  grantedDay: string | null,
  tomorrowDay: string | undefined,
  grantedTomorrow: boolean,
) {
  if (!grantedTomorrow) {
    return 0;
  }
  if (!grantedDay || !tomorrowDay) {
    return 0;
  }
  const from = Date.parse(`${grantedDay}T00:00:00Z`);
  const to = Date.parse(`${tomorrowDay}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    return 0;
  }
  return Math.max(0, Math.round((to - from) / MILLISECONDS_PER_DAY));
}

function hashSeed(text: string) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
