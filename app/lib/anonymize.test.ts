import { describe, expect, it } from "vitest";
import { publicDisplayName } from "./anonymize";

describe("publicDisplayName", () => {
  it("keeps an adult name and anonymizes a minor in public", () => {
    expect(
      publicDisplayName({
        displayName: "Eric Campbell",
        isMinor: false,
        audience: "public",
      }),
    ).toBe("Eric Campbell");
    expect(
      publicDisplayName({
        displayName: "Eric Campbell",
        isMinor: true,
        audience: "public",
      }),
    ).toBe("E. C.");
  });

  it("shows a class display name to class members", () => {
    expect(
      publicDisplayName({
        displayName: "Eric Campbell",
        isMinor: true,
        audience: "class",
      }),
    ).toBe("Eric Campbell");
  });

  it("uses a star when a minor has only one name part", () => {
    expect(
      publicDisplayName({
        displayName: "Eric",
        isMinor: true,
        audience: "public",
      }),
    ).toBe("E. *.");
  });
});
