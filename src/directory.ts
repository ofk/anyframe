import { samples } from "./v1/providers/examples";
import { catalog } from "./v1/providers";
function required<T>(node: T | null): T {
  if (node === null) throw Error("Missing directory element");
  return node;
}
const search = required(document.querySelector("input"));
const result = required(document.querySelector("output"));
const template = required(document.querySelector("template"));
const standard = required(document.querySelector("#standard"));
const embed = required(document.querySelector("#embed"));
const rows = catalog.map((item) => {
  const fragment = document.importNode(template.content, true);
  const row = required(fragment.querySelector("article"));
  row.id = item.id;
  required(row.querySelector("h3")).textContent = item.name;
  const demo = required(row.querySelector<HTMLAnchorElement>(".demo"));
  demo.href = "../resize/?provider=" + item.id;
  demo.setAttribute("aria-label", "Test resizing for " + item.name);
  const examples = required(row.querySelector(".examples"));
  for (const pattern of item.urlPatterns) {
    const url = document.createElement("code");
    url.textContent = pattern;
    examples.before(url);
  }
  for (const sample of samples.filter((entry) => entry.provider === item.id)) {
    const link = document.createElement("a");
    link.href = "../?sample=" + sample.id;
    link.title = sample.url;
    link.textContent = "Try " + sample.label;
    link.setAttribute("aria-label", link.textContent + " from " + item.name);
    examples.append(link);
    if (!sample.originalUrl) continue;
    const source = document.createElement("a");
    source.className = "original";
    source.href = sample.originalUrl;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    const address = document.createElement("code");
    address.textContent = sample.originalUrl;
    source.append(sample.label + " — Original page (for reference only) ↗", address);
    required(examples.parentElement).append(source);
  }
  (item.embedOnly ? embed : standard).append(row);
  const keywords = [item.name, item.id, ...item.hosts, ...item.urlPatterns].join(" ").toLowerCase();
  return { row, keywords };
});
function filter() {
  const query = search.value.trim().toLowerCase();
  let count = 0;
  for (const { row, keywords } of rows) {
    row.hidden = !keywords.includes(query);
    if (!row.hidden) count++;
  }
  for (const group of [standard, embed])
    group.toggleAttribute("hidden", !group.querySelector("article:not([hidden])"));
  result.textContent = count
    ? count + " / " + rows.length + " services"
    : "No results. Try a different search.";
}
search.oninput = filter;
filter();
