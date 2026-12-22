import { describe, expect, it } from "vitest";
import {
  formatStudyProgress,
  reviewedOnDay,
  studyReadyCount,
  unseenReadyCount,
} from "./study-progress";

describe("reviewedOnDay", () => {
  it("treats a review on the Alberta calendar day as already studied", () => {
    expect(
      reviewedOnDay(
        [{ date: new Date("2026-12-21T18:00:00Z") }],
        "2026-12-21",
      ),
    ).toBe(true);
  });

  it("leaves a review from the previous Alberta day available", () => {
    expect(
      reviewedOnDay(
        [{ date: new Date("2026-12-21T06:30:00Z") }],
        "2026-12-21",
      ),
    ).toBe(false);
  });
});

describe("studyReadyCount", () => {
  it("counts 17 granted cards as ready before any review", () => {
    expect(
      studyReadyCount({
        done: 0,
        newRemaining: 20,
        olderRemaining: 400,
        stacks: [
          {
            newRemaining: 20,
            olderRemaining: 400,
            unreviewedNew: 17,
            unreviewedOlder: 0,
          },
        ],
      }),
    ).toBe(17);
  });

  it("keeps ready at 17 after three cards are done", () => {
    expect(
      studyReadyCount({
        done: 3,
        newRemaining: 17,
        olderRemaining: 400,
        stacks: [
          {
            newRemaining: 17,
            olderRemaining: 400,
            unreviewedNew: 14,
            unreviewedOlder: 0,
          },
        ],
      }),
    ).toBe(17);
  });

  it("limits ready cards to the remaining daily cap", () => {
    expect(
      studyReadyCount({
        done: 3,
        newRemaining: 2,
        olderRemaining: 400,
        stacks: [
          {
            newRemaining: 2,
            olderRemaining: 400,
            unreviewedNew: 14,
            unreviewedOlder: 0,
          },
        ],
      }),
    ).toBe(5);
  });
});

describe("unseenReadyCount", () => {
  it("counts only unseen cards, leaving reviewed older cards out", () => {
    expect(
      unseenReadyCount({
        unseenDone: 1,
        newRemaining: 19,
        stacks: [{ newRemaining: 19, unreviewedNew: 4 }],
      }),
    ).toBe(5);
  });
});

describe("formatStudyProgress", () => {
  it("shows done over ready", () => {
    expect(formatStudyProgress(3, 17)).toBe("3 / 17");
  });

  it("hides the count when the only card would read 1 / 1", () => {
    expect(formatStudyProgress(1, 1)).toBeNull();
    expect(formatStudyProgress(0, 1)).toBeNull();
  });
});
