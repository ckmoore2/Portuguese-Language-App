import { defineConfig, devices } from "@playwright/test";

const channel = process.env.CI ? undefined : "chrome";
const PORT = Number(process.env.E2E_PORT ?? 3100);

/**
 * Runs the app in local mode with its own throwaway database. Blank keys override .env.local, so a
 * test run can't spend money or reach a real account. Next.js allows one dev server per folder:
 * stop `npm run dev` first.
 */
export default defineConfig({
  testDir: "e2e",
  workers: 1, // local mode has a single built-in learner, so tests can't run side by side
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel, // installed Chrome locally, Playwright Chromium in CI
    permissions: ["microphone"],
    trace: "retain-on-failure",
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 }, channel } },
  ],
  webServer: {
    command: `node -e "require('node:fs').rmSync('.data/e2e',{recursive:true,force:true})" && npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/sources`,
    reuseExistingServer: false,
    env: {
      RUMO_DATA_DIR: ".data/e2e",
      DATABASE_URL: "", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "", GOOGLE_GENERATIVE_AI_API_KEY: "",
      AZURE_SPEECH_KEY: "", AZURE_SPEECH_REGION: "",
    },
  },
});
