import { defineConfig, devices } from "@playwright/test";
import { tmpdir } from "node:os";

const port = Number(process.env.E2E_PORT ?? 4173);
// The server log is checked after the run: SSR errors and Solid diagnostics never reach the browser.
export const serverLog = `${tmpdir()}/solid-base-ui-e2e-${port}.log`;

// One worker: WebKit drops focus and keyboard activation when files run in parallel.
export default defineConfig({
  testDir: "./specs",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  globalTeardown: "./server-log.ts",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  webServer: {
    // Several agents and CI shards run their own server for the same project.
    command: `bunx vite --config app/vite.config.ts --bypass-lock 2>&1 | tee ${serverLog}`,
    url: `http://localhost:${port}/button`,
    reuseExistingServer: !process.env.CI,
    env: { E2E_PORT: String(port) },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
});
