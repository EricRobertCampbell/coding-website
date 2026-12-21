import { describe, expect, it } from "vitest";
import {
  leastLikelyFirst,
  stackEstimateDisplay,
  stackStudyPath,
} from "./stack-estimate";

describe("leastLikelyFirst", () => {
  it("places the lowest estimate first", () => {
    expect(
      leastLikelyFirst([
        { title: "Known", latent: 0.8 },
        { title: "Weak", latent: 0.4 },
        { title: "Middle", latent: 0.5 },
      ]).map((item) => item.title),
    ).toEqual(["Weak", "Middle", "Known"]);
  });
});

describe("stackEstimateDisplay", () => {
  it("asks for more data when the learner has not reviewed the stack", () => {
    expect(stackEstimateDisplay(0, 0.5)).toEqual({ kind: "incomplete" });
  });

  it("returns a rounded percentage bar after the learner has reviewed cards", () => {
    expect(stackEstimateDisplay(3, 0.666)).toEqual({ kind: "bar", percent: 67 });
  });
});

describe("stackStudyPath", () => {
  it("opens the stack editor when the stack has no cards yet", () => {
    expect(stackStudyPath("alberta-classification", 0)).toBe(
      "/stacks/alberta-classification",
    );
  });

  it("starts a study session when the stack has cards", () => {
    expect(stackStudyPath("alberta-classification", 4)).toBe(
      "/study/alberta-classification",
    );
  });
});
