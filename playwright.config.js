// @ts-check
import { defineConfig, devices } from '@playwright/test';


/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({

   timeout: 120000,
 
  expect: {
    timeout: 15000,
  },
 
  workers: 1,
  retries: 0,
 
   reporter: [
    ['list'],
    ['allure-playwright']
  ],
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
 
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: 'https://www.ixigo.com',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on',
    headless: false,
    screenshot: 'on',
     ignoreHTTPSErrors: true,
  },

  projects: [
  

    {
      name: 'chrome',
      use: { ...devices['Desktop Chrome'] },
    },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    
  ],

});

