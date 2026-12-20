import { mount } from "./app/parent";
import { catalog } from "./v1/providers";
const requested = new URLSearchParams(location.search).get("provider");
const sample = catalog.find((item) => item.id === requested)?.example;
for (const [id, url, sdk] of [
  ["SDK", sample ?? catalog.find((item) => item.id === "youtube")?.example, true],
  ["手動受信", sample ?? catalog.find((item) => item.id === "gist")?.example, false],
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
