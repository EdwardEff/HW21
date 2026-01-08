import { test, expect } from '@playwright/test';

const serviceURL = 'http://localhost:3000';
// const backendURL = 'http://localhost:8080';
const loanCalcApi = '**/api/loan-calc*';

test('TL-21-1 default flow with mock', async ({ page }) => {
    const amountValue = '22.3';
    const amountResponse = { paymentAmountMonthly: amountValue };

    await page.route('**/api/loan-calc?amount=500&period=12', async route => {
        await route.fulfill({ json: amountResponse });
    });

    await page.goto(serviceURL);

    const monthlyPayment = page.getByTestId('ib-small-loan-calculator-field-monthlyPayment');
    await expect(monthlyPayment).toBeVisible();

    const textContent = await monthlyPayment.textContent();
    const monthlyValue = textContent?.replace('€', '').trim();

    expect(monthlyValue).toBe(amountValue);
});

test('TL-21-2 main flow', async ({ page }) => {
    await page.goto(serviceURL);

    await page.getByTestId('id-small-loan-calculator-field-apply').click();
    await page.getByTestId('login-popup-username-input').fill('usern');
    await page.getByTestId('login-popup-password-input').fill('pwd');
    await page.getByTestId('login-popup-continue-button').click();

    await page.getByTestId('final-page-continue-button').click();
    await page.getByTestId('final-page-success-ok-button').click();
});

test('TL-21-3 redirect flow', async ({ page }) => {
    await page.goto(serviceURL);

    await page.getByTestId('id-image-element-button-image-1').click();
    await expect(
        page.getByTestId('id-small-loan-calculator-field-apply')
    ).toBeInViewport();

    await page.getByTestId('id-image-element-button-image-2').click();
    await expect(
        page.getByTestId('id-small-loan-calculator-field-apply')
    ).toBeInViewport();
});

test('TL-21-4 mocked loan calc', async ({ page }) => {
    await page.route(loanCalcApi, async route => {
        await route.fulfill({
            status: 200,
            json: { paymentAmountMonthly: 144.33 }
        });
    });

    const firstRequest = page.waitForResponse(loanCalcApi);
    await page.goto(serviceURL);
    await firstRequest;

    const secondRequest = page.waitForResponse(loanCalcApi);
    await page.getByTestId('id-small-loan-calculator-field-amount').fill('1000');
    await secondRequest;

    const monthlyPayment = page.getByTestId('ib-small-loan-calculator-field-monthlyPayment');
    await expect(monthlyPayment).not.toHaveText('');
});

/**
 * NEGATIVE SCENARIOS
 */

test('TL-21-5 negative test (400 status code)', async ({ page }) => {
    await page.route(loanCalcApi, async route => {
        await route.fulfill({ status: 400 });
    });

    const responsePromise = page.waitForResponse(loanCalcApi);
    await page.goto(serviceURL);
    await responsePromise;

    const errorSpan = page.getByTestId('id-small-loan-calculator-field-error');
    await expect(errorSpan).toBeVisible();
});

test('TL-21-6 negative test (500 status code, no body)', async ({ page }) => {
    await page.route(loanCalcApi, async route => {
        await route.fulfill({ status: 500 });
    });

    const responsePromise = page.waitForResponse(loanCalcApi);
    await page.goto(serviceURL);
    await responsePromise;

    const errorSpan = page.getByTestId('id-small-loan-calculator-field-error');
    await expect(errorSpan).toBeVisible();
});

test('TL-21-7 negative test (200 status code, no body)', async ({ page }) => {
    await page.route(loanCalcApi, async route => {
        await route.fulfill({ status: 200 });
    });

    const responsePromise = page.waitForResponse(loanCalcApi);
    await page.goto(serviceURL);
    await responsePromise;

    const monthlyPayment = page.getByTestId(
        'ib-small-loan-calculator-field-monthlyPayment'
    );

    await expect(monthlyPayment).toBeVisible();
    await expect(monthlyPayment).toHaveText('undefined €');
});

test('TL-21-8 negative test (200 status code, wrong response body)', async ({ page }) => {
    await page.route(loanCalcApi, async route => {
        await route.fulfill({
            status: 200,
            json: { paymentAmount: 400 } // wrong key
        });
    });

    const responsePromise = page.waitForResponse(loanCalcApi);
    await page.goto(serviceURL);
    await responsePromise;

    const monthlyPayment = page.getByTestId(
        'ib-small-loan-calculator-field-monthlyPayment'
    );

    await expect(monthlyPayment).toBeVisible();
    await expect(monthlyPayment).toHaveText('undefined €');
});