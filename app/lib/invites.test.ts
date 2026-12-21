import { describe, expect, it } from "vitest";
import { acceptInvite } from "./invites";

describe("acceptInvite", () => {
  it("creates membership for a new account and attaches an existing account", () => {
    const created = acceptInvite({
      inviteEmail: "learner@example.com",
      accountEmail: "learner@example.com",
      accountExists: false,
      alreadyMember: false,
    });
    expect(created).toEqual({
      createAccount: true,
      addMembership: true,
    });

    const existing = acceptInvite({
      inviteEmail: "learner@example.com",
      accountEmail: "learner@example.com",
      accountExists: true,
      alreadyMember: false,
    });
    expect(existing).toEqual({
      createAccount: false,
      addMembership: true,
    });
  });

  it("refuses an invite opened with a different email", () => {
    expect(() =>
      acceptInvite({
        inviteEmail: "learner@example.com",
        accountEmail: "other@example.com",
        accountExists: true,
        alreadyMember: false,
      }),
    ).toThrow(/email/i);
  });
});
