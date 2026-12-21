import { describe, expect, it } from "vitest";
import { coverageForPayment } from "./payments";

describe("coverageForPayment", () => {
  it("covers one person or every member of a group", () => {
    expect(
      coverageForPayment({
        kind: "person",
        userId: "u1",
      }),
    ).toEqual(["u1"]);
    expect(
      coverageForPayment({
        kind: "group",
        memberIds: ["u1", "u2", "u2"],
      }),
    ).toEqual(["u1", "u2"]);
  });
});
