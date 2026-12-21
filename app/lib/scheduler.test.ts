import { describe, expect, it } from "vitest";
import {
  DAILY_FORGETTING,
  betaMean,
  currentYesStreak,
  pickNextCard,
  sampleBeta,
  urgencyForCard,
  weightedCounts,
  type ReviewResult,
} from "./scheduler";

const day = 24 * 60 * 60 * 1000;

function review(result: boolean, daysAgo: number, now: Date): ReviewResult {
  return { result, date: new Date(now.getTime() - daysAgo * day) };
}

describe("weightedCounts", () => {
  it("weights a fresh Yes as 1 and a 1-day-old Yes as 0.9", () => {
    const now = new Date("2026-12-21T18:00:00Z");
    const counts = weightedCounts(
      [review(true, 0, now), review(true, 1, now), review(false, 0, now)],
      now,
    );
    expect(counts.successes).toBeCloseTo(1 + (1 - DAILY_FORGETTING), 10);
    expect(counts.failures).toBeCloseTo(1, 10);
  });
});

describe("betaMean", () => {
  it("is 0.5 for a card with no history", () => {
    expect(betaMean(0, 0)).toBe(0.5);
  });
});

describe("currentYesStreak", () => {
  it("counts Yes grades since the last No and resets after a No", () => {
    const now = new Date("2026-12-21T18:00:00Z");
    expect(
      currentYesStreak([
        review(true, 3, now),
        review(false, 2, now),
        review(true, 1, now),
        review(true, 0, now),
      ]),
    ).toBe(2);
    expect(
      currentYesStreak([review(true, 1, now), review(false, 0, now)]),
    ).toBe(0);
  });
});

describe("urgencyForCard", () => {
  it("lowers urgency after each Yes so a longer streak is less likely", () => {
    const now = new Date("2026-12-21T18:00:00Z");
    const sample = () => 0.4;
    const short = urgencyForCard({
      results: [review(true, 0, now)],
      now,
      sample,
    });
    const long = urgencyForCard({
      results: [review(true, 1, now), review(true, 0, now)],
      now,
      sample,
    });
    expect(short).toBeCloseTo((1 / 0.4) * 0.5, 10);
    expect(long).toBeCloseTo((1 / 0.4) * 0.25, 10);
    expect(long).toBeLessThan(short);
  });

  it("adds one urgency point per unseen day without changing the sample", () => {
    const now = new Date("2026-12-21T18:00:00Z");
    const boosted = urgencyForCard({
      results: [],
      now,
      sample: () => 0.5,
      unseenDays: 3,
    });
    expect(boosted).toBeCloseTo(1 / 0.5 + 3, 10);
  });
});

describe("pickNextCard", () => {
  it("chooses the eligible card with the highest urgency", () => {
    const now = new Date("2026-12-21T18:00:00Z");
    const next = pickNextCard(
      [
        { id: "strong", results: [review(true, 0, now), review(true, 0, now)] },
        { id: "weak", results: [review(false, 0, now)] },
      ],
      {
        now,
        sample: (successes, failures) =>
          successes > failures ? 0.8 : 0.2,
      },
    );
    expect(next?.id).toBe("weak");
  });
});

describe("sampleBeta", () => {
  it("returns a probability between 0 and 1", () => {
    const value = sampleBeta(1, 1, () => 0.5);
    expect(value).toBeGreaterThan(0);
    expect(value).toBeLessThan(1);
  });
});
