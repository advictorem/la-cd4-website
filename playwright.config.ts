import { defineConfig } from "@playwright/test";

// BASE_URL lets the same suite run against the deployed Vercel preview.
const baseURL = process.env.BASE_URL || "http://localhost:3100";
export const testEnv = "RESEND_API_KEY=test-key RESEND_API_URL=http://127.0.0.1:3199/emails FORMS_TO=test-inbox@example.com FORMS_RATE_LIMIT=1000";
export default defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/global-setup.ts",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: "test-results/results.json" }]],
  use: { baseURL, channel: process.env.PW_CHANNEL || undefined, storageState: process.env.VERCEL_SHARE_URL ? "test-results/.auth.json" : undefined },
  // Local runs use a stand-in for the Resend email API (tests/mock-resend.mjs), so form tests never send real email.
  webServer: process.env.BASE_URL ? undefined : [
    { command: "node tests/mock-resend.mjs", url: "http://127.0.0.1:3199/health", reuseExistingServer: true },
    { command: `npm run build && PORT=3100 ${testEnv} npm run start`, url: "http://localhost:3100", reuseExistingServer: true, timeout: 180_000 },
  ],
});
