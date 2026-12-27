import type { Page } from '@playwright/test';

import { hashedAssetPattern } from './assets.js';

const nextHash = 'NextHash';

function getNextUrl(url: string, scriptName: string) {
	const [, stem, extension] = hashedAssetPattern.exec(url) ?? [];

	if (stem === undefined || extension !== '.js') return undefined;

	const name = stem.slice(stem.lastIndexOf('/') + 1);

	if (name !== scriptName && !name.startsWith(`${scriptName}.`)) return undefined;

	return `${stem}.${nextHash}${extension}`;
}

export async function deployChangedScript(page: Page, path: string, scriptName: string) {
	const deployedUrls = new Map<string, string>();

	await page.route(
		(url) => deployedUrls.has(url.href),
		async (route) => {
			const url = deployedUrls.get(route.request().url());

			await route.fulfill({ response: await route.fetch(url === undefined ? {} : { url }) });
		},
	);
	await page.route(
		(url) => url.pathname === path,
		async (route) => {
			const response = await route.fetch();
			const html = await response.text();
			const body = html.replaceAll(/(?<==")[^"]+(?=")/g, (url) => {
				const nextUrl = getNextUrl(url, scriptName);

				if (nextUrl === undefined) return url;

				const pageUrl = route.request().url();

				deployedUrls.set(new URL(nextUrl, pageUrl).href, new URL(url, pageUrl).href);

				return nextUrl;
			});

			if (body === html) throw new Error(`${path} links no ${scriptName} script`);

			await route.fulfill({ body, response });
		},
	);
}
