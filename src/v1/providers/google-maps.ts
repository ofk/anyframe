// 共有用 pb の非公開形式と観測結果は dev/design/google-maps-pb.md を参照。
function message(id: number, body: string) {
  return "!" + id + "m" + (body.split("!").length - 1) + body;
}
function point(value: string) {
  const match = /^(-?\d{1,2}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(value);
  if (!match) return undefined;
  const lat = Number(match[1]),
    lng = Number(match[2]);
  if (Math.abs(lat) > 85.05112878 || Math.abs(lng) > 180) return undefined;
  return { lat, lng };
}
const ftid = /^0x[\da-f]{1,16}:0x[\da-f]{1,16}$/i;
function selection(value: string) {
  return message(3, message(1, value));
}
function locale(lang: string | undefined) {
  if (!lang) return "";
  const { language, region } = new Intl.Locale(lang);
  return message(5, "!1s" + language + (region ? "!2s" + region.toLowerCase() : ""));
}
export function googleMap(url: URL, lang: string | undefined) {
  const params = url.searchParams;
  const path = url.pathname.replace(/%2c/gi, ",").replace(/%3a/gi, ":");
  const root = /^\/maps\/?$/.test(path);
  const cid = params.get("cid");
  let facility = params.get("ftid");
  if (root && cid !== null) {
    if (!/^[1-9]\d{0,19}$/.test(cid) || BigInt(cid) > 0xffffffffffffffffn) return undefined;
    facility = "0x0:0x" + BigInt(cid).toString(16);
  }
  if (root && facility !== null) {
    if (!ftid.test(facility)) return undefined;
    const pb = message(1, selection("!1s" + facility)) + locale(lang);
    return () => pb;
  }
  let selected = "";
  let center: string | null = null;
  let pin: string | null = null;
  let zoom = params.get("z") ?? "15";
  let hybrid = params.get("t") === "h";
  if (root) pin = params.get("q");
  else if (/^\/maps\/search\/?$/.test(path)) pin = params.get("query");
  else if (path === "/maps/@" && params.get("map_action") === "map") {
    center = params.get("center");
    zoom = params.get("zoom") ?? "15";
    hybrid = params.get("basemap") === "satellite";
  } else {
    const match =
      /^\/maps\/(?:place\/([^/]+)\/)?@([^/,]+,[^/,]+),([\d.]+)z(?:\/data=(![^/]+))?\/?$/.exec(path);
    if (!match) return undefined;
    const [, place, location, level, data = ""] = match;
    center = String(location);
    zoom = String(level);
    hybrid = data.includes("!3m1!1e3") || hybrid;
    if (place) {
      const id = /!1s(0x[^!]+)/.exec(data);
      if (id) {
        const key = String(id[1]);
        if (!ftid.test(key)) return undefined;
        selected = selection("!1s" + key);
      } else {
        const coords = /!3d([^!]+)!4d([^!]+)/.exec(data);
        pin = coords ? String(coords[1]) + "," + String(coords[2]) : place;
      }
    }
  }
  const camera = point(center ?? pin ?? "");
  if (!camera || !/^\d{1,2}(?:\.\d+)?$/.test(zoom) || Number(zoom) > 22) return undefined;
  if (pin !== null) {
    const target = point(pin);
    if (!target) return undefined;
    selected = selection("!2s" + target.lat.toFixed(7) + " " + target.lng.toFixed(7));
  }
  const { lat, lng } = camera;
  const rad = Math.PI / 180;
  const perPixel =
    (2 * Math.PI * 6371010 * Math.cos(lat * rad)) /
    (512 * Math.tan((13.1 * rad) / 2) * 2 ** Number(zoom));
  return (height: number) => {
    const view = message(1, message(1, "!1d" + perPixel * height + "!2d" + lng + "!3d" + lat));
    return message(1, view + selected + (hybrid ? "!5e1" : "")) + locale(lang);
  };
}
