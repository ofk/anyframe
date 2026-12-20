import { run } from "./engine";
import { parse } from "./params";
import { select } from "./providers";
const options = parse(
  location.hash.slice(1),
  matchMedia("(prefers-color-scheme: dark)").matches,
  navigator.language,
);
await run(
  document.getElementsByTagName("main").item(0) ?? document.body,
  options,
  select(options),
  (message) => window.parent.postMessage(message, "*"),
);
