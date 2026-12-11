const { expect } = require('@playwright/test');

class TrainPage {
    constructor(page) {
        this.page = page;

        // ==================================================
        // Login locators
        // ==================================================

        this.loginButton = page
            .getByRole('button', {
                name: /log in|sign up/i
            })
            .first();

        this.mobileNumberInput =
            page.getByPlaceholder(
                'Enter Mobile Number'
            );

        this.continueButton =
            page.getByRole('button', {
                name: 'Continue',
                exact: true
            });

        this.otpPanel = page
            .getByText(
                /Verify Your Mobile Number/i
            )
            .first();

        // ==================================================
        // Train-search locators
        // ==================================================

        this.bestAvailableOption =
            page.getByText(
                'Best Available',
                {
                    exact: true
                }
            );

        this.firstAvailableTrain = page
            .locator(
                'div.pt-15.px-15.pb-0 > div'
            )
            .first();

        this.firstBookButton = page
            .locator(
                'button, [role="button"], span'
            )
            .filter({
                hasText: /^\s*Book\s*$/i
            })
            .first();

        // ==================================================
        // Passenger locators
        // ==================================================

        this.addPassengerButton = page
            .getByRole('button', {
                name: /Add New Passengers?/i
            })
            .first();

        /*
         * Select only the dialog containing the
         * Add New Passenger heading.
         *
         * This prevents Playwright strict-mode
         * violations when another empty dialog
         * exists in the DOM.
         */
        this.passengerDialog =
            page.getByRole('dialog').filter({
                has: page.getByRole('heading', {
                    name: 'Add New Passenger',
                    exact: true
                })
            });

        this.passengerDialogTitle =
            this.passengerDialog.getByRole(
                'heading',
                {
                    name: 'Add New Passenger',
                    exact: true
                }
            );

        this.fullNameInput =
            this.passengerDialog.getByRole(
                'textbox',
                {
                    name:
                        'Full name as per Govt. ID',
                    exact: true
                }
            );

        this.ageInput =
            this.passengerDialog.getByRole(
                'spinbutton',
                {
                    name: 'Age',
                    exact: true
                }
            );

        this.berthPreferenceButton =
            this.passengerDialog.getByRole(
                'button',
                {
                    name: 'No Preference',
                    exact: true
                }
            );

        this.nationalityInput =
            this.passengerDialog.getByRole(
                'textbox',
                {
                    name: 'Nationality',
                    exact: true
                }
            );

        this.savePassengerButton =
            this.passengerDialog.getByRole(
                'button',
                {
                    name: 'Save Passenger',
                    exact: true
                }
            );

        // ==================================================
        // Payment locators
        // ==================================================

        this.proceedToPayButton =
            page.getByRole('button', {
                name: /Proceed to Pay/i
            });

        this.noButton =
            page.getByRole('button', {
                name: 'No',
                exact: true
            });

        this.fareSummary =
            page.getByText(
                'Fare Summary',
                {
                    exact: true
                }
            );

        // ==================================================
        // Order-food locators
        // ==================================================

        this.trainTab = page
            .locator(
                'a[href="/trains"]:visible'
            )
            .filter({
                hasText: /^Trains$/
            })
            .last();

        this.orderFoodIcon = page
            .getByText(
                /Order Food.*Train/i
            )
            .first();
    }

    // ==================================================
    // Helper methods
    // ==================================================

    escapeRegex(value) {
        return String(value).replace(
            /[.*+?^${}()|[\]\\]/g,
            '\\$&'
        );
    }

    async isVisible(
        locator,
        timeout = 2000
    ) {
        try {
            await locator.waitFor({
                state: 'visible',
                timeout
            });

            return true;
        } catch {
            return false;
        }
    }

    // ==================================================
    // Home page
    // ==================================================

    async openHomePage() {
        await this.page.goto('/', {
            waitUntil: 'domcontentloaded'
        });

        await expect(
            this.page
        ).toHaveURL(
            /ixigo\.com/i,
            {
                timeout: 30_000
            }
        );
    }

    // ==================================================
    // Login methods
    // ==================================================

    async enterMobileNumber(
        mobileNumber
    ) {
        if (!mobileNumber) {
            throw new Error(
                'Mobile number is missing from Excel.'
            );
        }

        await expect(
            this.loginButton
        ).toBeVisible({
            timeout: 30_000
        });

        await this.loginButton.click();

        await expect(
            this.mobileNumberInput
        ).toBeVisible({
            timeout: 15_000
        });

        await this.mobileNumberInput.fill(
            String(mobileNumber)
        );

        await expect(
            this.continueButton
        ).toBeEnabled({
            timeout: 10_000
        });

        await this.continueButton.click();

        await expect(
            this.otpPanel
        ).toBeVisible({
            timeout: 15_000
        });
    }

