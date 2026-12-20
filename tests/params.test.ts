import { expect, it } from "vitest";
import { parse, safeUrl } from "../src/v1/params";
it("安全なHTTPSだけを許可する", () => {
  for (const url of [
    "",
    "bad",
    "http://a",
    "data:x",
    "javascript:x",
    "https://me@a",
    "https://:pass@a",
    "https://a:81",
    'https://a/"',
    "https://a/<b>",
    "https://a/" + "x".repeat(8183),
  ])
    expect(safeUrl(url)).toBeNull();
  expect(safeUrl("https://a/" + "x".repeat(8182))?.hostname).toBe("a");
});
it("任意値の境界と既定値を扱う", () => {
  expect(parse("", false)).toMatchObject({ url: null, theme: "light", id: null, lang: undefined });
  expect(parse("id=.&theme=x&height=4001&ratio=5&lang=!", true)).toMatchObject({
    theme: "dark",
    height: undefined,
    ratio: undefined,
    id: null,
  });
  expect(parse("id=abc&id=d&theme=dark&lang=ja&height=1&ratio=0.25", false)).toMatchObject({
    theme: "dark",
    lang: "ja",
    id: "abc",
    height: 1,
    ratio: 0.25,
  });
  expect(parse("theme=light&height=4000&ratio=4", true)).toMatchObject({
    theme: "light",
    height: 4000,
    ratio: 4,
  });
  expect(parse("height=1.1&ratio=0", true).height).toBeUndefined();
  expect(parse("height=0&ratio=NaN", false).height).toBeUndefined();
  expect(parse("url=https%3A%2F%2Fa%2F%3Fa%3D1%26b%3D2", false).url?.search).toBe("?a=1&b=2");
});
