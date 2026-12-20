import { providers, schema, guide } from "./scripts/metadata.ts";
import { defineConfig } from "vite";
import { ports } from "./scripts/ports.ts";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
const slot =
  process.env["DEV_SLOT"] ??
  parseEnv(readFileSync("mise.local.toml", "utf8").replace("[env]", ""))["DEV_SLOT"];
const [dev, preview] = ports(slot);
export default defineConfig({
  base: "./",
  appType: "mpa",
  server: { host: "127.0.0.1", strictPort: true, port: dev },
  preview: { host: "127.0.0.1", strictPort: true, port: preview },
  plugins: [
    {
      name: "version",
      generateBundle() {
        for (const [fileName, source] of Object.entries({
          "v1/providers.json": JSON.stringify({ version: 1, providers }, null, 2),
          "v1/schema.json": JSON.stringify(schema, null, 2),
          "llms.txt": guide,
        })) {
          this.emitFile({ type: "asset", fileName, source });
        }
      },
      transformIndexHtml(html) {
        return html.replace(
          "</head>",
          '<meta name="version" content="' + process.env["npm_package_version"] + '"></head>',
        );
      },
    },
  ],
  build: { rolldownOptions: { input: ["index.html", "v1/index.html", "demo/index.html"] } },
});
