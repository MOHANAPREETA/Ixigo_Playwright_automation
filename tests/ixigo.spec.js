const path = require('path');
const { test, expect } = require('@playwright/test');

const { TrainPage } = require('../pages/TrainPage');
const { PopupHandler } = require('../utils/PopupHandler');
const { ExcelUtility } = require('../utils/ExcelUtility');

const DATA_FILE = path.join(
    __dirname,
    '../test-data/ixigo-test-data.xlsx'
);

const STORAGE_STATE_PATH = path.join(
    __dirname,
    '../state.json'
);

const SHEET_NAME = 'IxigoData';
const TEST_CASE_ID = 'IXIGO_001';

let data;

test.describe.serial('Ixigo train flow', () => {
    test.beforeAll(async () => {
        data = await ExcelUtility.getRowAsObject(
            DATA_FILE,
            SHEET_NAME,
            TEST_CASE_ID
        );

        if (!data) {
            throw new Error(
                `No Excel data found for test case: ${TEST_CASE_ID}`
            );
        }

        console.log(
            'Excel data successfully loaded:',
            data
        );
    });

    // Test 1: Login and save authenticated state
    test(
        'login and save authenticated state',
        async ({ browser }) => {
            test.setTimeout(180_000);

            const context =
                await browser.newContext();

            const page =
                await context.newPage();

            const trainPage =
                new TrainPage(page);

            const popupHandler =
                new PopupHandler(page);

            try {
                await popupHandler.registerHandlers();

                await trainPage.openHomePage();

                await popupHandler
                    .closePopupIfVisible();

                await trainPage.enterMobileNumber(
                    data.mobileNumber
                );

                await popupHandler
                    .closePopupIfVisible();

                /*
                 * Enter the OTP manually and click
                 * Resume in Playwright Inspector.
                 */
                await trainPage
                    .completeManualOtpLogin();

                await context.storageState({
                    path: STORAGE_STATE_PATH
                });

                console.log(
                    `Authenticated state saved at: ` +
                    `${STORAGE_STATE_PATH}`
                );
            } finally {
                await context.close();
            }
        }
    );

    // Test 2: Verify train-search response
    test(
        'open train search results and verify response',
        async ({ browser }) => {
            test.setTimeout(120_000);

            const context =
                await browser.newContext({
                    storageState:
                        STORAGE_STATE_PATH
                });

            const page =
                await context.newPage();

            const trainPage =
                new TrainPage(page);

            const popupHandler =
                new PopupHandler(page);

            try {
                await popupHandler.registerHandlers();

                const searchPath =
                    trainPage.buildTrainSearchPath(
                        data.fromCode,
                        data.toCode,
                        data.journeyDate
                    );

                const response =
                    await context.request.get(
                        searchPath
                    );

                expect(
                    response.ok(),
                    `GET ${searchPath} returned ` +
                    `status ${response.status()}`
                ).toBeTruthy();

                console.log(
                    `Train search response status: ` +
                    `${response.status()}`
                );

                await trainPage
                    .openTrainSearchResults(data);

                /*
                 * Handles the late-loading
                 * "Not sure about your travel dates?"
                 * popup by clicking "Not now".
                 */
                await popupHandler
                    .waitAndClosePopup(3000);

                /*
                 * Run one immediate check for any
                 * remaining iframe or promotional popup.
                 */
                await popupHandler
                    .closePopupIfVisible();

                await expect(page).toHaveURL(
                    new RegExp(
                        `/from/${data.fromCode}` +
                        `/to/${data.toCode}/`,
                        'i'
                    )
                );
            } finally {
                await context.close();
            }
        }
    );

    // Test 3: Select train and add passenger
    test(
        'select train and add passenger',
        async ({ browser }) => {
            test.setTimeout(180_000);

            const context =
                await browser.newContext({
                    storageState:
                        STORAGE_STATE_PATH
                });

            const page =
                await context.newPage();

            const trainPage =
                new TrainPage(page);

            const popupHandler =
                new PopupHandler(page);

            try {
                await popupHandler.registerHandlers();

                await trainPage
                    .openTrainSearchResults(data);

                /*
                 * Handles the late-loading
                 * "Not sure about your travel dates?"
                 * popup by clicking "Not now".
                 */
                await popupHandler
                    .waitAndClosePopup(3000);

                /*
                 * Run another immediate check for any
                 * remaining iframe or promotional popup.
                 */
                await popupHandler
                    .closePopupIfVisible();

                await trainPage
                    .selectTrainAndClass(
                        data.travelClass,
                        popupHandler
                    );

                await trainPage
                    .closePortalDialogIfVisible();

                await trainPage.addPassenger({
                    fullName:
                        data.fullName,

                    age:
                        data.age,

                    gender:
                        data.gender,

                    berthPreference:
                        data.berthPreference,

                    nationality:
                        data.nationality
                });

                /*
                 * This navigates only up to the
                 * payment page.
                 *
                 * No real transaction is completed.
                 */
                await trainPage
                    .proceedToPayment();
            } finally {
                await context.close();
            }
        }
    );

    // Test 4: Invalid PNR test
    test.only(
        'wrong PNR entry and ordering the food',
        async ({ browser }) => {
            test.setTimeout(120_000);

            const context =
                await browser.newContext({
                    storageState:
                        STORAGE_STATE_PATH
                });

            const page =
                await context.newPage();

            const trainPage =
                new TrainPage(page);

            try {
                await trainPage.openHomePage();

                await trainPage.orderFood(
                    data.invalidPnr ||
                    '4554510924'
                );
            } finally {
                await context.close();
            }
        }
    );
});