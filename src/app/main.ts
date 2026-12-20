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
function update() {
  const page = new URL(location.href);
  if (page.searchParams.has("sample") && selected?.url !== input.value) {
    page.searchParams.delete("sample");
    history.replaceState(null, "", page);
  }
  stop?.();
  host.replaceChildren();
  log.replaceChildren();
  const p = new URLSearchParams({ id: "preview" });
  for (const control of form.querySelectorAll("input,select"))
    if (
      (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) &&
      control.value
    )
      p.set(control.name, control.value);
  const options = parse(p.toString(), false);
  const plan = select(options);
  copy.disabled = !plan;
  required(document.querySelector<HTMLElement>("#ratio")).hidden = plan?.sizing !== "ratio";
  required(document.querySelector<HTMLElement>("#height")).hidden = plan?.sizing !== "fixed";
  if (!plan) {
    result.textContent = "";
    status.textContent = unsupportedHint(options.url) || "非対応の URL です";
    code.value = "";
    src = "";
    return;
  }
  const url = new URL(import.meta.env.VITE_EMBED_URL || "./v1/", location.href);
  url.hash = p.toString();
  src = url.href;
  output();
  status.textContent = plan.provider + " · 読み込み中";
  stop = mount(
    host,
    src,
    (message) => {
      const item = document.createElement("li");
      item.textContent = JSON.stringify(message);
      log.prepend(item);
      if (log.childElementCount > 50) log.lastElementChild?.remove();
      status.textContent =
        plan.provider +
        " · " +
        (message.type === "resize"
          ? message.height + " px"
          : message.type === "error"
            ? message.code
            : message.type);
    },
    true,
  );
}
form.onsubmit = (event) => {
  event.preventDefault();
  update();
};
form.onchange = (event) => {
  if (
    event.target !== input &&
    src &&
    input.value === new URLSearchParams(new URL(src).hash.slice(1)).get("url")
  )
    update();
};
kind.onchange = () => {
  if (src) output();
};
copy.onclick = () => {
  code.select();
  navigator.clipboard?.writeText(code.value).then(
    () => (result.textContent = "コピーしました"),
    () => (result.textContent = "選択したコードを手動でコピーしてください"),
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
