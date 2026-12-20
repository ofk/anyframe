// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { it, expect, vi } from "vitest";
async function openDemo(query = "") {
  vi.resetModules();
  history.replaceState(null, "", "/resize/" + query);
  document.documentElement.innerHTML = readFileSync("resize/index.html", "utf8");
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private callback: () => void;
      constructor(callback: () => void) {
        this.callback = callback;
      }
      observe(element: HTMLElement) {
        Object.defineProperty(element, "clientWidth", { value: 420 });
        this.callback();
      }
    },
  );
  await import("../src/demo");
}
it.each(["", "?provider=unknown"])(
  "未指定・不明なサービスは両枠で YouTube を表示する %s",
  async (query) => {
    await openDemo(query);
    expect(document.querySelector("select")?.value).toBe("youtube");
    const frames = document.querySelectorAll("iframe");
    expect(frames).toHaveLength(3);
    expect(frames.item(0).src).toContain("youtube.com");
    expect(frames.item(1).src).toContain("youtube.com");
    expect(frames.item(2).src).toContain("invalid");
  },
);
it("指定したサービスのサイズと履歴を枠ごとに表示する", async () => {
  await openDemo("?provider=figma");
  const frames = document.querySelectorAll("iframe");
  const frame = frames.item(0);
  expect(frame.src).toContain("www.figma.com");
  expect(frames.item(1).src).toContain("www.figma.com");
  const send = (data: object) =>
    window.dispatchEvent(
      new MessageEvent("message", {
        origin: location.origin,
        source: frame.contentWindow,
        data: { source: "embed", version: 1, id: "demo-sdk", ...data },
      }),
    );
  send({ type: "rendered", provider: "figma" });
  for (let i = 1; i <= 12; i++) send({ type: "resize", width: 320, height: i });
  const log = document.querySelector("pre");
  expect(log?.textContent.split("\n")).toHaveLength(10);
  expect(document.querySelector("#sdk output")?.textContent).toContain("320 × 12");
  expect(document.querySelector("#manual pre")?.textContent).toBe("");
  const choice = document.querySelector("select");
  expect.assert(choice);
  choice.value = "gist";
  choice.dispatchEvent(new Event("change"));
  expect(location.search).toBe("?provider=gist");
  expect(document.querySelector("iframe")?.src).toContain("gist.github.com");
  expect(log?.textContent).toBe("");
  const width = document.querySelector("input");
  expect.assert(width);
  expect(width.max).toBe("420");
  expect(width.value).toBe("420");
  width.value = "320";
  width.dispatchEvent(new Event("input"));
  expect(document.documentElement.style.getPropertyValue("--demo-width")).toBe("320px");
});
it("選択のない状態では再描画せず、必要な要素の欠落は検出する", async () => {
  await openDemo();
  const picker = document.querySelector("select");
  expect.assert(picker);
  const before = document.querySelector("iframe");
  picker.selectedIndex = -1;
  picker.dispatchEvent(new Event("change"));
  expect(document.querySelector("iframe")).toBe(before);
  vi.resetModules();
  document.body.replaceChildren();
  await expect(import("../src/demo")).rejects.toThrow("Missing demo element");
});
