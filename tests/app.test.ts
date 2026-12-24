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
  expect(document.querySelectorAll("#samples button")).toHaveLength(6);
  expect(document.querySelector(".samples a")?.getAttribute("href")).toBe("./services/");
  expect(document.querySelector("h1")?.textContent).toBe("Create an embed");
  input.value = "invalid";
  form.dispatchEvent(new Event("submit"));
  expect(document.querySelector("#status")?.textContent).toContain("Unsupported URL");
  input.value = "https://example.org/";
  form.dispatchEvent(new Event("submit"));
  expect(document.querySelector("iframe")).toBeNull();
  input.value = "https://www.slideshare.net/slideshow/abc/no-id";
  form.dispatchEvent(new Event("submit"));
  expect(document.querySelector("#status")?.textContent).toContain("embed code");
  expect(copy.disabled).toBe(true);
  expect(document.querySelector("#status")?.textContent).toContain("src");
  expect(document.querySelector("#samples")?.textContent).not.toContain("Google Maps");
  button.click();
  expect(copy.disabled).toBe(false);
  form.dispatchEvent(new Event("change"));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  form.dispatchEvent(new Event("change"));
  const frame = document.querySelector("iframe");
  expect.assert(frame);
  expect(new URLSearchParams(new URL(frame.src).hash.slice(1)).get("id")).toBe("preview");
  const generated = document.querySelector("textarea");
  expect.assert(generated);
  expect(new URLSearchParams(new URL(generated.value).hash.slice(1)).has("id")).toBe(false);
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
  expect(document.querySelector("iframe")).toBe(frame);
  expect(document.querySelector<HTMLInputElement>("[name=privacy]")?.checked).toBe(true);
  expect(generated.value).not.toContain("privacy=standard");
  expect(document.querySelector("#status")?.textContent).toContain("timed out");
  send({ type: "resize", width: 100, height: 100 });
  expect(document.querySelector("#status")?.textContent).toContain("timed out");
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
    expect(generated.value).not.toContain("id=preview");
  }
  expect(document.querySelector("textarea")?.value).toContain("attachResize");
});
it("テンプレートに必須の要素が無い場合は停止する", async () => {
  vi.resetModules();
  document.body.replaceChildren();
  await expect(import("../src/app/main")).rejects.toThrow("Missing UI element");
});

it("一覧で選んだ追加例をそのまま表示し、手入力で切り替えたら古い指定を外す", async () => {
  vi.resetModules();
  history.replaceState(null, "", "/?sample=applepodcasts-episode");
  document.documentElement.innerHTML = readFileSync("index.html", "utf8");
  const scroll = vi.fn<() => void>();
  const generator = document.querySelector("form");
  expect.assert(generator);
  generator.scrollIntoView = scroll;
  await import("../src/app/main");
  expect(scroll).toHaveBeenCalledOnce();
  const field = document.querySelector("input");
  expect.assert(field);
  expect(field.value).toContain("?i=1000557221961");
  expect(document.querySelector("iframe")?.src).toContain("podcasts.apple.com");
  expect(document.querySelector("textarea")?.value).toContain("1000557221961");
  field.value = "https://example.org/";
  document.querySelector("form")?.dispatchEvent(new Event("submit"));
  expect(location.search).toBe("");
});
it("任意の URL をサンプル指定しても自動で読み込まない", async () => {
  vi.resetModules();
  history.replaceState(null, "", "/?sample=https://youtu.be/jNQXAC9IVRw");
  document.documentElement.innerHTML = readFileSync("index.html", "utf8");
  await import("../src/app/main");
  expect(document.querySelector("iframe")).toBeNull();
  expect(document.querySelector("input")?.value).toBe("");
  history.replaceState(null, "", "/");
});
it("元の言語を保持する Google マップの埋め込み URL では言語を変更させない", async () => {
  vi.resetModules();
  document.documentElement.innerHTML = readFileSync("index.html", "utf8");
  await import("../src/app/main");
  const input = document.querySelector<HTMLInputElement>("#url");
  expect.assert(input);
  input.value = "https://www.google.com/maps/embed?pb=!1m3!2sTokyo";
  document.querySelector("form")?.dispatchEvent(new Event("submit"));
  expect(document.querySelector<HTMLInputElement>("[name=lang]")?.disabled).toBe(true);
  expect(document.querySelector<HTMLInputElement>("[name=height]")?.disabled).toBe(false);
});
it("動画の縦横比は入力した場合だけ生成 URL に含める", async () => {
  vi.resetModules();
  document.documentElement.innerHTML = readFileSync("index.html", "utf8");
  await import("../src/app/main");
  const input = document.querySelector<HTMLInputElement>("#url");
  const ratio = document.querySelector<HTMLInputElement>("[name=ratio]");
  const form = document.querySelector("form");
  expect.assert(input);
  expect.assert(ratio);
  expect.assert(form);
  input.value = "https://youtu.be/jNQXAC9IVRw";
  form.dispatchEvent(new Event("submit"));
  expect(ratio.disabled).toBe(false);
  expect(document.querySelector("textarea")?.value).not.toContain("ratio=");
  ratio.value = "2";
  ratio.dispatchEvent(new Event("change", { bubbles: true }));
  expect(document.querySelector("textarea")?.value).toContain("ratio=2");
});
it("保護の解除は現在の URL に限り、非対応では表示と出力を省く", async () => {
  vi.resetModules();
  history.replaceState(null, "", "/");
  document.documentElement.innerHTML = readFileSync("index.html", "utf8");
  await import("../src/app/main");
  const form = document.querySelector("form");
  const field = document.querySelector<HTMLInputElement>("#url");
  const toggle = document.querySelector<HTMLInputElement>("[name=privacy]");
  const code = document.querySelector("textarea");
  expect.assert(form);
  expect.assert(field);
  expect.assert(toggle);
  expect.assert(code);
  const preview = (url: string) => {
    field.value = url;
    form.dispatchEvent(new Event("submit"));
  };
  preview("https://x.com/jack/status/20");
  expect(document.querySelector("#width-help")?.textContent).toContain("300 px");
  preview("https://vimeo.com/123456789");
  expect(document.querySelector("#width-help")?.textContent).toBe("");
  expect(toggle.checked).toBe(true);
  expect(code.value).not.toContain("privacy=");
  toggle.click();
  expect(code.value).toContain("privacy=standard");
  preview(field.value);
  expect(toggle.checked).toBe(false);
  preview("https://vimeo.com/123456780");
  expect(toggle.checked).toBe(true);
  toggle.click();
  preview("https://note.com/a/n/n523d7ec4d403");
  expect(toggle.disabled).toBe(true);
  expect(code.value).not.toContain("privacy=");
});
