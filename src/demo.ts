import { mount } from "./app/parent";
import { catalog } from "./v1/providers";
for (const [id, url, sdk] of [
  ["SDK", catalog[0]?.example, true],
  ["手動受信", catalog[1]?.example, false],
  ["無効 URL", "invalid", true],
] as const) {
  const src = new URL(import.meta.env.VITE_EMBED_URL || "../v1/", location.href);
  src.hash = new URLSearchParams({
    id: "demo-" + Number(sdk) + String(url === "invalid"),
    url: String(url),
  }).toString();
  const card = document.createElement("section"),
    host = document.createElement("div"),
    log = document.createElement("pre");
  card.textContent = id;
  card.append(host, log);
  document.body.append(card);
  mount(
    host,
    src.href,
    (message) => {
      log.textContent = JSON.stringify(message);
    },
    sdk,
  );
}
