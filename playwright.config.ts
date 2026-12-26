import { defineConfig, devices } from '@playwright/test'

// E2E smoke test. Butuh app jalan (`make e2e-stack` atau `pnpm dev` dengan FMS_API_URL, simulator, dan Demo Panel aktif).
export default defineConfig({
  testDir: './e2e',
  timeout: 180_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  outputDir: 'output/e2e',
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3300',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
    viewport: { width: 1600, height: 960 },
    launchOptions: { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] },
  },
})
