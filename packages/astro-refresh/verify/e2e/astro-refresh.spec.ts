import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

const refreshNotice = 'Refreshed for a new build.';

async function markDocument(page: Page) {
	await page.evaluate(() => {
		Object.assign(globalThis, { isMarked: true });
	});
}

function isSameDocument(page: Page) {
	return page.evaluate(() => 'isMarked' in globalThis);
}

async function followLink(page: Page, name: string) {
	await page.getByRole('link', { name }).click();
	await expect(page).toHaveTitle(name);
}

async function rewritePage(page: Page, path: string, rewrite: (html: string) => string) {
	await page.route(
		(url) => url.pathname === path,
		async (route) => {
			const response = await route.fetch();

			await route.fulfill({ body: rewrite(await response.text()), response });
		},
	);
}

async function deployChangedScript(page: Page, path: string, scriptName: string) {
	const nextHash = 'NextHash';
	const scriptPattern = new RegExp(
		String.raw`(/_astro/${scriptName}\.[^"]*\.)([\w-]{8})\.js`,
		'gu',
	);
	let currentHash = '';

	await page.route(`**/_astro/${scriptName}.*.${nextHash}.js`, async (route) => {
		const url = route
			.request()
			.url()
			.replace(nextHash, () => currentHash);

		await route.fulfill({ response: await route.fetch({ url }) });
	});
	await rewritePage(page, path, (html) => {
		const hash = scriptPattern.exec(html)?.[2];

		scriptPattern.lastIndex = 0;

		if (hash === undefined) throw new Error(`${path} links no ${scriptName} script`);

		currentHash = hash;

		return html.replaceAll(scriptPattern, (_match, stem: string) => `${stem}${nextHash}.js`);
	});
}

function addIsland(html: string, hash: string) {
	const island = `<astro-island component-url="/_astro/map.${hash}.js"></astro-island>`;

	return html.replace('</main>', () => `${island}</main>`);
}

async function expectRefresh(page: Page) {
	await expect(page.locator('output')).toHaveText(refreshNotice);
	expect(await isSameDocument(page), 'the router swapped in the new build').toBe(false);
}

test('a changed shared script loads the next page in full, and Back returns to the previous page', async ({
	page,
}) => {
	await deployChangedScript(page, '/lighthouse/', 'base-layout');
	await page.goto('/');
	await markDocument(page);
	await followLink(page, 'Lighthouse');

	await expect(page).toHaveURL('/lighthouse/');
	await expectRefresh(page);

	await page.goBack();

	await expect(page).toHaveURL('/');
	await expect(page).toHaveTitle('Harbour');
	await expect(page.locator('output')).toBeEmpty();
});

test('a changed script last loaded two pages ago still loads the next page in full', async ({
	page,
}) => {
	await deployChangedScript(page, '/lighthouse/', 'visit-time');
	await page.goto('/');
	await markDocument(page);
	await followLink(page, 'About');
	await expect(page.locator('script[src*="visit-time"]')).toHaveCount(0);
	expect(await isSameDocument(page)).toBe(true);

	await followLink(page, 'Lighthouse');

	await expectRefresh(page);
});

test('a changed island loads the next page in full, though no script links it', async ({
	page,
}) => {
	await rewritePage(page, '/', (html) => addIsland(html, 'AAAAAAAA'));
	await rewritePage(page, '/lighthouse/', (html) => addIsland(html, 'BBBBBBBB'));
	await page.goto('/');
	await markDocument(page);
	await followLink(page, 'Lighthouse');

	await expectRefresh(page);
});

test.describe('Back across a deploy shows the page it names, not the one being left', () => {
	for (const fragment of ['', '#tides']) {
		test(fragment === '' ? 'without a fragment' : 'with a fragment', async ({ page }) => {
			await page.goto(`/${fragment}`);
			await markDocument(page);
			await followLink(page, 'Lighthouse');
			expect(await isSameDocument(page)).toBe(true);

			await deployChangedScript(page, '/', 'base-layout');
			await page.evaluate(() => {
				history.back();
			});

			await expect(page).toHaveTitle('Harbour');
			await expect(page).toHaveURL(`/${fragment}`);
			await expectRefresh(page);
		});
	}
});

test('a deploy that changes only content swaps the page in, so playing media carries on', async ({
	page,
}) => {
	await rewritePage(page, '/lighthouse/', (html) =>
		html.replace('<h1>Lighthouse</h1>', '<h1>Retitled</h1>'),
	);
	await page.goto('/');
	await markDocument(page);
	await followLink(page, 'Lighthouse');

	await expect(page.getByRole('heading', { name: 'Retitled' })).toBeVisible();
	await expect(page.locator('output')).toBeEmpty();
	expect(await isSameDocument(page), 'the router refreshed for a content change').toBe(true);
});
