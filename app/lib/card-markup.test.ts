import { describe, expect, it } from "vitest";
import { cardMarkup } from "./card-markup";

describe("cardMarkup", () => {
  it("renders markdown emphasis, lists, and images", () => {
    expect(cardMarkup("**Front**\n\n- one\n- two")).toBe(
      "<p><strong>Front</strong></p><ul><li>one</li><li>two</li></ul>",
    );
    expect(cardMarkup("![Map](https://example.com/map.png)")).toBe(
      '<p><img src="https://example.com/map.png" alt="Map"></p>',
    );
  });

  it("keeps safe HTML and drops scripts and unsafe urls", () => {
    expect(cardMarkup('<p>Hello <strong>there</strong></p><script>alert(1)</script>')).toBe(
      "<p>Hello <strong>there</strong></p>",
    );
    expect(cardMarkup('<img src="javascript:alert(1)" alt="no">')).toBe(
      '<img alt="no">',
    );
    expect(cardMarkup('<img src="/media/abc" alt="card">')).toBe(
      '<img src="/media/abc" alt="card">',
    );
    expect(cardMarkup("![Dot](data:image/png;base64,aaa)")).toBe(
      '<p><img src="data:image/png;base64,aaa" alt="Dot"></p>',
    );
  });

  it("keeps plain text readable", () => {
    expect(cardMarkup("What is 2 + 2?\nFour")).toBe(
      "<p>What is 2 + 2?<br>Four</p>",
    );
  });

  it("keeps an image inside the surrounding raw markdown", () => {
    expect(
      cardMarkup("Look here.\n\n![Shape](/media/abc)\n\nWhat is it?"),
    ).toBe(
      '<p>Look here.</p><p><img src="/media/abc" alt="Shape"></p><p>What is it?</p>',
    );
    expect(cardMarkup("Before <strong>![Shape](/media/abc)</strong> after")).toContain(
      '<img src="/media/abc" alt="Shape">',
    );
  });
});

