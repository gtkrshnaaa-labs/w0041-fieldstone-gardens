const path = require('node:path');
const { defineConfig, devices } = require('@playwright/test');
const launchOptions = process.env.PLAYWRIGHT_EXECUTABLE_PATH
  ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH }
  : {};
module.exports = defineConfig({
  testDir: path.join(__dirname, 'e2e'),
  outputDir: path.join(__dirname, 'test-results'),
  timeout: 30000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4350', trace: 'retain-on-failure',
    screenshot: 'only-on-failure', video: 'off', launchOptions,
  },
  webServer: {
    command: 'python3 -m http.server 4350 --bind 127.0.0.1',
    cwd: path.resolve(__dirname, '..'), url: 'http://127.0.0.1:4350',
    reuseExistingServer: true, timeout: 15000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions } }],
});
