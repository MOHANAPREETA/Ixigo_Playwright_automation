class PopupHandler {
    constructor(page) {
        this.page = page;

        // =====================================================
        // Promotional iframe popup
        // =====================================================

        this.popupFrame = page.locator(
            '#wiz-iframe-intent'
        );

        this.iframeCloseButton = page
            .frameLocator('#wiz-iframe-intent')
            .getByRole('button', {
                name: '×',
                exact: true
            });

        // =====================================================
        // "Not sure about your travel dates?" popup
        // =====================================================

        /*
         * Scope the Not now button to the dialog so that
         * another button with the same text is not selected.
         */
        this.travelDatesDialog = page
            .getByRole('dialog')
            .filter({
                has: page.getByText(
                    'Not sure about your travel dates?',
                    {
                        exact: true
                    }
                )
            });

        this.notNowButton =
            this.travelDatesDialog.getByRole(
                'button',
                {
                    name: 'Not now',
                    exact: true
                }
            );

        // =====================================================
        // Promotional popup displayed directly on the page
        // =====================================================

        this.mainPromotionalPopup = page
            .locator('body')
            .filter({
                hasText:
                    /FESTIVE FARES|FESTIVE SAVINGS|Up to 20% Off/i
            });

        /*
         * Possible close-button selectors used by
         * promotional dialogs.
         *
         * The locator intentionally excludes:
         * - Book Now
         * - Not now
         * - Save Passenger
         * - Other normal action buttons
         */
        this.mainPopupCloseButton = page
            .locator(
                [
                    'button[aria-label="Close"]',
                    'button[aria-label="close"]',
                    '[role="button"][aria-label="Close"]',
                    '[role="button"][aria-label="close"]',
                    '[role="dialog"] button:has-text("×")',
                    '[role="dialog"] button:has-text("✕")',
                    '#portal-root button:has-text("×")',
                    '#portal-root button:has-text("✕")',
                    '[class*="modal"] button:has-text("×")',
                    '[class*="popup"] button:has-text("×")'
                ].join(', ')
            )
            .first();

        this.handlersRegistered = false;
    }

    // =========================================================
    // Helper: safely check locator visibility
    // =========================================================

    async isVisible(
        locator,
        timeout = 1000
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

    // =========================================================
    // Register all automatic popup handlers
    // =========================================================

    async registerHandlers() {
        if (this.handlersRegistered) {
            return;
        }

        this.handlersRegistered = true;

        this.registerUnexpectedTabHandler();

        await this.registerIframePopupHandler();

        await this.registerTravelDatesPopupHandler();

        await this.registerMainPagePopupHandler();
    }

    // =========================================================
    // Close unwanted browser tabs such as Visa2Fly
    // =========================================================

    registerUnexpectedTabHandler() {
        this.page.on(
            'popup',
            async popupPage => {
                try {
                    await popupPage
                        .waitForLoadState(
                            'domcontentloaded',
                            {
                                timeout: 5000
                            }
                        )
                        .catch(() => {});

                    const popupUrl =
                        popupPage.url();

                    console.log(
                        `New browser tab detected: ` +
                        `${popupUrl}`
                    );

                    const isAllowedIxigoPage =
                        popupUrl.includes(
                            'ixigo.com'
                        ) &&
                        !popupUrl.includes(
                            'visa2fly'
                        );

                    if (!isAllowedIxigoPage) {
                        console.log(
                            'Closing unexpected ' +
                            'promotional tab.'
                        );

                        await popupPage.close();
                    }
                } catch {
                    console.log(
                        'Popup tab disappeared or was ' +
                        'closed before it could be handled.'
                    );
                }
            }
        );
    }

    // =========================================================
    // Automatically close iframe popup
    // =========================================================

    async registerIframePopupHandler() {
        try {
            await this.page.addLocatorHandler(
                this.popupFrame,
                async () => {
                    try {
                        const visible =
                            await this.isVisible(
                                this.iframeCloseButton,
                                1000
                            );

                        if (!visible) {
                            return;
                        }

                        await this
                            .iframeCloseButton
                            .click({
                                timeout: 3000
                            });

                        console.log(
                            'Promotional iframe ' +
                            'popup closed.'
                        );
                    } catch {
                        console.log(
                            'Iframe popup disappeared ' +
                            'before it could be closed.'
                        );
                    }
                }
            );
        } catch (error) {
            console.log(
                'Iframe popup handler could not ' +
                `be registered: ${error.message}`
            );
        }
    }

    // =========================================================
    // Automatically handle travel-dates popup
    // =========================================================

    async registerTravelDatesPopupHandler() {
        try {
            /*
             * Register the handler on the exact button.
             * When the button becomes visible and blocks an
             * action, Playwright clicks Not now automatically.
             */
            await this.page.addLocatorHandler(
                this.notNowButton,
                async () => {
                    try {
                        const visible =
                            await this.isVisible(
                                this.notNowButton,
                                1000
                            );

                        if (!visible) {
                            return;
                        }

                        await this.notNowButton.click({
                            timeout: 5000
                        });

                        await this.notNowButton
                            .waitFor({
                                state: 'hidden',
                                timeout: 5000
                            })
                            .catch(() => {});

                        console.log(
                            'Travel-dates popup closed ' +
                            'using Not now.'
                        );
                    } catch {
                        console.log(
                            'Travel-dates popup disappeared ' +
                            'before it could be handled.'
                        );
                    }
                }
            );
        } catch (error) {
            console.log(
                'Travel-dates popup handler could not ' +
                `be registered: ${error.message}`
            );
        }
    }

    // =========================================================
    // Automatically close promotional popup on main page
    // =========================================================

    async registerMainPagePopupHandler() {
        try {
            await this.page.addLocatorHandler(
                this.mainPopupCloseButton,
                async () => {
                    try {
                        const visible =
                            await this.isVisible(
                                this.mainPopupCloseButton,
                                1000
                            );

                        if (!visible) {
                            return;
                        }

                        await this
                            .mainPopupCloseButton
                            .click({
                                timeout: 3000
                            });

                        console.log(
                            'Main promotional popup closed.'
                        );
                    } catch {
                        console.log(
                            'Main promotional popup ' +
                            'disappeared before closing.'
                        );
                    }
                }
            );
        } catch (error) {
            console.log(
                'Main popup handler could not ' +
                `be registered: ${error.message}`
            );
        }
    }

    // =========================================================
    // Manually close all currently visible popups
    // =========================================================

    async closePopupIfVisible() {
        /*
         * Handle the blocking Not now popup first.
         * This popup can prevent access to other elements.
         */
        await this
            .closeTravelDatesPopupIfVisible();

        await this
            .closeIframePopupIfVisible();

        await this
            .closeMainPopupIfVisible();
    }

    // =========================================================
    // Close "Not sure about your travel dates?" popup
    // =========================================================

    async closeTravelDatesPopupIfVisible() {
        const buttonVisible =
            await this.isVisible(
                this.notNowButton,
                2000
            );

        if (!buttonVisible) {
            return false;
        }

        try {
            await this.notNowButton.click({
                timeout: 5000
            });

            await this.notNowButton
                .waitFor({
                    state: 'hidden',
                    timeout: 5000
                })
                .catch(() => {});

            console.log(
                'Visible travel-dates popup closed ' +
                'using Not now.'
            );

            return true;
        } catch (error) {
            console.log(
                'Unable to close travel-dates popup: ' +
                error.message
            );

            return false;
        }
    }

    // =========================================================
    // Close iframe popup if visible
    // =========================================================

    async closeIframePopupIfVisible() {
        const frameVisible =
            await this.isVisible(
                this.popupFrame,
                1000
            );

        if (!frameVisible) {
            return false;
        }

        const closeButtonVisible =
            await this.isVisible(
                this.iframeCloseButton,
                1000
            );

        if (!closeButtonVisible) {
            return false;
        }

        try {
            await this.iframeCloseButton.click({
                timeout: 3000
            });

            console.log(
                'Visible iframe popup closed.'
            );

            return true;
        } catch (error) {
            console.log(
                'Unable to close visible ' +
                `iframe popup: ${error.message}`
            );

            return false;
        }
    }

    // =========================================================
    // Close main-page promotional popup if visible
    // =========================================================

    async closeMainPopupIfVisible() {
        const closeButtonVisible =
            await this.isVisible(
                this.mainPopupCloseButton,
                1000
            );

        if (!closeButtonVisible) {
            return false;
        }

        try {
            await this
                .mainPopupCloseButton
                .click({
                    timeout: 3000
                });

            console.log(
                'Visible main promotional popup closed.'
            );

            return true;
        } catch (error) {
            console.log(
                'Unable to close visible main ' +
                `promotional popup: ${error.message}`
            );

            return false;
        }
    }

    // =========================================================
    // Wait briefly and handle late-loading popups
    // =========================================================

    async waitAndClosePopup(
        timeout = 3000
    ) {
        await this.page.waitForTimeout(
            timeout
        );

        await this.closePopupIfVisible();
    }
}

module.exports = { PopupHandler };