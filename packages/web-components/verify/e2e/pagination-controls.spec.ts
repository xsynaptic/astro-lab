import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

const pageLabels = { long: 'Page 3, with a much longer label', one: 'Page 1', two: 'Page 2' };

function getControls(page: Page, testId = 'pages') {
	const host = page.getByTestId(testId);

	return {
		go: host.getByRole('button', { name: 'Go' }),
		host,
		select: host.getByRole('combobox'),
	};
}

async function openPage(page: Page, path = '/pagination/1/') {
	await page.goto(path);
	await expect(getControls(page).select).toBeVisible();
	await page.evaluate(() => {
		Object.assign(globalThis, { isOriginalDocument: true });
		document.addEventListener('astro:before-preparation', () => {
			Object.assign(globalThis, { hasStartedNavigation: true });
		});
	});
}

// `selectOption` sends no pointer events, so the press is sent separately
async function pickWithPointer(page: Page, label: string) {
	const { select } = getControls(page);

	await select.dispatchEvent('pointerdown');
	await select.selectOption({ label });
}

// The address changes before the new page is swapped in, so this waits for the heading instead
async function expectPage(page: Page, pageNumber: number) {
	await expect(
		page.getByRole('heading', { name: `List, page ${String(pageNumber)}` }),
	).toBeAttached();
}

// The next page takes a moment to arrive, so checking the current page would miss a navigation that had just started
function hasStartedNavigation(page: Page) {
	return page.evaluate(() => Object.hasOwn(globalThis, 'hasStartedNavigation'));
}

function isOriginalDocument(page: Page) {
	return page.evaluate(() => Object.hasOwn(globalThis, 'isOriginalDocument'));
}

function getTargetTop(page: Page) {
	return page
		.locator('[data-pagination-target]')
		.evaluate((element) => Math.abs(Math.round(element.getBoundingClientRect().top)));
}

async function expectAtTarget(page: Page) {
	await expect.poll(() => getTargetTop(page)).toBe(0);
}

function getSelectWidth(page: Page) {
	return getControls(page).select.evaluate((element) => element.getBoundingClientRect().width);
}

test('a pointer pick swaps the page in and scrolls to the list, and again after a swap', async ({
	page,
}) => {
	await openPage(page);

	const { host, select } = getControls(page);

	await expect(host.locator('[data-pagination-fallback]')).toBeHidden();
	await select.click();
	await select.getByRole('option', { name: pageLabels.two }).click();
	await expectPage(page, 2);
	await expectAtTarget(page);

	await pickWithPointer(page, pageLabels.long);
	await expectPage(page, 3);
	await expectAtTarget(page);

	expect(await isOriginalDocument(page)).toBe(true);
});

test('Go stays hidden while a pointer pick loads', async ({ page }) => {
	const { promise: released, resolve: release } = Promise.withResolvers<true>();

	await page.route('**/pagination/2/', async (route) => {
		await released;
		await route.continue();
	});
	await openPage(page);

	await pickWithPointer(page, pageLabels.two);
	expect(await hasStartedNavigation(page)).toBe(true);
	await expect(getControls(page).go).toBeHidden();

	release(true);
	await expectPage(page, 2);
});

for (const eventName of ['keydown', 'wheel']) {
	test(`a change after a pointer press and a ${eventName} waits for Go`, async ({ page }) => {
		await openPage(page);

		const { go, select } = getControls(page);

		await expect(go).toBeHidden();
		await select.dispatchEvent('pointerdown');
		await select.dispatchEvent(eventName);
		await select.selectOption({ label: pageLabels.two });

		await expect(go).toBeVisible();
		expect(await hasStartedNavigation(page)).toBe(false);

		await go.click();
		await expectPage(page, 2);
		await expectAtTarget(page);
	});
}

test.describe('on a coarse pointer', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { height: 851, width: 393 } });

	test('a pointer pick waits for Go', async ({ page }) => {
		await openPage(page);

		const { go } = getControls(page);

		await pickWithPointer(page, pageLabels.two);

		await expect(go).toBeVisible();
		expect(await hasStartedNavigation(page)).toBe(false);

		await go.click();
		await expectPage(page, 2);
	});
});

test('choosing the current page again puts Go away', async ({ page }) => {
	await openPage(page);

	const { go, select } = getControls(page);

	await select.selectOption({ label: pageLabels.two });
	await expect(go).toBeVisible();

	await select.selectOption({ label: pageLabels.one });
	await expect(go).toBeHidden();

	await select.selectOption({ label: pageLabels.two });
	await expect(go).toBeVisible();

	await pickWithPointer(page, pageLabels.one);
	await expect(go).toBeHidden();
});

test('a link inside the controls scrolls to the list, and one outside does not', async ({
	page,
}) => {
	await openPage(page);

	await getControls(page).host.getByRole('link', { name: 'Next' }).click();
	await expectPage(page, 2);
	await expectAtTarget(page);

	await openPage(page);

	await page.getByRole('link', { name: 'A link outside the controls' }).click();
	await expectPage(page, 2);
	expect(await getTargetTop(page)).toBeGreaterThan(0);
});

test('a placeholder never navigates, and a section on the same page is reached without a load', async ({
	page,
}) => {
	await openPage(page);

	const { host, select } = getControls(page, 'sections');

	await expect(select).toBeVisible();
	await host.locator('form').evaluate((form: HTMLFormElement) => {
		form.requestSubmit();
	});
	await expect(page).toHaveURL('/pagination/1/');

	await select.dispatchEvent('pointerdown');
	await select.selectOption({ label: 'End' });
	await expect(page).toHaveURL('/pagination/1/#end');

	await select.dispatchEvent('pointerdown');
	await select.selectOption({ label: 'End' });
	await expect(host.locator('a')).toHaveCount(1);

	expect(await hasStartedNavigation(page)).toBe(false);
});

test('picking a longer label leaves the select its width', async ({ page }) => {
	await openPage(page);

	const width = await getSelectWidth(page);

	await getControls(page).select.selectOption({ label: pageLabels.long });

	expect(await getSelectWidth(page)).toBe(width);
});

// Runs in both engines because Chromium restores the whole page on Back, while WebKit reloads it and refills the form
test(
	'without a router, a pick loads the page and Back shows the current one',
	{ tag: '@webkit' },
	async ({ page }) => {
		await openPage(page, '/pagination-no-router/1/');

		await pickWithPointer(page, pageLabels.two);
		await expectPage(page, 2);
		expect(await isOriginalDocument(page)).toBe(false);

		// `page.goBack()` hangs when Chromium restores the page from its back/forward cache
		await page.evaluate(() => {
			history.back();
		});
		await expectPage(page, 1);

		const { go, select } = getControls(page);

		await expect(select).toHaveValue('/pagination-no-router/1/');
		await expect(go).toBeHidden();
	},
);