    async completeManualOtpLogin() {
        /*
         * Enter OTP manually and click Resume
         * in the Playwright Inspector.
         */
        await this.page.pause();

        await expect(
            this.otpPanel
        ).toBeHidden({
            timeout: 60_000
        });

        await expect(
            this.page
        ).toHaveURL(
            /ixigo\.com/i,
            {
                timeout: 30_000
            }
        );
    }

    async login(mobileNumber) {
        await this.enterMobileNumber(
            mobileNumber
        );

        await this.completeManualOtpLogin();
    }

    // ==================================================
    // Train-search methods
    // ==================================================

    buildTrainSearchPath(
        fromCode,
        toCode,
        journeyDate
    ) {
        if (
            !fromCode ||
            !toCode ||
            !journeyDate
        ) {
            throw new Error(
                'fromCode, toCode and ' +
                'journeyDate are required.'
            );
        }

        return (
            `/trains/search-pwa/from/` +
            `${fromCode}/to/${toCode}/` +
            `${journeyDate}`
        );
    }

    async verifyTrainSearchResponse(
        searchData
    ) {
        const searchPath =
            this.buildTrainSearchPath(
                searchData.fromCode,
                searchData.toCode,
                searchData.journeyDate
            );

        const response =
            await this.page
                .context()
                .request
                .get(searchPath);

        expect(
            response.ok(),
            `GET ${searchPath} returned ` +
            `status ${response.status()}`
        ).toBeTruthy();

        console.log(
            `Train search API response: ` +
            `${response.status()}`
        );

        return response;
    }

    async openTrainSearchResults(
        searchData
    ) {
        const searchPath =
            this.buildTrainSearchPath(
                searchData.fromCode,
                searchData.toCode,
                searchData.journeyDate
            );

        console.log(
            `Opening train results page: ` +
            `${searchPath}`
        );

        await this.page.goto(
            searchPath,
            {
                waitUntil:
                    'domcontentloaded'
            }
        );

        await expect(
            this.page
        ).toHaveURL(
            new RegExp(
                `/from/${this.escapeRegex(
                    searchData.fromCode
                )}` +
                `/to/${this.escapeRegex(
                    searchData.toCode
                )}/`,
                'i'
            ),
            {
                timeout: 30_000
            }
        );
    }

    async searchTrain(searchData) {
        await this.verifyTrainSearchResponse(
            searchData
        );

        await this.openTrainSearchResults(
            searchData
        );
    }

    // ==================================================
    // Train-selection methods
    // ==================================================

    async selectTrainAndClass(
        travelClass,
        popupHandler
    ) {
        if (!travelClass) {
            throw new Error(
                'Travel class is missing from Excel.'
            );
        }

        if (popupHandler) {
            await popupHandler
                .closePopupIfVisible();
        }

        await expect(
            this.bestAvailableOption
        ).toBeVisible({
            timeout: 30_000
        });

        await this.bestAvailableOption.click();

        if (popupHandler) {
            await popupHandler
                .closePopupIfVisible();
        }

        await expect(
            this.firstAvailableTrain
        ).toBeVisible({
            timeout: 30_000
        });

        await this.firstAvailableTrain.click();

        const classOption = this.page
            .getByText(
                String(travelClass),
                {
                    exact: true
                }
            )
            .first();

        await expect(
            classOption
        ).toBeVisible({
            timeout: 30_000
        });

        await classOption.click();

        if (popupHandler) {
            await popupHandler
                .closePopupIfVisible();
        }

        await expect(
            this.firstBookButton
        ).toBeVisible({
            timeout: 30_000
        });

        await this.firstBookButton
            .scrollIntoViewIfNeeded();

        if (popupHandler) {
            await popupHandler
                .closePopupIfVisible();
        }

        await this.firstBookButton.click({
            timeout: 15_000
        });

        await this.page.waitForURL(
            /passenger-details/i,
            {
                timeout: 30_000
            }
        );
    }

    // ==================================================
    // Saved Passengers dialog
    // ==================================================

    async closePortalDialogIfVisible() {
        const title =
            this.page.getByText(
                'Saved Passengers',
                {
                    exact: true
                }
            );

        if (
            !await this.isVisible(
                title,
                10_000
            )
        ) {
            console.log(
                'Saved Passengers dialog ' +
                'was not displayed.'
            );

            return;
        }

        const dialog = title.locator(
            'xpath=ancestor::*' +
            '[@role="dialog" or .//button][1]'
        );

        let closeButton =
            dialog.locator(
                'button[aria-label="Close"], ' +
                'button[aria-label="close"]'
            ).first();

        if (
            !await this.isVisible(
                closeButton,
                2000
            )
        ) {
            closeButton = dialog
                .locator('button')
                .last();
        }

        await expect(
            closeButton
        ).toBeVisible({
            timeout: 5000
        });

        await closeButton.click();

        await expect(
            title
        ).toBeHidden({
            timeout: 10_000
        });

        console.log(
            'Saved Passengers dialog closed.'
        );
    }

