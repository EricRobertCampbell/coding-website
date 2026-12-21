export const DAILY_FORGETTING = 0.1;
const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;
const MIN_PROBABILITY = 1e-9;

export type ReviewResult = {
  result: boolean;
  date: Date;
};

export type Sampler = (
  successes: number,
  failures: number,
  rng?: () => number,
) => number;

export function weightedCounts(results: ReviewResult[], now: Date) {
  let successes = 0;
  let failures = 0;
  for (const review of results) {
    const then = review.date instanceof Date ? review.date.getTime() : Date.parse(String(review.date));
    const differenceInDays = Number.isFinite(then)
      ? Math.floor((now.getTime() - then) / MILLISECONDS_PER_DAY)
      : 0;
    const weightedAmount = (1 - DAILY_FORGETTING) ** Math.max(0, differenceInDays);
    if (review.result) {
      successes += weightedAmount;
    } else {
      failures += weightedAmount;
    }
  }
  return { successes, failures };
}

export function betaMean(successes: number, failures: number) {
  return (successes + 1) / (successes + failures + 2);
}

export function currentYesStreak(results: ReviewResult[]) {
  let streak = 0;
  for (let index = results.length - 1; index >= 0; index -= 1) {
    if (!results[index]?.result) {
      break;
    }
    streak += 1;
  }
  return streak;
}

export function sampleBeta(
  alpha: number,
  beta: number,
  rng: () => number = Math.random,
) {
  const x = sampleGamma(safeShape(alpha), rng);
  const y = sampleGamma(safeShape(beta), rng);
  const total = x + y;
  if (total <= 0) {
    return 0.5;
  }
  return x / total;
}

export function urgencyForCard({
  results,
  now,
  sample = defaultSample,
  unseenDays = 0,
}: {
  results: ReviewResult[];
  now: Date;
  sample?: Sampler;
  unseenDays?: number;
}) {
  const { successes, failures } = weightedCounts(results, now);
  const probability = Math.max(
    MIN_PROBABILITY,
    sample(successes + 1, failures + 1),
  );
  const streak = currentYesStreak(results);
  return (1 / probability) * 0.5 ** streak + Math.max(0, unseenDays);
}

export function pickNextCard<T extends { id: string; results: ReviewResult[]; unseenDays?: number }>(
  cards: T[],
  {
    now,
    sample = defaultSample,
  }: {
    now: Date;
    sample?: Sampler;
  },
) {
  let best: T | undefined;
  let bestUrgency = Number.NEGATIVE_INFINITY;
  for (const card of cards) {
    const urgency = urgencyForCard({
      results: card.results,
      now,
      sample,
      unseenDays: card.unseenDays ?? 0,
    });
    if (urgency > bestUrgency) {
      best = card;
      bestUrgency = urgency;
    }
  }
  return best;
}

function defaultSample(alpha: number, beta: number) {
  return sampleBeta(alpha, beta);
}

function safeShape(shape: number) {
  return Number.isFinite(shape) && shape > 0 ? shape : 1;
}

function sampleGamma(shape: number, rng: () => number): number {
  if (shape < 1) {
    return sampleGamma(shape + 1, rng) * rng() ** (1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (let attempt = 0; attempt < 10_000; attempt += 1) {
    let x = 0;
    let v = 0;
    let inner = 0;
    do {
      x = sampleNormal(rng);
      v = 1 + c * x;
      inner += 1;
    } while (v <= 0 && inner < 100);
    if (v <= 0) {
      continue;
    }
    v = v ** 3;
    const u = Math.max(rng(), Number.MIN_VALUE);
    if (u < 1 - 0.0331 * x ** 4) {
      return d * v;
    }
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
      return d * v;
    }
  }
  return shape;
}

function sampleNormal(rng: () => number) {
  const u = Math.max(rng(), Number.MIN_VALUE);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
