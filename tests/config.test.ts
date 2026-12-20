import { it, expect } from "vitest";
import { validateBase } from "../scripts/config";
it("埋め込み元の公開設定は HTTPS と開発用 loopback だけを許す", () => {
  for (const value of [
    undefined,
    "https://example.com/path/v1/",
    "http://127.0.0.1:1234/",
    "http://localhost:1234/",
  ])
    expect(() => validateBase(value)).not.toThrow();
  for (const value of [
    "no",
    "http://example.com/",
    "https://example.com",
    "https://me@example.org/",
    "https://:pw@example.org/",
    "https://a/?x",
    "https://a/#k",
  ])
    expect(() => validateBase(value)).toThrow("Invalid VITE_EMBED_URL");
});
