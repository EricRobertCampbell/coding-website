import { describe, expect, it } from "vitest";
import { stackEstimateDisplay } from "./stack-estimate";

describe("stackEstimateDisplay", () => {
  it("asks for more data when the learner has not reviewed the stack", () => {
    expect(stackEstimateDisplay(0, 0.5)).toEqual({ kind: "incomplete" });
  });

  it("returns a rounded percentage bar after the learner has reviewed cards", () => {
    expect(stackEstimateDisplay(3, 0.666)).toEqual({ kind: "bar", percent: 67 });
  });
});
