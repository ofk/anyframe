import { mount } from "./app/parent";
import { catalog } from "./v1/providers";

function required<T>(element: T | null): T {
  if (element === null) throw Error("Missing demo element");
  return element;
}
const picker = required(document.querySelector<HTMLSelectElement>("#provider"));
const slider = required(document.querySelector<HTMLInputElement>("#width"));
const limit = required(document.querySelector("#limit"));
const template = required(document.querySelector<HTMLTemplateElement>("#receiver"));
function receiver(id: string, sdk: boolean) {
  const card = required(document.querySelector("#" + id));
  card.append(template.content.cloneNode(true));
  const output = required(card.querySelector("output"));
  const log = required(card.querySelector("pre"));
  const host = required(card.querySelector<HTMLElement>(".host"));
  let stop: (() => void) | undefined;
  return (url: string) => {
    const events: string[] = [];
    stop?.();
    log.replaceChildren();
    output.textContent = "Waiting for dimensions…";
    const src = new URL(import.meta.env.VITE_EMBED_URL || "../v1/", location.href);
    src.hash = new URLSearchParams({ id: "demo-" + id, url }).toString();
    stop = mount(
      host,
      src.href,
      (message) => {
        if (message.type === "resize")
          output.textContent = message.width + " × " + message.height + " px";
        events.unshift(JSON.stringify(message));
        events.splice(10);
        log.textContent = events.join("\n");
      },
      sdk,
    );
  };
}
const sdk = receiver("sdk", true);
const manual = receiver("manual", false);
receiver("invalid", true)("invalid");

const requested = new URLSearchParams(location.search).get("provider");
for (const item of catalog) picker.add(new Option(item.name, item.id));
picker.value = catalog.find((item) => item.id === requested)?.id ?? "youtube";
function show() {
  const url = catalog[picker.selectedIndex]?.example;
  if (!url) return;
  sdk(url);
  manual(url);
}
picker.onchange = () => {
  history.replaceState(null, "", "?provider=" + picker.value);
  show();
};
function resize() {
  document.documentElement.style.setProperty("--demo-width", slider.value + "px");
  limit.textContent = slider.value + " px";
}
let preferredWidth = Infinity;
slider.oninput = () => {
  preferredWidth = slider.valueAsNumber;
  resize();
};
const stage = required(document.querySelector("#sdk .stage"));
new ResizeObserver(() => {
  const available = stage.clientWidth;
  slider.min = String(Math.min(240, available));
  slider.max = String(available);
  slider.value = String(Math.min(preferredWidth, available));
  resize();
}).observe(stage);
show();
