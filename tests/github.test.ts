// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import { select } from "../src/v1/providers";
import { parse } from "../src/v1/params";
const base = "https://github.com/owner/project/blob/main/";
function plan(path: string) {
  return select(parse(new URLSearchParams({ url: base + path, theme: "dark" }).toString(), false));
}
const root = document.createElement("div");
async function show(path: string, response: Response) {
  const get = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal("fetch", get);
  const item = plan(path);
  expect.assert(item);
  await item.render(root, new AbortController().signal);
  return get;
}
afterEach(() => {
  vi.unstubAllGlobals();
  root.replaceChildren();
});
it("行範囲を選択して元の行番号とリンクを維持する", async () => {
  const get = await show(
    "dir/demo.ts?secret=x#L2-L3",
    new Response("one\r\nconst x = 42;\r\n// <img src=x>\r\nfour"),
  );
  expect(get).toHaveBeenCalledWith(
    "https://raw.githubusercontent.com/owner/project/main/dir/demo.ts",
    expect.objectContaining({ credentials: "omit", redirect: "error" }),
  );
  expect(root.querySelector("code")?.textContent).toBe("const x = 42;\n// <img src=x>");
  expect(root.querySelector(".hljs-keyword")?.textContent).toBe("const");
  expect(root.querySelector("img")).toBeNull();
  expect(root.querySelector("a")?.textContent).toBe("owner/project/dir/demo.ts");
  expect(root.querySelector("p")?.textContent).toBe("Lines 2 to 3 in main");
  expect(root.querySelector(".numbers")?.textContent).toBe("2\n3");
});
it("単一行と全文を区別する", async () => {
  await show("a.txt#L2", new Response("a\nb\nc"));
  expect(root.querySelector("code")?.textContent).toBe("b");
  root.replaceChildren();
  await show("README", new Response("a\nb\n"));
  expect(root.querySelector("code")?.textContent).toBe("a\nb");
});
it.each([
  "a.txt#L0",
  "a.txt#L9-L2",
  "a.txt#L99999999999999999999",
  "a.txt#other",
  "%ff",
  "a%2Fb",
  "dir/",
])("無効な指定 %s", (path) => expect(plan(path)).toBeUndefined());
it.each(["binary\0file", "", new Uint8Array([255]), "x".repeat(1048577)])(
  "テキスト以外や上限超過をリンクにする",
  async (value) => {
    await show("file", new Response(value));
    expect(root.querySelector("p")?.textContent).toBe("No line");
  },
);
it("範囲外、画像、長文に対応する", async () => {
  await show("a#L9", new Response("a"));
  expect(root.querySelector("code")).toBeNull();
  await show("a.svg", new Response("<svg/>"));
  expect(root.querySelector("code")).toBeNull();
  await show("a.js", new Response("a".repeat(40000)));
  expect(root.querySelector("code")?.textContent?.length).toBe(40000);
});
it.each([
  [404, "not_found"],
  [429, "rate_limited"],
  [500, "load_failed"],
] as const)("取得失敗 %s", async (status, code) => {
  await expect(show("file", new Response(null, { status }))).rejects.toMatchObject({ code });
});
it("本文なしと未知の拡張子を扱う", async () => {
  await show("a", new Response(null));
  expect(root.querySelector("p")?.textContent).toBe("No line");
  await show("a.zzz", new Response("example"));
  expect(root.querySelector("code")?.textContent).toBe("example");
});
it("読み込み中の中断を伝える", async () => {
  const error = new Error("stop");
  await expect(
    show(
      "a",
      new Response(
        new ReadableStream({
          start(controller) {
            controller.error(error);
          },
        }),
      ),
    ),
  ).rejects.toThrow("stop");
});
