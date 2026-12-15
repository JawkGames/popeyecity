import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 80000,
  expect: { timeout: 25000 },
  use: {
    hasTouch: true,
    viewport: { width: 960, height: 540 },
    launchOptions: {
      executablePath: process.env.CHROMIUM,
      args: ["--enable-unsafe-swiftshader"],
    },
  },
  webServer: [
    {
      command: "npm run dev -- --bypass-lock --strictPort --port 5198",
      port: 5198,
    },
    {
      command: "npx vite preview --bypass-lock --strictPort --port 4198",
      port: 4198,
    },
  ],
});
