const storageKey = 'astro-refresh';
const hashedAssetPattern = /^(.+)\.[\w-]{8}(\.(?:css|js))$/;
const assetAttributes = ['component-url', 'href', 'renderer-url', 'src'] as const;
const assetSelector = 'script[src], link[rel="stylesheet"][href], astro-island';

const loadedAssets = new Map<string, string>();

function parseAsset(url: string) {
	const [, name, extension] = hashedAssetPattern.exec(url) ?? [];

	if (name === undefined || extension === undefined) return undefined;

	return { name: `${name}${extension}`, url };
}

function readAssets(source: Document) {
	return [...source.querySelectorAll(assetSelector)]
		.flatMap((element) => assetAttributes.map((attribute) => element.getAttribute(attribute)))
		.map((url) => (url === null ? undefined : parseAsset(url)))
		.filter((asset) => asset !== undefined);
}

function rememberAssets() {
	for (const { name, url } of readAssets(document)) loadedAssets.set(name, url);
}

function hasChangedAsset(nextDocument: Document) {
	return readAssets(nextDocument).some(({ name, url }) => {
		const loadedUrl = loadedAssets.get(name);

		return loadedUrl !== undefined && loadedUrl !== url;
	});
}

function markRefresh() {
	try {
		sessionStorage.setItem(storageKey, 'true');
	} catch {
		return;
	}
}

function reportRefresh(onRefresh: () => void) {
	let mark: null | string;

	try {
		mark = sessionStorage.getItem(storageKey);
		sessionStorage.removeItem(storageKey);
	} catch {
		return;
	}

	if (mark !== null) onRefresh();
}

export function refreshOutdatedTab(onRefresh: () => void) {
	rememberAssets();
	document.addEventListener('astro:after-swap', rememberAssets);

	document.addEventListener('astro:before-preparation', (event) => {
		const loadNext = event.loader;

		event.loader = async () => {
			await loadNext();

			if (event.defaultPrevented || event.signal.aborted) return;
			if (!hasChangedAsset(event.newDocument)) return;

			markRefresh();

			if (event.navigationType === 'traverse') {
				// The address has already changed, so the router's own fallback would only scroll when the URL has a fragment
				location.reload();
				await new Promise(() => undefined);
			}

			// eslint-disable-next-line unicorn/no-late-event-control -- Astro reads `defaultPrevented` only after awaiting the loader
			event.preventDefault();
		};
	});

	// The refresh is reported from the refreshed page, because a beacon sent before it would race the page unload
	window.addEventListener(
		'load',
		() => {
			reportRefresh(onRefresh);
		},
		{ once: true },
	);
}
