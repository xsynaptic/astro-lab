import type { ShareKitIcon, ShareKitIcons } from './icons.js';

import { resolveShareKitIcon } from './icons.js';

type Child = Node | string | undefined;

type Attributes = Record<string, string | undefined>;

export function createElement<Tag extends keyof HTMLElementTagNameMap>(
	tag: Tag,
	attributes: Attributes = {},
	children: Array<Child> = [],
) {
	const element = document.createElement(tag);

	for (const [name, value] of Object.entries(attributes)) {
		if (value !== undefined) element.setAttribute(name, value);
	}

	element.append(...children.filter((child) => child !== undefined));

	return element;
}

const svgNamespace = 'http://www.w3.org/2000/svg';

const iconSize = 24;

function createIcon(icon: ShareKitIcon) {
	const { attributes, paths, viewBox } = resolveShareKitIcon(icon);
	const svg = document.createElementNS(svgNamespace, 'svg');

	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('height', String(iconSize));
	svg.setAttribute('viewBox', viewBox);
	svg.setAttribute('width', String(iconSize));

	for (const [name, value] of Object.entries(attributes)) {
		if (value !== undefined) svg.setAttribute(name, value);
	}

	for (const path of paths) {
		const shape = document.createElementNS(svgNamespace, 'path');

		shape.setAttribute('d', path);
		svg.append(shape);
	}

	return svg;
}

export function createIconSlot(name: string, icon: ShareKitIcon | undefined, fallback?: string) {
	return createElement('span', { class: 'share-kit-icon', 'data-share-kit-icon': name }, [
		icon ? createIcon(icon) : fallback,
	]);
}

export function patchIcons(root: Element, icons: ShareKitIcons<string>) {
	for (const slot of root.querySelectorAll<HTMLElement>('[data-share-kit-icon]')) {
		const icon = slot.dataset.shareKitIcon ? icons[slot.dataset.shareKitIcon] : undefined;

		if (icon && !slot.querySelector('svg')) slot.replaceChildren(createIcon(icon));
	}
}

function isOnBackdrop(dialog: HTMLDialogElement, event: PointerEvent) {
	if (event.target !== dialog) return false;

	const rect = dialog.getBoundingClientRect();

	return (
		event.clientX < rect.left ||
		event.clientX > rect.right ||
		event.clientY < rect.top ||
		event.clientY > rect.bottom
	);
}

// Checking both ends of the press means a drag that ends past the edge won't close the dialog
export function polyfillLightDismiss(dialog: HTMLDialogElement, signal: AbortSignal) {
	if ('closedBy' in HTMLDialogElement.prototype) return;

	let isBackdropPress = false;

	dialog.addEventListener(
		'pointerdown',
		(event) => {
			isBackdropPress = isOnBackdrop(dialog, event);
		},
		{ signal },
	);
	dialog.addEventListener(
		'pointerup',
		(event) => {
			if (isBackdropPress && isOnBackdrop(dialog, event)) dialog.close();

			isBackdropPress = false;
		},
		{ signal },
	);
}

const radioKeys: Partial<Record<string, (index: number, count: number) => number>> = {
	ArrowDown: (index, count) => (index + 1) % count,
	ArrowLeft: (index, count) => (index - 1 + count) % count,
	ArrowRight: (index, count) => (index + 1) % count,
	ArrowUp: (index, count) => (index - 1 + count) % count,
	End: (_index, count) => count - 1,
	Home: () => 0,
};

export function getNextRadio({ key, target }: KeyboardEvent, root: HTMLElement) {
	const move = radioKeys[key];

	if (!move || !(target instanceof HTMLElement) || target.role !== 'radio') return;

	const radios = [...root.querySelectorAll<HTMLElement>('[role="radio"]')];

	return radios[move(radios.indexOf(target), radios.length)];
}

export function isKeyOf<Key extends string>(record: Record<Key, unknown>, key: string): key is Key {
	return Object.hasOwn(record, key);
}

// A classic script in the head defines the element before its children are parsed
export function onDocumentParsed(listener: () => void) {
	if (document.readyState !== 'loading') return;

	document.addEventListener('DOMContentLoaded', listener, { once: true });
}
