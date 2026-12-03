import { execFileSync } from "node:child_process";
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/storybook",
  metadata: {
    revision: execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim(),
  },
  globalTimeout: 180000,
  outputDir: "test-results/storybook",
  reporter: [
    ["list"],
    ["html", { outputFolder: "storybook-report", open: "never" }],
  ],
  use: {
    baseURL: "http://127.0.0.1:6007",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command:
        "npm run build-storybook && vite preview --outDir storybook-static --host 127.0.0.1 --port 6007 --strictPort",
      url: "http://127.0.0.1:6007",
      timeout: 120000,
    },
    {
      command:
        "npm run build && npm run preview -- --host 127.0.0.1 --port 4395 --ignore-lock",
      url: "http://127.0.0.1:4395",
    },
  ],
});
