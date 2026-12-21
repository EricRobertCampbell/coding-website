import { describe, expect, it } from "vitest";
import { stackOutcomeIds } from "./outcomes";

describe("stackOutcomeIds", () => {
  it("lists the union of stack, card-set, and card outcomes", () => {
    expect(
      stackOutcomeIds({
        stackOutcomeIds: ["a"],
        cardSetOutcomeIds: ["b", "a"],
        cardOutcomeIds: ["c"],
      }),
    ).toEqual(["a", "b", "c"]);
  });
});
