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
it("ブラウザの既定言語を使い、十進表記だけを受け付ける", () => {
  expect(parse("height=0xff&ratio=0x2", false)).toMatchObject({
    height: undefined,
    ratio: undefined,
  });
  expect(parse("", true, "ja").lang).toBe("ja");
});
it("小数の比率は正規の数値として扱う", () => {
  expect(parse("ratio=.5", false).ratio).toBe(0.5);
});
it.each([
  "",
  "privacy=enhanced",
  "privacy=",
  "privacy=false",
  "privacy=STANDARD",
  "privacy=unknown&privacy=standard",
])("明示的な standard 以外では保護する %s", (hash) => {
  expect(parse(hash, false).privacy).toBe("enhanced");
});
it("最大幅と配置の既定値、境界、重複を扱う", () => {
  expect(parse("", false)).toMatchObject({ maxWidth: undefined, align: "center" });
  expect(parse("maxWidth=1&maxWidth=2&align=right", false)).toMatchObject({
    maxWidth: 1,
    align: "right",
  });
  expect(parse("maxWidth=4000&align=left", false)).toMatchObject({ maxWidth: 4000, align: "left" });
  for (const v of ["0", "-1", "1.5", "4001", "1e3", "100%", ""])
    expect(parse("maxWidth=" + v + "&align=bad", false)).toMatchObject({
      maxWidth: undefined,
      align: "center",
    });
});
