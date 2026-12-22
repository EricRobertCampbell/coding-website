import { describe, expect, it } from "vitest";
import { placeImageInMarkdown } from "./card-markup";

describe("placeImageInMarkdown", () => {
  it("replaces the pending image token and leaves the surrounding raw text", () => {
    expect(
      placeImageInMarkdown(
        "Look here.\n\n![Shape](pending:front)\n\nWhat is it?",
        "front",
        "abc",
      ),
    ).toBe("Look here.\n\n![Shape](/media/abc)\n\nWhat is it?");
  });

  it("stores each image in the raw text and leaves the surrounding words", async () => {
    const { embedImagesInMarkdown } = await import("./card-markup");
    expect(
      embedImagesInMarkdown(
        "Before\n\n![One](pending:front:0)\n\nBetween\n\n![Two](pending:front:1)\n\nAfter",
        "front",
        ["data:image/png;base64,aaa", "data:image/png;base64,bbb"],
      ),
    ).toBe(
      "Before\n\n![One](data:image/png;base64,aaa)\n\nBetween\n\n![Two](data:image/png;base64,bbb)\n\nAfter",
    );
  });
});
