const { defineConfig } = require('@playwright/test');
 
module.exports = defineConfig({
  testDir: './tests',
 
  timeout: 120000,
 
  expect: {
    timeout: 15000,
  },
 
  fullyParallel: false,
  workers: 1,
  retries: 0,
 
  reporter: 'html',
 
  use: {
   
 
    browserName: 'chromium',
    channel: 'chrome',
 
    headless: false,
    trace: 'on',
    screenshot: 'on',
    video: 'retain-on-failure',
    ignoreHTTPSErrors: true,
  },
});