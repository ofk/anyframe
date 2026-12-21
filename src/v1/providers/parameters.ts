// 元 URL と公式プレイヤーで同じ名前・形式を使うものだけを列挙する。
const flag = /^(?:true|false)$/;
const page = /^[1-9]\d{0,5}$/;
const seconds = /^\d{1,9}(?:\.\d{1,3})?$/;
const view = /^(?:editor|preview)$/;
const rules: Record<string, Record<string, RegExp>> = {
  slides: { start: flag, loop: flag, delayms: /^[1-9]\d{0,8}$/, slide: /^id\.[\w-]{1,128}$/ },
  googlesheets: {
    gid: /^\d{1,10}$/,
    single: flag,
    range: /^[a-z]{1,3}[1-9]\d{0,7}(?::[a-z]{1,3}[1-9]\d{0,7})?$/i,
    widget: flag,
    headers: flag,
    chrome: flag,
  },
  nicovideo: { from: seconds },
  listen: { t: seconds },
  speakerdeck: { slide: page },
  slideshare: { startSlide: page },
  stackblitz: { view },
  codesandbox: { view },
  miro: {
    moveToWidget: /^\d{1,24}$/,
    moveToViewport: /^-?\d{1,10},-?\d{1,10},[1-9]\d{0,9},[1-9]\d{0,9}$/,
  },
  owid: {
    tab: /^(?:chart|map|table)$/,
    time: /^(?:earliest|latest|-?\d{1,6}(?:-\d\d-\d\d)?)(?:\.\.(?:latest|-?\d{1,6}(?:-\d\d-\d\d)?))?$/,
    country: /^~?[\p{L}\p{N}_. -]{1,80}(?:~[\p{L}\p{N}_. -]{1,80}){0,99}$/u,
  },
};
const special: Record<string, string[]> = {
  loom: ["t"],
  spotify: ["t"],
  osm: ["bbox", "marker", "mlat", "mlon"],
  slidescom: ["#/"],
  docswell: ["#p"],
  stackblitz: ["file"],
  codesandbox: ["module", "file"],
};
export function parameterNames(id: string) {
  return [...(special[id] ?? []), ...Object.keys(rules[id] ?? {})];
}

function timeSeconds(value: string | null) {
  if (!value) return undefined;
  if (/^\d{1,9}$/.test(value)) return Number(value);
  const match = /^(?:(\d{1,6})h)?(?:(\d{1,8})m)?(?:(\d{1,9})s)?$/.exec(value);
  if (!match) return undefined;
  const total = Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
  return total <= 999999999 ? total : undefined;
}

export function videoPosition(id: "youtube" | "vimeo", url: URL, dest: URL) {
  const fragment = new URLSearchParams(url.hash.slice(1));
  const query = url.searchParams;
  const start = timeSeconds(query.get("start") ?? query.get("t") ?? fragment.get("t"));
  const end = timeSeconds(query.get("end") ?? fragment.get("end"));
  const validEnd = end !== undefined && end > (start ?? 0);
  if (id === "vimeo") {
    if (start !== undefined) dest.hash = "t=" + start + "s" + (validEnd ? "&end=" + end + "s" : "");
    return;
  }
  if (start !== undefined) dest.searchParams.set("start", String(start));
  if (validEnd) dest.searchParams.set("end", String(end));
}

function marker(p: URLSearchParams) {
  const point = p.get("marker") ?? p.get("mlat") + "," + p.get("mlon");
  const match = /^(-?\d{1,2}(?:\.\d{1,17})?),(-?\d{1,3}(?:\.\d{1,17})?)$/.exec(point);
  return match && Math.abs(Number(match[1])) <= 90 && Math.abs(Number(match[2])) <= 180
    ? point
    : null;
}
export function carryParameters(id: string, url: URL, dest: URL) {
  const p = url.searchParams;
  const out = dest.searchParams;
  if (id === "loom") {
    const t = timeSeconds(p.get("t"));
    if (t !== undefined) out.set("t", t + "s");
  }
  if (id === "spotify" && dest.pathname.startsWith("/embed/episode/")) {
    const t = p.get("t");
    if (t && /^\d{1,9}$/.test(t)) out.set("t", t);
  }
  if (id === "osm") {
    const point = marker(p);
    if (point) out.set("marker", point);
  }
  if (id === "slidescom" && /^#\/\d{1,5}(?:\/\d{1,5}){0,2}$/.test(url.hash)) dest.hash = url.hash;
  if (id === "docswell" && /^#p[1-9]\d{0,5}$/.test(url.hash)) dest.hash = url.hash;
  if (id === "codesandbox" || id === "stackblitz") {
    const key = id === "codesandbox" ? "module" : "file";
    const file = p.get(key) ?? p.get("file");
    if (
      file &&
      file.length <= 512 &&
      /^\/?[\p{L}\p{N}_@. -]+(?:\/[\p{L}\p{N}_@. -]+)*$/u.test(file) &&
      !file.split("/").includes("..")
    )
      out.set(key, file);
  }
  const hash =
    id === "slides" || id === "googlesheets" ? new URLSearchParams(url.hash.slice(1)) : null;
  for (const [key, pattern] of Object.entries(rules[id] ?? {})) {
    const value = p.get(key) ?? hash?.get(key);
    if (value && pattern.test(value)) out.set(key, value);
  }
  if (id === "miro" && out.has("moveToWidget")) out.delete("moveToViewport");
}
