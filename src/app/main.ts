import { widths } from "../v1/width";
import { samples } from "../v1/providers/examples";
import { unsupportedHint } from "../v1/hint";
import { mount, markup, automatic } from "./parent";
import { parse } from "../v1/params";
import { catalog, select } from "../v1/providers";
function required<T>(node: T | null): T {
  if (node === null) throw Error("Missing UI element");
  return node;
}
const form = required(document.querySelector<HTMLFormElement>("form")),
  input = required(document.querySelector<HTMLInputElement>("#url")),
  status = required(document.querySelector<HTMLElement>("#status")),
  host = required(document.querySelector<HTMLElement>("#preview")),
  log = required(document.querySelector<HTMLElement>("#log")),
  copy = required(document.querySelector<HTMLButtonElement>("#copy")),
  code = required(document.querySelector<HTMLTextAreaElement>("textarea")),
  kind = required(document.querySelector<HTMLSelectElement>("#kind")),
  result = required(document.querySelector<HTMLElement>("#result"));
const requested = new URLSearchParams(location.search).get("sample");
const selected = samples.find((item) => item.id === requested);
let stop: (() => void) | undefined;
let src = "";
function output() {
  code.value = kind.value === "url" ? src : kind.value === "html" ? markup(src) : automatic(src);
  result.textContent = "";
}
const errors = {
  timeout: "The preview timed out. Try again.",
  not_found: "Content not found. Check the URL and sharing settings.",
  load_failed: "Could not load the preview. Check the original page.",
  config_required: "This embed needs additional configuration.",
  rate_limited: "Too many requests. Try again later.",
};
function sameTarget() {
  return src && input.value === new URLSearchParams(new URL(src).hash.slice(1)).get("url");
}
function update() {
  const page = new URL(location.href);
  if (page.searchParams.has("sample") && selected?.url !== input.value) {
    page.searchParams.delete("sample");
    history.replaceState(null, "", page);
  }
  stop?.();
  host.replaceChildren();
  log.replaceChildren();
  const p = new URLSearchParams({ url: input.value });
  const options = parse(p.toString(), false);
  const plan = select(options);
  const provider = catalog.find((item) => item.id === plan?.provider);
  copy.disabled = !plan;
  status.classList.toggle("error", !plan);
  const settings = new Set(provider?.parameters);
  const help = required(form.querySelector("#width-help"));
  help.textContent = "";
  if (provider) {
    settings.add("maxWidth");
    settings.add("align");
    const width = required(form.querySelector<HTMLInputElement>("[name=maxWidth]"));
    const limits = widths.get(provider.id);
    width.placeholder = limits ? String(limits.maxWidth) : "Auto";
    if (limits) {
      help.textContent = provider.name + " embeds are up to " + limits.maxWidth + " px wide.";
      if (limits.minWidth)
        help.textContent +=
          " Below " + limits.minWidth + " px, scroll horizontally to see the full post.";
    }
  }
  if (plan?.sizing === "ratio") settings.add("ratio");
  if (provider?.id === "maps" && options.url?.pathname === "/maps/embed") settings.delete("lang");
  for (const field of form.querySelectorAll<HTMLLabelElement>(".settings label")) {
    const key = field.id;
    field.hidden = !settings.has(key);
    const control = required(
      field.querySelector<HTMLInputElement | HTMLSelectElement>("input,select"),
    );
    control.disabled = field.hidden;
    if (control instanceof HTMLInputElement && control.type === "checkbox") {
      if (field.hidden || !sameTarget()) control.checked = true;
      if (!control.checked) p.set(key, "standard");
    } else if (!field.hidden && control.value) p.set(key, control.value);
  }
  if (!provider) {
    result.textContent = "";
    status.textContent =
      unsupportedHint(options.url) ||
      "Unsupported URL. Check the URL patterns on the Services page.";
    code.value = "";
    src = "";
    return;
  }
  const url = new URL(import.meta.env.VITE_EMBED_URL || "./v1/", location.href);
  url.hash = p.toString();
  src = url.href;
  output();
  status.textContent = provider.name + " · Loading…";
  stop = mount(
    host,
    src + "&id=preview",
    (message) => {
      const item = document.createElement("li");
      item.textContent = JSON.stringify(message);
      log.prepend(item);
      if (log.childElementCount > 50) log.lastElementChild?.remove();
      if (message.type === "error") {
        status.classList.add("error");
        status.textContent = provider.name + " · " + errors[message.code];
      }
      if (message.type === "resize" && !status.classList.contains("error"))
        status.textContent = provider.name + " · " + message.width + " × " + message.height + " px";
    },
    true,
  );
}
form.onsubmit = (event) => {
  event.preventDefault();
  update();
};
form.onchange = (event) => {
  if (event.target !== input && sameTarget()) update();
};
kind.onchange = () => {
  if (src) output();
};
copy.onclick = () => {
  code.select();
  navigator.clipboard?.writeText(code.value).then(
    () => (result.textContent = "Copied"),
    () => (result.textContent = "Copy the selected code manually."),
  );
};
function preview(url: string) {
  input.value = url;
  update();
}
const featured = ["youtube", "x", "instagram", "spotify", "codepen", "note"];
const group = required(document.querySelector("#samples"));
for (const item of catalog.filter((provider) => featured.includes(provider.id))) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = item.name;
  button.onclick = () => preview(item.example);
  group.append(button);
}
if (selected) {
  preview(selected.url);
  form.scrollIntoView();
}
