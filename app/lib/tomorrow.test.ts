import { describe, expect, it } from "vitest";
import type { ReviewResult } from "./scheduler";
import {
  appearancePercent,
  forecastTomorrow,
  mostLikelyTomorrowFirst,
  newCardsGrantedOn,
  seededRng,
  tomorrowInstant,
  type ForecastCard,
} from "./tomorrow";

const day = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-21T18:00:00Z");

function review(result: boolean, daysAgo: number, at = now): ReviewResult {
  return { result, date: new Date(at.getTime() - daysAgo * day) };
}

function olderCard(
  id: string,
  results: ReviewResult[],
  extras: Partial<ForecastCard> = {},
): ForecastCard {
  return {
    id,
    stackId: "stack-1",
    stackTitle: "Times tables",
    frontText: id,
    results,
    grantedDay: null,
    ...extras,
  };
}

describe("tomorrowInstant", () => {
  it("is one day after the current instant", () => {
    expect(tomorrowInstant(now).toISOString()).toBe("2026-12-22T18:00:00.000Z");
  });
});

describe("newCardsGrantedOn", () => {
  it("grants the first unseen cards up to the daily grant", () => {
    expect(
      newCardsGrantedOn({
        unseenCardIdsInGrantOrder: ["a", "b", "c", "d"],
        grantCount: 2,
      }),
    ).toEqual(["a", "b"]);
  });
});

describe("forecastTomorrow", () => {
  it("gives a weak older card a higher chance of appearing than a long Yes streak", () => {
    const rows = forecastTomorrow({
      cards: [
        olderCard("strong", [
          review(true, 2),
          review(true, 1),
          review(true, 0),
        ]),
        olderCard("weak", [review(false, 0)]),
      ],
      now,
      newCap: 20,
      olderCap: 1,
      grantedTomorrowIds: new Set(),
      trials: 80,
      rng: seededRng("weak-versus-strong"),
    });
    const weak = rows.find((row) => row.id === "weak");
    const strong = rows.find((row) => row.id === "strong");
    expect(weak?.seenProbability).toBeGreaterThan(strong?.seenProbability ?? 1);
  });

  it("gives an ungranted new card no chance of appearing tomorrow", () => {
    const rows = forecastTomorrow({
      cards: [
        olderCard("fresh", [], { grantedDay: null }),
        olderCard("known", [review(true, 0)]),
      ],
      now,
      newCap: 20,
      olderCap: 400,
      grantedTomorrowIds: new Set(),
      trials: 20,
      rng: seededRng("ungranted"),
    });
    expect(rows.find((row) => row.id === "fresh")?.seenProbability).toBe(0);
    expect(rows.find((row) => row.id === "known")?.seenProbability).toBe(1);
  });

  it("keeps older cards out when the older-card cap is zero", () => {
    const rows = forecastTomorrow({
      cards: [olderCard("known", [review(false, 0)])],
      now,
      newCap: 20,
      olderCap: 0,
      grantedTomorrowIds: new Set(),
      trials: 10,
      rng: seededRng("zero-older"),
    });
    expect(rows[0]?.seenProbability).toBe(0);
  });

  it("shows every eligible older card when the daily cap can cover them", () => {
    const rows = forecastTomorrow({
      cards: [
        olderCard("one", [review(true, 0)]),
        olderCard("two", [review(false, 0)]),
      ],
      now,
      newCap: 20,
      olderCap: 400,
      grantedTomorrowIds: new Set(),
      trials: 12,
      rng: seededRng("cover-all"),
    });
    expect(rows.every((row) => row.seenProbability === 1)).toBe(true);
  });

  it("lets a granted new card appear tomorrow", () => {
    const rows = forecastTomorrow({
      cards: [olderCard("fresh", [])],
      now,
      newCap: 20,
      olderCap: 400,
      grantedTomorrowIds: new Set(["fresh"]),
      trials: 8,
      rng: seededRng("granted-new"),
    });
    expect(rows[0]?.seenProbability).toBe(1);
    expect(rows[0]?.latent).toBe(0.5);
  });

  it("returns the same chances when the same seed is used again", () => {
    const cards = [
      olderCard("weak", [review(false, 0)]),
      olderCard("strong", [review(true, 0), review(true, 0)]),
    ];
    const first = forecastTomorrow({
      cards,
      now,
      newCap: 20,
      olderCap: 1,
      grantedTomorrowIds: new Set(),
      trials: 40,
      rng: seededRng("stable"),
    });
    const second = forecastTomorrow({
      cards,
      now,
      newCap: 20,
      olderCap: 1,
      grantedTomorrowIds: new Set(),
      trials: 40,
      rng: seededRng("stable"),
    });
    expect(first.map((row) => row.seenProbability)).toEqual(
      second.map((row) => row.seenProbability),
    );
  });
});

describe("mostLikelyTomorrowFirst", () => {
  it("places the card most likely to appear first", () => {
    expect(
      mostLikelyTomorrowFirst([
        { frontText: "Known", seenProbability: 0.2 },
        { frontText: "Soon", seenProbability: 0.9 },
        { frontText: "Maybe", seenProbability: 0.5 },
      ]).map((item) => item.frontText),
    ).toEqual(["Soon", "Maybe", "Known"]);
  });
});

describe("appearancePercent", () => {
  it("rounds a chance to a whole percent and keeps a small chance visible", () => {
    expect(appearancePercent(0.666)).toBe("67%");
    expect(appearancePercent(0)).toBe("0%");
    expect(appearancePercent(0.004)).toBe("<1%");
  });
});
