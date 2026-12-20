// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { it, expect, vi } from "vitest";
it("入力を確定したときにだけプレビューし、コピー失敗時もコードを残す", async () => {
  document.documentElement.innerHTML = readFileSync("index.html", "utf8");
  await import("../src/app/main");
  const input = document.querySelector("input");
  const form = document.querySelector("form");
  const button = document.querySelector<HTMLButtonElement>("#samples button");
  const copy = document.querySelector<HTMLButtonElement>("#copy");
  expect.assert(input);
  expect.assert(form);
  expect.assert(button);
  expect.assert(copy);
  form.dispatchEvent(new Event("change"));
  document.querySelector("#kind")?.dispatchEvent(new Event("change"));
  const episode = document.querySelector<HTMLButtonElement>("#more-samples button");
  expect.assert(episode);
  episode.click();
  expect(document.querySelector("input")?.value).toContain("podcasts.apple.com");
  input.value = "invalid";
  form.dispatchEvent(new Event("submit"));
  expect(document.querySelector("#status")?.textContent).toContain("非対応");
  input.value = "https://example.org/";
  form.dispatchEvent(new Event("submit"));
  expect(document.querySelector("iframe")).toBeNull();
  input.value = "https://www.slideshare.net/slideshow/abc/123";
  form.dispatchEvent(new Event("submit"));
  expect(document.querySelector("#status")?.textContent).toContain("埋め込みコード");
  expect(copy.disabled).toBe(true);
  expect(document.querySelector("#status")?.textContent).toContain("src");
  const special = document.querySelector<HTMLButtonElement>("#embed-samples button");
  expect.assert(special);
  expect(special.textContent).toBe("Google Maps");
  special.click();
  expect(input.value).toContain("/maps/embed?pb=");
  expect(copy.disabled).toBe(false);
  expect(document.querySelector("#samples")?.textContent).not.toContain("SlideShare");
  button.click();
  form.dispatchEvent(new Event("change"));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  form.dispatchEvent(new Event("change"));
  const frame = document.querySelector("iframe");
  expect.assert(frame);
  const send = (data: object) =>
    window.dispatchEvent(
      new MessageEvent("message", {
        origin: location.origin,
        source: frame.contentWindow,
        data: { source: "embed", version: 1, id: "preview", ...data },
      }),
    );
  send({ type: "rendered", provider: "youtube" });
  for (let i = 1; i <= 55; i++) send({ type: "resize", width: 100, height: i });
  send({ type: "error", code: "timeout" });
  expect(document.querySelector("#log")?.childElementCount).toBe(50);
  const writeText = vi
    .fn<(s: string) => Promise<void>>()
    .mockResolvedValueOnce()
    .mockRejectedValueOnce(Error());
  Object.defineProperty(navigator, "clipboard", { value: { writeText } });
  copy.click();
  await Promise.resolve();
  copy.click();
  await Promise.resolve();
  expect(writeText).toHaveBeenCalledTimes(2);
  const kind = document.querySelector("select#kind");
  expect.assert(kind instanceof HTMLSelectElement);
  for (const key of ["html", "auto"]) {
    kind.value = key;
    kind.dispatchEvent(new Event("change"));
  }
  expect(document.querySelector("textarea")?.value).toContain("attachResize");
});
it("テンプレートに必須の要素が無い場合は停止する", async () => {
  vi.resetModules();
  document.body.replaceChildren();
  await expect(import("../src/app/main")).rejects.toThrow("Missing UI element");
});
