import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import type { CatalogFont } from '../../src/shared/types.js';

const appId = 'astro-font-devtools';

// The provider toggles only appear when the catalog has more than one provider
const catalog: Array<CatalogFont> = [
	{
		category: 'sans-serif',
		family: 'Inter',
		italic: true,
		popularity: 1,
		providers: ['google', 'fontsource'],
		scripts: ['latin'],
		variable: true,
		weights: [400, 700],
	},
	{
		category: 'sans-serif',
		family: 'Roboto',
		italic: false,
		popularity: 2,
		providers: ['fontsource'],
		scripts: ['latin'],
		variable: false,
		weights: [400],
	},
];

test('opens the toolbar app and renders the mocked font catalog', async ({ page }) => {
	await page.route('**/__astro-font-devtools/catalog', (route) => route.fulfill({ json: catalog }));

	await page.goto('/');

	await page.locator(`button[data-app-id="${appId}"]`).click();

	await expect(page.locator('astro-dev-toolbar-button[data-provider="google"]')).toBeVisible();
	await expect(page.locator('astro-dev-toolbar-button[data-provider="fontsource"]')).toBeVisible();
	await expect(page.getByText('Loading fonts...')).toHaveCount(0);
});

test('keeps the panel as it was when another tab opens the site', async ({ context, page }) => {
	await context.route('**/__astro-font-devtools/catalog', (route) =>
		route.fulfill({ json: catalog }),
	);

	await page.goto('/');
	await page.locator(`button[data-app-id="${appId}"]`).click();
	await expect(page.getByText('Loading fonts...')).toHaveCount(0);

	const fontInput = page
		.locator('font-target-row')
		.first()
		.getByRole('combobox', { name: 'Font family' });

	await fontInput.fill('Rob');

	const otherPage = await context.newPage();

	await otherPage.goto('/');
	await otherPage.locator(`button[data-app-id="${appId}"]`).click();
	await expect(otherPage.locator('font-target-row').first()).toBeVisible();

	await expect(fontInput).toHaveValue('Rob');
});

async function openWithSlowInter(page: Page) {
	const { promise: interHeld, resolve: releaseInter } = Promise.withResolvers<undefined>();

	await page.route('**/__astro-font-devtools/catalog', (route) => route.fulfill({ json: catalog }));
	await page.route('**/__astro-font-devtools/resolve?*', async (route) => {
		const family = new URL(route.request().url()).searchParams.get('family') ?? '';

		if (family === 'Inter') await interHeld;

		await route.fulfill({ body: `/* faces: ${family} */`, contentType: 'text/css' });
	});

	await page.goto('/');
	await page.locator(`button[data-app-id="${appId}"]`).click();
	await expect(page.getByText('Loading fonts...')).toHaveCount(0);

	const row = page.locator('font-target-row').nth(1);

	async function pickFont(family: string) {
		await row.getByRole('combobox', { name: 'Font family' }).fill(family);
		await page.getByRole('option', { name: family }).click();
	}

	async function deliverInter() {
		const pendingResponse = page.waitForResponse((candidate) =>
			candidate.url().includes('family=Inter'),
		);

		releaseInter(undefined);

		const response = await pendingResponse;

		await response.finished();
		// Give the page time to apply the font, or a test that expects no change would pass too early
		await page.evaluate(
			() =>
				new Promise((resolve) => {
					requestAnimationFrame(() => requestAnimationFrame(resolve));
				}),
		);
	}

	return { deliverInter, pickFont, row };
}

test('keeps the latest font when an earlier one loads last', async ({ page }) => {
	const { deliverInter, pickFont } = await openWithSlowInter(page);

	// Playwright's `toContainText` always sees a `<style>` element as empty
	function expectAppliedFont() {
		return expect.poll(() => page.locator('style[data-font-devtools]').textContent());
	}

	await pickFont('Inter');
	await pickFont('Roboto');
	await expectAppliedFont().toContain('faces: Roboto');

	await deliverInter();

	await expectAppliedFont().toContain('faces: Roboto');
});

test('applies nothing when its row is removed while the font loads', async ({ page }) => {
	const { deliverInter, pickFont, row } = await openWithSlowInter(page);

	await pickFont('Inter');
	await row.getByRole('button', { name: 'Remove this row' }).click();
	await deliverInter();

	await expect(page.locator('style[data-font-devtools]')).toHaveCount(0);
});
