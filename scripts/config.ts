export function validateBase(value: string | undefined) {
  if (value === undefined) return;
  const url = URL.parse(value);
  if (
    !url ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !value.endsWith("/") ||
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname))
    )
  )
    throw Error("Invalid VITE_EMBED_URL");
}
