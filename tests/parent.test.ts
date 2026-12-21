// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { mount, markup, automatic } from "../src/app/parent";
it.each([true, false])("別フレームの通知を無視し解除できる %s", (sdk) => {
  const host = document.createElement("section");
  document.body.append(host);
  const src = "https://example.org/v1/#id=a";
  const notify = vi.fn<() => void>();
  const stop = mount(host, src, notify, sdk);
  const frame = host.querySelector("iframe");
  expect.assert(frame);
  const send = (
    source: MessageEventSource | null,
    origin = "https://example.org",
    data: unknown = { type: "resize", id: "a", height: 33, width: 44, source: "embed", version: 1 },
  ) => window.dispatchEvent(new MessageEvent("message", { source, origin, data }));
  const child = frame.contentWindow;
  send(window);
  send(child, "https://bad.org");
  send(child, undefined, {});
  send(child, undefined, { type: "unsupported", id: "a", source: "embed", version: 1 });
  send(child);
  expect(frame.style.height).toBe("33px");
  stop();
  send(child);
  expect(notify).toHaveBeenCalledTimes(2);
  expect(markup(src)).toContain("no-referrer");
  expect(automatic(src)).toContain("https://example.org/v1/resize.js");
});
it.each([markup, automatic])("公開フォームだけに回答送信を許可する %s", (generate) => {
  const src = (url: string) => "https://example.org/v1/#" + new URLSearchParams({ url }).toString();
  const form = "https://docs.google.com/forms/d/e/1FAIpQLExampleForAnyframeFormTests/viewform";
  expect(generate(src(form))).toContain("allow-forms");
  expect(generate(src(form.replace("google.com", "google.com.fake")))).not.toContain("allow-forms");
  expect(generate(src("https://docs.google.com/forms/d/abc/edit"))).not.toContain("allow-forms");
  expect(generate(src("https://youtu.be/jNQXAC9IVRw"))).not.toContain("allow-forms");
});

it.each([
  ["https://www.tiktok.com/@scout2015/video/6718335390845095173", "max-width: 360px"],
  ["https://note.com/a/n/n523d7ec4d403", "height: 200px"],
  ["https://www.instagram.com/p/abc/", "height: 600px"],
  ["https://open.spotify.com/track/4SIKOVzMKAFXvvofeFlM7y", "height: 152px"],
  ["https://youtu.be/jNQXAC9IVRw", "aspect-ratio:"],
  ["https://gist.github.com/user/0123456789abcdef0123", "height: 360px"],
])("自動調整する枠だけ初期サイズを合わせる %s", (url, style) => {
  const src = "https://example.org/v1/#" + new URLSearchParams({ url }).toString();
  const host = document.createElement("div");
  const stop = mount(host, src, () => {}, true);
  expect(host.querySelector("iframe")?.style.cssText).toContain(style);
  expect(automatic(src)).toContain(style);
  expect(markup(src)).toContain("height: 360px");
  stop();
});
