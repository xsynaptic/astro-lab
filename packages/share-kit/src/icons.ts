export const shareKitInterfaceIconNames = ['close'] as const;

export type ShareKitIconName<Id extends string> = (typeof shareKitInterfaceIconNames)[number] | Id;

export interface ShareKitIconShape {
	d: ReadonlyArray<string> | string;
	fillRule?: 'evenodd' | 'nonzero';
	strokeWidth?: number;
	viewBox?: string;
}

export type ShareKitIcon = ShareKitIconShape | string;

export type ShareKitIcons<Id extends string> = Partial<Record<ShareKitIconName<Id>, ShareKitIcon>>;

export function resolveShareKitIcon(icon: ShareKitIcon) {
	const shape: ShareKitIconShape = typeof icon === 'string' ? { d: icon } : icon;
	const { d, fillRule, strokeWidth, viewBox = '0 0 24 24' } = shape;
	const paths = typeof d === 'string' ? [d] : d;

	if (strokeWidth === undefined) {
		return { attributes: { fill: 'currentColor', 'fill-rule': fillRule }, paths, viewBox };
	}

	return {
		attributes: {
			fill: 'none',
			stroke: 'currentColor',
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round',
			'stroke-width': String(strokeWidth),
		},
		paths,
		viewBox,
	};
}

export type ShareKitIconsOption<Id extends string> =
	(() => Promise<ShareKitIcons<Id>>) | ShareKitIcons<Id>;

export const shareKitInterfaceIcons = {
	any: 'M3.16 14.47L5.99 11.65A4.5 4.5 0 0 1 12.35 18.01L9.53 20.84A4.5 4.5 0 0 1 3.16 14.47ZM4.58 15.89A2.5 2.5 0 0 0 8.11 19.42L10.94 16.6A2.5 2.5 0 0 0 7.4 13.06ZM11.65 5.99L14.47 3.16A4.5 4.5 0 0 1 20.84 9.53L18.01 12.35A4.5 4.5 0 0 1 11.65 5.99ZM13.06 7.4A2.5 2.5 0 0 0 16.6 10.94L19.42 8.11A2.5 2.5 0 0 0 15.89 4.58ZM8.46 14.12L14.12 8.46L15.54 9.88L9.88 15.54Z',
	close:
		'M6 7.41 7.41 6 12 10.59 16.59 6 18 7.41 13.41 12 18 16.59 16.59 18 12 13.41 7.41 18 6 16.59 10.59 12Z',
} as const satisfies ShareKitIcons<'any'>;

export class ShareIconSource {
	get icons() {
		return this.#icons;
	}
	get isLoading() {
		return !this.#isSettled;
	}
	#icons: ShareKitIcons<string> = {};
	#isSettled = false;

	#loader: (() => Promise<ShareKitIcons<string>>) | undefined;

	#pending: Promise<ShareKitIcons<string>> | undefined;

	constructor(option: ShareKitIconsOption<string>) {
		if (typeof option === 'function') {
			this.#loader = option;
			return;
		}

		this.#icons = option;
		this.#isSettled = true;
	}

	load() {
		if (!this.#pending) this.#pending = this.#load();

		return this.#pending;
	}

	async #load() {
		if (!this.#loader) return this.#icons;

		try {
			this.#icons = await this.#loader();
		} catch (error) {
			console.warn(
				'share-kit: the icons loader failed, so the dialog keeps its text labels',
				error,
			);
		}

		this.#isSettled = true;

		return this.#icons;
	}
}
