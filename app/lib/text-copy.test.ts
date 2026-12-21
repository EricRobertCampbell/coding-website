import { describe, expect, it } from "vitest";
import {
  applyCardCopy,
  applyTextCopy,
  parseCopyPlace,
  parseCopySide,
} from "./text-copy";

describe("applyTextCopy", () => {
  it("leaves the text unchanged when the copy is empty", () => {
    expect(applyTextCopy("2 + 2", "", "front")).toBe("2 + 2");
  });

  it("adds the copy in front of the text", () => {
    expect(applyTextCopy("2 + 2", "What is ", "front")).toBe("What is 2 + 2");
  });

  it("adds the copy at the back of the text", () => {
    expect(applyTextCopy("variable", "?", "back")).toBe("variable?");
  });
});

describe("applyCardCopy", () => {
  it("adds the copy only to the chosen card side", () => {
    expect(
      applyCardCopy({
        frontText: "2 + 2",
        backText: "4",
        copyText: "What is ",
        copyPlace: "front",
        copySide: "front",
      }),
    ).toEqual({ frontText: "What is 2 + 2", backText: "4" });
  });

  it("adds the copy to both sides when asked", () => {
    expect(
      applyCardCopy({
        frontText: "prompt",
        backText: "answer",
        copyText: "!",
        copyPlace: "back",
        copySide: "both",
      }),
    ).toEqual({ frontText: "prompt!", backText: "answer!" });
  });
});

describe("parseCopyPlace and parseCopySide", () => {
  it("falls back to the front when the submitted choice is unknown", () => {
    expect(parseCopyPlace("sideways")).toBe("front");
    expect(parseCopySide("neither")).toBe("front");
  });

  it("keeps a back or both choice", () => {
    expect(parseCopyPlace("back")).toBe("back");
    expect(parseCopySide("back")).toBe("back");
    expect(parseCopySide("both")).toBe("both");
  });
});