    // ==================================================
    // Passenger methods
    // ==================================================

    async selectGender(gender) {
        if (!gender) {
            throw new Error(
                'Passenger gender is missing.'
            );
        }

        const genderRadio =
            this.passengerDialog.getByRole(
                'radio',
                {
                    name:
                        String(gender).trim(),
                    exact: true
                }
            );

        await expect(
            genderRadio
        ).toBeVisible({
            timeout: 15_000
        });

        await genderRadio.check();

        await expect(
            genderRadio
        ).toBeChecked();
    }

    async selectBerthPreference(
        berthPreference
    ) {
        if (!berthPreference) {
            console.log(
                'Berth preference is blank. ' +
                'Keeping default value.'
            );

            return;
        }

        const preference =
            String(
                berthPreference
            ).trim();

        await expect(
            this.berthPreferenceButton
        ).toBeVisible({
            timeout: 15_000
        });

        const currentPreference =
            (
                await this
                    .berthPreferenceButton
                    .innerText()
            ).trim();

        if (
            currentPreference
                .toLowerCase() ===
            preference.toLowerCase()
        ) {
            return;
        }

        await this
            .berthPreferenceButton
            .click();

        let option =
            this.page.getByRole(
                'option',
                {
                    name: preference,
                    exact: true
                }
            );

        if (
            !await this.isVisible(
                option,
                3000
            )
        ) {
            option = this.page
                .getByText(
                    preference,
                    {
                        exact: true
                    }
                )
                .last();
        }

        await expect(
            option
        ).toBeVisible({
            timeout: 15_000
        });

        await option.click();
    }

    async selectNationality(
        nationality
    ) {
        if (!nationality) {
            console.log(
                'Nationality is blank. ' +
                'Keeping default value.'
            );

            return;
        }

        const countryName =
            String(nationality).trim();

        await expect(
            this.nationalityInput
        ).toBeVisible({
            timeout: 15_000
        });

        const currentCountry =
            (
                await this
                    .nationalityInput
                    .inputValue()
            ).trim();

        /*
         * The form defaults to India.
         * Do not reopen the dropdown when
         * the required country is already selected.
         */
        if (
            currentCountry
                .toLowerCase() ===
            countryName.toLowerCase()
        ) {
            console.log(
                `Nationality already selected: ` +
                `${currentCountry}`
            );

            return;
        }

        await this.nationalityInput.click();

        await this.nationalityInput.fill(
            countryName
        );

        let countryOption =
            this.page.getByRole(
                'option',
                {
                    name: countryName,
                    exact: true
                }
            );

        if (
            !await this.isVisible(
                countryOption,
                3000
            )
        ) {
            countryOption = this.page
                .getByText(
                    countryName,
                    {
                        exact: true
                    }
                )
                .last();
        }

        await expect(
            countryOption
        ).toBeVisible({
            timeout: 15_000
        });

        await countryOption.click();
    }

    async addPassenger(
        passengerData
    ) {
        if (!passengerData) {
            throw new Error(
                'Passenger data is required.'
            );
        }

        if (!passengerData.fullName) {
            throw new Error(
                'Passenger full name is required.'
            );
        }

        if (
            passengerData.age === undefined ||
            passengerData.age === null ||
            passengerData.age === ''
        ) {
            throw new Error(
                'Passenger age is required.'
            );
        }

        await expect(
            this.addPassengerButton
        ).toBeVisible({
            timeout: 30_000
        });

        await this.addPassengerButton
            .scrollIntoViewIfNeeded();

        await this.addPassengerButton.click();

        /*
         * This locator now matches only the dialog
         * containing the Add New Passenger heading.
         */
        await expect(
            this.passengerDialog
        ).toBeVisible({
            timeout: 30_000
        });

        await expect(
            this.passengerDialogTitle
        ).toBeVisible({
            timeout: 30_000
        });

        console.log(
            'Entering passenger full name.'
        );

        await expect(
            this.fullNameInput
        ).toBeVisible({
            timeout: 30_000
        });

        const expectedName =
            String(
                passengerData.fullName
            ).trim();

        await this.fullNameInput.fill(
            expectedName
        );

        await expect(
            this.fullNameInput
        ).toHaveValue(
            expectedName
        );

        console.log(
            'Entering passenger age.'
        );

        await expect(
            this.ageInput
        ).toBeVisible({
            timeout: 15_000
        });

        const expectedAge =
            String(
                passengerData.age
            ).trim();

        await this.ageInput.fill(
            expectedAge
        );

        await expect(
            this.ageInput
        ).toHaveValue(
            expectedAge
        );

        console.log(
            'Selecting passenger gender.'
        );

        await this.selectGender(
            passengerData.gender
        );

        console.log(
            'Selecting berth preference.'
        );

        await this.selectBerthPreference(
            passengerData.berthPreference
        );

        console.log(
            'Selecting nationality.'
        );

        await this.selectNationality(
            passengerData.nationality
        );

        await expect(
            this.savePassengerButton
        ).toBeVisible({
            timeout: 15_000
        });

        await expect(
            this.savePassengerButton
        ).toBeEnabled({
            timeout: 15_000
        });

        console.log(
            'Saving passenger details.'
        );

        await this.savePassengerButton.click();

        /*
         * Wait specifically for the Add New Passenger
         * heading to disappear.
         *
         * Do not use page.getByRole('dialog') because
         * Ixigo keeps another empty dialog in the DOM.
         */
        await expect(
            this.passengerDialogTitle
        ).toBeHidden({
            timeout: 30_000
        });

        console.log(
            'Passenger details saved successfully.'
        );
    }

