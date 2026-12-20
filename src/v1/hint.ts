export function unsupportedHint(url: URL | null) {
  if (!url) return "";
  const host = url.hostname;
  const instruction = "埋め込みコードの iframe の src にある URL を貼ってください。";
  if (host === "docs.google.com" && url.pathname.startsWith("/presentation/"))
    return "Google スライドの「ウェブに公開」→「埋め込む」を開き、" + instruction;
  if (["speakerdeck.com", "www.slideshare.net", "slideshare.net"].includes(host))
    return "共有メニューの「Embed」を開き、" + instruction;
  if (host === "www.openstreetmap.org" || host === "openstreetmap.org")
    return "「共有」→「HTML」を開き、" + instruction;
  if (
    (["www.google.com", "www.google.co.jp", "google.com"].includes(host) &&
      /^\/maps(?:\/|$)/.test(url.pathname)) ||
    ["maps.app.goo.gl", "maps.google.com", "maps.google.co.jp"].includes(host)
  )
    return "Google マップの「共有」→「地図を埋め込む」を開き、" + instruction;
  return "";
}
