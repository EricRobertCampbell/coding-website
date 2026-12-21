import { describe, expect, it } from "vitest";
import { rankLearners } from "./comparison";

describe("rankLearners", () => {
  it("ranks by mean latent success, highest first, and anonymizes minors in public", () => {
    const ranked = rankLearners(
      [
        {
          userId: "a",
          displayName: "Ada Lovelace",
          isMinor: false,
          latentScores: [0.9, 0.7],
        },
        {
          userId: "b",
          displayName: "Eric Campbell",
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
      name: "Ada Lovelace",
      score: 0.8,
    });
  });
});
