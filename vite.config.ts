import { providers, schema, guide } from "./scripts/metadata.ts";
import { validateBase } from "./scripts/config.ts";
import { defineConfig, loadEnv } from "vite";
import { ports } from "./scripts/ports.ts";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
export default defineConfig(({ command, mode }) => {
  validateBase(loadEnv(mode, process.cwd())["VITE_EMBED_URL"]);
  const slot =
    command === "build"
      ? "0"
      : (process.env["DEV_SLOT"] ??
        parseEnv(readFileSync("mise.local.toml", "utf8").replace("[env]", ""))["DEV_SLOT"]);
  const [dev, preview] = ports(slot);
  return {
    base: "./",
    appType: "mpa",
    server: { host: "127.0.0.1", strictPort: true, port: dev },
    preview: { host: "127.0.0.1", strictPort: true, port: preview },
    plugins: [
      {
        name: "development-assets",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            switch (req.url ?? "") {
              case "/v1/resize.js":
                res.setHeader("Content-Type", "text/javascript");
                res.end('export * from "/src/v1/resize.ts"');
                break;
              case "/v1/providers.json":
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ version: 1, providers }));
                break;
              case "/v1/schema.json":
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify(schema));
                break;
              case "/llms.txt":
                res.end(guide);
                break;
              default:
                next();
            }
          });
        },
      },
      {
        name: "version",
        generateBundle() {
          for (const [fileName, source] of Object.entries({
            "v1/providers.json": JSON.stringify({ version: 1, providers }, null, 2),
            "v1/schema.json": JSON.stringify(schema, null, 2),
            "llms.txt": guide,
            "LICENSE.txt": readFileSync("LICENSE", "utf8"),
          })) {
            this.emitFile({ type: "asset", fileName, source });
          }
        },
        transformIndexHtml(html, context) {
          // WebKit でも v1 の初回計測より先に CSS を適用する。
          if (context.path === "/v1/index.html") {
            html = html.replace(
              /(<script type="module"[^>]*><\/script>)([\s\S]*?)(<link rel="stylesheet"[^>]*>)/,
              "$3$2$1",
            );
          }
          return html.replace(
            "</head>",
            '<meta name="version" content="' + process.env["npm_package_version"] + '"></head>',
          );
        },
      },
    ],
    build: {
      rolldownOptions: {
        input: ["index.html", "v1/index.html", "resize/index.html", "services/index.html"],
      },
    },
  };
});
