export function safeUrl(value: string) {
  if (value.length > 8192 || /[<>"'\\\s]/.test(value)) return null;
  const url = URL.parse(value);
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port) return null;
  return url;
}
function language(value: string | null) {
  try {
    return Intl.getCanonicalLocales(value ?? undefined)[0];
  } catch {
    return undefined;
  }
}
function pixels(value: string | null) {
  const n = Number(value);
  return n >= 1 && n <= 4000 && /^\d+$/.test(String(value)) ? n : undefined;
}
export function parse(hash: string, dark: boolean, defaultLanguage?: string) {
  const p = new URLSearchParams(hash);
  const theme = p.get("theme");
  const privacy = p.get("privacy");
  const id = p.get("id");
  const align = p.get("align");
  const ratio = Number(/^(?:\d+\.?\d*|\.\d+)$/.exec(p.get("ratio") ?? "")?.[0]);
  return {
    url: safeUrl(p.get("url") ?? ""),
    privacy: privacy === "standard" ? privacy : "enhanced",
    theme: theme === "dark" || theme === "light" ? theme : dark ? "dark" : "light",
    id: id && /^[\w-]{1,64}$/.test(id) ? id : null,
    lang: language(p.get("lang")) ?? defaultLanguage,
    height: pixels(p.get("height")),
    maxWidth: pixels(p.get("maxWidth")),
    align: align === "left" || align === "right" ? align : "center",
    ratio: ratio >= 0.25 && ratio <= 4 ? ratio : undefined,
  };
}
export type Options = ReturnType<typeof parse>;
