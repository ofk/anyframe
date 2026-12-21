export function unsupportedHint(url: URL | null) {
  if (!url) return "";
  const host = url.hostname;
  if (host === "forms.gle" || (host === "docs.google.com" && url.pathname.startsWith("/forms/")))
    return "Open the public form and paste the respondent URL ending in /viewform.";
  if (["vm.tiktok.com", "vt.tiktok.com", "www.tiktok.com", "tiktok.com"].includes(host))
    return "Open the video in your browser and paste the URL in the form www.tiktok.com/@username/video/id.";
  const instruction = "paste the iframe src URL from the embed code.";
  if (host === "bandcamp.com" || host.endsWith(".bandcamp.com"))
    return "Open Share / Embed on the album page and " + instruction;
  if (
    host === "docs.google.com" &&
    (url.pathname.startsWith("/document/") || url.pathname.startsWith("/spreadsheets/"))
  )
    return "Use the URL from Publish to the web or " + instruction;
  if (host === "docs.google.com" && url.pathname.startsWith("/presentation/"))
    return "In Google Slides, select Publish to the web → Embed and " + instruction;
  if (["speakerdeck.com", "www.slideshare.net", "slideshare.net"].includes(host))
    return "Select Embed in the share menu and " + instruction;
  if (host === "www.openstreetmap.org" || host === "openstreetmap.org")
    return "Select Share → HTML and " + instruction;
  if (
    (["www.google.com", "www.google.co.jp", "google.com"].includes(host) &&
      /^\/maps(?:\/|$)/.test(url.pathname)) ||
    ["maps.app.goo.gl", "maps.google.com", "maps.google.co.jp"].includes(host)
  )
    return "In Google Maps, select Share → Embed a map and " + instruction;
  return "";
}
