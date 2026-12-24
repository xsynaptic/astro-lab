export type ShareKitStylesheetOption = (() => Promise<unknown>) | string;

const linkAttribute = 'data-share-kit-stylesheet';

function warnUnstyled(error: unknown) {
	console.warn('share-kit: the stylesheet failed to load, so the dialog opens unstyled', error);
}

function createLink(href: string) {
	const link = document.createElement('link');

	link.rel = 'stylesheet';
	link.href = href;
	link.setAttribute(linkAttribute, '');
	link.addEventListener('error', () => {
		link.remove();
		warnUnstyled(href);
	});
	document.head.append(link);

	return link;
}

function loadLink(href: string) {
	const link =
		document.querySelector<HTMLLinkElement>(`link[${CSS.escape(linkAttribute)}]`) ??
		createLink(href);

	if (link.sheet) return;

	return new Promise<void>((resolve) => {
		for (const type of ['error', 'load']) {
			link.addEventListener(type, () => {
				resolve();
			});
		}
	});
}

export function createStylesheetLoader(option: ShareKitStylesheetOption | undefined) {
	let isLoaded = false;
	let pending: Promise<void> | undefined;

	async function run(load: () => Promise<unknown>) {
		try {
			await load();
			isLoaded = true;
		} catch (error) {
			warnUnstyled(error);
		}

		pending = undefined;
	}

	return () => {
		if (!option || isLoaded) return;
		if (typeof option === 'string') return loadLink(option);

		pending = pending ?? run(option);

		return pending;
	};
}