    // ==================================================
    // Payment methods
    // ==================================================

    async proceedToPayment() {
        await expect(
            this.proceedToPayButton
        ).toBeVisible({
            timeout: 30_000
        });

        await expect(
            this.proceedToPayButton
        ).toBeEnabled({
            timeout: 15_000
        });

        await this.proceedToPayButton
            .scrollIntoViewIfNeeded();

        await this.proceedToPayButton.click();

        /*
         * A confirmation popup may display
         * a No button.
         */
        if (
            await this.isVisible(
                this.noButton,
                10_000
            )
        ) {
            await this.noButton.click();
        }

        await expect(
            this.fareSummary
        ).toBeVisible({
            timeout: 30_000
        });

        console.log(
            'Reached the payment stage. ' +
            'No real payment was completed.'
        );
    }

    // ==================================================
    // Combined booking method
    // ==================================================

    async bookTrain(
        bookingData,
        popupHandler
    ) {
        await this.selectTrainAndClass(
            bookingData.travelClass,
            popupHandler
        );

        await this
            .closePortalDialogIfVisible();

        await this.addPassenger({
            fullName:
                bookingData.fullName,

            age:
                bookingData.age,

            gender:
                bookingData.gender,

            berthPreference:
                bookingData.berthPreference,

            nationality:
                bookingData.nationality
        });

        await this.proceedToPayment();
    }

    // ==================================================
    // Invalid PNR test
    // ==================================================

    async orderFood(
        invalidPnr = '4554510924'
    ) {
        await expect(
            this.trainTab
        ).toBeVisible({
            timeout: 15_000
        });

        await Promise.all([
            this.page.waitForURL(
                /\/trains(?:\/|$)/,
                {
                    timeout: 30_000
                }
            ),

            this.trainTab.click()
        ]);

        await expect(
            this.orderFoodIcon
        ).toBeVisible({
            timeout: 30_000
        });

        const [foodPage] =
            await Promise.all([
                this.page
                    .context()
                    .waitForEvent('page'),

                this.orderFoodIcon.click()
            ]);

        await foodPage.waitForLoadState(
            'domcontentloaded'
        );

        await expect(
            foodPage
        ).toHaveURL(
            /order-food-in-train/i,
            {
                timeout: 30_000
            }
        );

        const pnrBox =
            foodPage.getByPlaceholder(
                'Enter your 10 digit PNR No.'
            );

        await expect(
            pnrBox
        ).toBeVisible({
            timeout: 30_000
        });

        await expect(
            pnrBox
        ).toBeEditable();

        await pnrBox.fill(
            String(invalidPnr)
        );

        await expect(
            pnrBox
        ).toHaveValue(
            String(invalidPnr)
        );

        const submitButton =
            foodPage
                .getByRole('button', {
                    name:
                        /submit|search|check|order food/i
                })
                .first();

        if (
            await this.isVisible(
                submitButton,
                3000
            )
        ) {
            await submitButton.click();
        }

        const errorMessage =
            foodPage
                .getByText(
                    /unable|invalid|not found|incorrect/i
                )
                .first();

        await expect(
            errorMessage
        ).toBeVisible({
            timeout: 30_000
        });

        console.log(
            'Invalid PNR error displayed successfully.'
        );

        const okayButton =
            foodPage
                .getByRole('button', {
                    name: /okay/i
                })
                .first();


        if (
            await this.isVisible(
                okayButton,
                3000
            )
        ) {
            await okayButton.click();
        }


        await foodPage.close();
    }
}

module.exports = { TrainPage };