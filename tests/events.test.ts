// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { attachResize, isMessage } from "../src/v1/resize";
const base = { source: "embed", version: 1, id: null };
const size = { ...base, type: "resize", height: 123, width: 12 };
const ready = { ...base, type: "ready", provider: "foo" };
export const valid = [
  size,
  { ...ready, sizing: "fixed", recommendedHeight: 1 },
  { ...ready, sizing: "content" },
  { ...ready, sizing: "ratio", ratio: 1 },
  { ...ready, type: "rendered" },
  { ...base, type: "unsupported" },
  { ...base, type: "error", code: "timeout" },
];
export const invalid = [
  null,
  {},
  { ...size, version: 2 },
  { ...size, id: 2 },
  { ...size, id: "?" },
  { ...size, width: 0 },
  { ...size, height: -1 },
  { ...size, type: "bad" },
  { ...ready, sizing: "ratio", ratio: "2" },
  { ...ready, sizing: "ratio", ratio: 0 },
  { ...ready, sizing: "ratio", ratio: 5 },
  { ...ready, sizing: "other" },
  { ...base, type: "error", code: "fail" },
  { ...base, type: "error", code: "not_found2" },
  { ...base, type: "error", code: "timeout2" },
  { ...base, type: "error", code: "rate_limit" },
  { ...base, type: "rendered" },
  { ...base, type: "ready" },
  { ...base, provider: 0 },
  { ...ready, provider: "" },
];
it("通知の種別と必須値を検査する", () => {
  for (const data of valid) expect(isMessage(data)).toBe(true);
  for (const data of invalid) expect(isMessage(data)).toBe(false);
});
it("親は正しい相手だけを受け入れ上限を守り解除できる", () => {
  const frame = document.createElement("iframe");
  frame.src = "https://example.org/v1/";
  document.body.append(frame);
  const send = (data: unknown, origin = "https://example.org", source = frame.contentWindow) =>
    window.dispatchEvent(new MessageEvent("message", { data, origin, source }));
  const stop = attachResize(frame);
  send(size, "https://x.org");
  send(size, undefined, window);
  send({});
  send({ ...size, id: "x" });
  send({ ...size, height: 4001 });
  expect(frame.style.height).toBe("");
  send(size);
  expect(frame.style.height).toBe("123px");
  stop();
  const onEvent = vi.fn<() => void>();
  const off = attachResize(frame, { src: frame.src + "#id=a", onEvent, maxHeight: 40 });
  send({ ...size, id: "a", height: 40 });
  send({ ...ready, id: "a", sizing: "content" });
  off();
  send(size);
  expect(frame.style.height).toBe("40px");
  expect(onEvent).toHaveBeenCalledTimes(2);
});
it("JSON Schema と受信条件が一致する", async () => {
  const { Ajv } = await import("ajv");
  const { schema } = await import("../scripts/metadata");
  const validate = new Ajv().compile(schema);
  for (const data of valid) expect(validate(data)).toBe(true);
  for (const data of invalid) expect(validate(data)).toBe(false);
});
it("公開対応一覧は登録内容と一致する", async () => {
  const { listing } = await import("../scripts/metadata");
  const { readFileSync } = await import("node:fs");
  expect(readFileSync("README.md", "utf8")).toContain(listing);
});
