import { describe, expect, it } from "vitest";
import {
  DEFAULT_NEW_CARD_GRANT,
  DEFAULT_OLDER_CARD_CAP,
  edmontonDayKey,
  grantForLogin,
  remainingCaps,
} from "./study-day";

describe("edmontonDayKey", () => {
  it("uses America/Edmonton rather than UTC for the calendar day", () => {
    expect(edmontonDayKey(new Date("2026-12-21T06:30:00Z"))).toBe("2026-12-20");
    expect(edmontonDayKey(new Date("2026-12-21T08:30:00Z"))).toBe("2026-12-21");
  });
});

describe("grantForLogin", () => {
  it("grants 20 new cards on the first login of a day", () => {
    expect(
      grantForLogin({
        today: "2026-12-21",
        lastGrantDay: null,
      }),
    ).toEqual({ granted: DEFAULT_NEW_CARD_GRANT, alreadyGranted: false });
  });

  it("does not grant another 20 on a second login the same day", () => {
    expect(
      grantForLogin({
        today: "2026-12-21",
        lastGrantDay: "2026-12-21",
      }),
    ).toEqual({ granted: 0, alreadyGranted: true });
  });

  it("does not carry unused new cards into the next login day", () => {
    const next = grantForLogin({
      today: "2026-12-22",
      lastGrantDay: "2026-12-21",
    });
    expect(next.granted).toBe(DEFAULT_NEW_CARD_GRANT);
  });
});

describe("remainingCaps", () => {
  it("defaults to 20 new cards and 400 older cards", () => {
    expect(
      remainingCaps({
        newCap: DEFAULT_NEW_CARD_GRANT,
        olderCap: DEFAULT_OLDER_CARD_CAP,
        newStudied: 3,
        olderStudied: 10,
      }),
    ).toEqual({ newRemaining: 17, olderRemaining: 390 });
  });

  it("lets a zero cap block that kind of card", () => {
    expect(
      remainingCaps({
        newCap: 0,
        olderCap: 0,
        newStudied: 0,
        olderStudied: 0,
      }),
    ).toEqual({ newRemaining: 0, olderRemaining: 0 });
  });
});
