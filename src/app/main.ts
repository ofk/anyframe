import { examples } from "../v1/providers/examples";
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
let stop: (() => void) | undefined;
let src = "";
function output() {
  code.value = kind.value === "url" ? src : kind.value === "html" ? markup(src) : automatic(src);
  result.textContent = "";
}
function update() {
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
function sample(group: string, name: string, url: string) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = name;
  button.onclick = () => {
    input.value = url;
    update();
  };
  required(document.querySelector<HTMLElement>(group)).append(button);
}
for (const item of catalog)
  sample(item.embedOnly ? "#embed-samples" : "#samples", item.name, item.example);
for (const item of examples) sample("#more-samples", item.name, item.url);
required(document.querySelector<HTMLElement>("#list")).textContent = catalog
  .map((p) => p.name + (p.embedOnly ? "（専用 URL）" : ""))
  .join(" / ");
