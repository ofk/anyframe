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
export function parse(hash: string, dark: boolean) {
  const p = new URLSearchParams(hash);
  const theme = p.get("theme");
  const id = p.get("id");
  const height = Number(p.get("height"));
  const ratio = Number(p.get("ratio"));
  return {
    url: safeUrl(p.get("url") ?? ""),
    theme: theme === "dark" || theme === "light" ? theme : dark ? "dark" : "light",
    id: id && /^[\w-]{1,64}$/.test(id) ? id : null,
    lang: language(p.get("lang")),
    height: Number.isInteger(height) && height >= 1 && height <= 4000 ? height : undefined,
    ratio: ratio >= 0.25 && ratio <= 4 ? ratio : undefined,
  };
}
export type Options = ReturnType<typeof parse>;
