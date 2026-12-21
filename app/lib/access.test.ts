import { describe, expect, it } from "vitest";
import {
  canEditStack,
  canManageClass,
  canOpenAdmin,
  canStudyStack,
  canToggleStagesOnly,
} from "./access";

describe("canStudyStack", () => {
  it("lets the owner study a private stack and refuses another public user", () => {
    expect(
      canStudyStack({
        visibility: "private",
        ownerId: "owner",
        userId: "owner",
        role: "public",
        assignedClassIds: [],
        userClassIds: [],
      }),
    ).toBe(true);
    expect(
      canStudyStack({
        visibility: "private",
        ownerId: "owner",
        userId: "other",
        role: "public",
        assignedClassIds: [],
        userClassIds: [],
      }),
    ).toBe(false);
  });

  it("lets any signed-in user study a public stack", () => {
    expect(
      canStudyStack({
        visibility: "public",
        ownerId: "owner",
        userId: "other",
        role: "public",
        assignedClassIds: [],
        userClassIds: [],
      }),
    ).toBe(true);
  });
});

describe("canManageClass", () => {
  it("lets a teacher manage only their own class", () => {
    expect(
      canManageClass({
        role: "teacher",
        userId: "t1",
        teacherId: "t1",
      }),
    ).toBe(true);
    expect(
      canManageClass({
        role: "teacher",
        userId: "t1",
        teacherId: "t2",
      }),
    ).toBe(false);
  });
});

describe("canEditStack", () => {
  it("lets the owner and an admin add cards, and refuses another public user", () => {
    expect(
      canEditStack({ ownerId: "owner", userId: "owner", role: "public" }),
    ).toBe(true);
    expect(
      canEditStack({ ownerId: "owner", userId: "admin", role: "admin" }),
    ).toBe(true);
    expect(
      canEditStack({ ownerId: "owner", userId: "other", role: "public" }),
    ).toBe(false);
  });
});

describe("roles", () => {
  it("lets only an admin open admin controls", () => {
    expect(canOpenAdmin("admin")).toBe(true);
    expect(canOpenAdmin("teacher")).toBe(false);
    expect(canOpenAdmin("public")).toBe(false);
  });

  it("lets a public user toggle stages and nothing else in that control set", () => {
    expect(canToggleStagesOnly("public")).toBe(true);
    expect(canToggleStagesOnly("admin")).toBe(false);
  });
});
