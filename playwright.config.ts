import { defineConfig } from "@playwright/test";
import { ports } from "./scripts/ports";
const [, , parent, child] = ports(process.env["DEV_SLOT"]);
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 2,
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: [parent, child].map((port) => ({
    command: "npm run preview -- --bypass-lock --port " + port + " --base /anyframe/",
    url: "http://127.0.0.1:" + port + "/anyframe/",
  })),
  use: { baseURL: "http://127.0.0.1:" + parent + "/anyframe/" },
});
