import { describe, expect, it } from "vitest";
import { rankLearners, rankingPercents } from "./comparison";

describe("rankingPercents", () => {
  it("shows the learner estimate beside the group estimate", () => {
    expect(rankingPercents(0.666, 0.52)).toBe("67% / 52%");
  });
});

describe("rankLearners", () => {
  it("ranks by mean latent success, highest first, and anonymizes minors in public", () => {
    const ranked = rankLearners(
      [
        {
          userId: "a",
          displayName: "Ada Lovelace",
          email: "ada@example.com",
          isMinor: false,
          latentScores: [0.9, 0.7],
        },
        {
          userId: "b",
          displayName: "Eric Campbell",
          email: "eric@example.com",
          isMinor: true,
          latentScores: [0.95],
        },
      ],
      "public",
    );

    expect(ranked.map((row) => row.userId)).toEqual(["b", "a"]);
    expect(ranked[0]).toMatchObject({
      rank: 1,
      name: "E. C.",
      score: 0.95,
    });
    expect(ranked[1]).toMatchObject({
      rank: 2,
      name: "ada@example.com",
      score: 0.8,
    });
  });

  it("lists class comparison by email", () => {
    const ranked = rankLearners(
      [
        {
          userId: "b",
          displayName: "Eric",
          email: "eric@example.com",
          isMinor: false,
          latentScores: [0.67],
        },
      ],
      "class",
    );
    expect(ranked[0]?.name).toBe("eric@example.com");
  });
});
