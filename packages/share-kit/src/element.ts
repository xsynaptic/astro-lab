import type { ShareKitActionKind, ShareKitDestination } from './destinations.js';
import type { ShareIconSource } from './icons.js';
import type { ShareSelection } from './selection.js';
import type { ShareKitStrings } from './strings.js';

import {
	clearOpenHash,
	getShareCapabilities,
	isOpenHash,
	openComposer,
	shareData,
} from './actions.js';
import { ShareAssetFiles } from './assets.js';
import { fitCaption } from './caption.js';
import {
	getNextRadio,
	isKeyOf,
	onDocumentParsed,
	patchIcons,
	polyfillLightDismiss,
} from './dom.js';
import { ShareFeedback } from './feedback.js';
import { getShareAssets, getShareDestinations, readSharePayload } from './payload.js';
import { createShareQr } from './qr.js';
import { renderShareKit } from './render.js';
import {
	getComposerUrl,
	getLoadedAssets,
	getPrefetchAsset,
	getSelectedAction,
	getSelectedUrl,
	getSuggestedAsset,
} from './selection.js';
import { createNumberFormat, getShareStrings, shareKitStringDefaults } from './strings.js';
import { syncCaptionView, syncDestinationView } from './sync.js';
import { createShareTracker } from './tracker.js';

const triggerIntentEvents = ['focusin', 'pointerdown', 'pointerover'] as const;

let dialogCount = 0;

// Server rendering has no `HTMLElement`; the stand-in lets the module load there and is never constructed
const BaseElement =
	typeof HTMLElement === 'undefined' ? (Object as unknown as typeof HTMLElement) : HTMLElement;

export abstract class ShareKitElement extends BaseElement {
	protected abstract readonly catalogue: ReadonlyMap<string, ShareKitDestination<string>>;
	protected abstract readonly iconSource: ShareIconSource;
	protected abstract readonly loadStylesheet: () => Promise<void> | undefined;

	#abortController: AbortController | undefined;
	#actions = {
		close: () => {
			this.#selection.parts?.dialog.close();
		},
		copy: (button: HTMLElement, tile?: HTMLElement) => {
			if (!tile) return;

			this.#tracker.track('copy', tile);
			void this.#feedback?.copyImage(this.#files?.load(tile) ?? Promise.resolve(undefined), button);
		},
		'copy-caption': (button: HTMLElement) => {
			this.#tracker.track('copy-caption');
			void this.#copyCaption(button);
		},
		'copy-link': (button: HTMLElement) => {
			this.#tracker.track('copy-link');
			void this.#feedback?.copyText(getSelectedUrl(this.#selection), button);
		},
		destination: (button: HTMLElement) => {
			const destination = this.#getRendered(button.dataset.shareKitDestination);

			if (!destination) return;

			this.#selectDestination(destination);
			this.#tracker.track('destination');
		},
		primary: () => {
			this.#primaryActions[getSelectedAction(this.#selection)]();
		},
		qr: () => {
			this.#tracker.track('qr');
			void this.#qr?.open(this.#selection.parts?.dialog, () =>
				this.#feedback?.announce(this.#strings.error),
			);
		},
		// Reset goes inert, which would drop focus to the page
		reset: () => {
			this.#isCaptionEdited = false;
			this.#syncDestination();
			this.#selection.parts?.caption.focus();
		},
		save: (_button: HTMLElement, tile?: HTMLElement) => {
			if (tile) void this.#tracker.settle('save', this.#files?.save(tile), tile);
		},
		share: (_button: HTMLElement, tile?: HTMLElement) => {
			if (tile) void this.#tracker.settle('share', this.#files?.share([tile]), tile);
		},
	};
	#destinations: ReadonlyArray<ShareKitDestination<string>> | undefined;
	#feedback: ShareFeedback | undefined;
	#files: ShareAssetFiles | undefined;
	#isCaptionEdited = false;
	#isIconsRequested = false;
	#isOver = false;
	#numberFormat = new Intl.NumberFormat();
	#primaryActions = {
		'copy-caption': () => {
			this.#tracker.track('copy-caption');
			void this.#copyCaption();
		},
		// The composer can't always take the text, so it rides along on the clipboard
		'open-composer': () => {
			const href = getComposerUrl(this.#selection);

			if (!href) return;

			this.#tracker.track('open-composer');
			void this.#copyCaption();
			openComposer(href);
		},
		'save-image': () => {
			this.#settleSuggested('save');
		},
		'share-image': () => {
			this.#settleSuggested('share');
		},
		// The platform's app drops shared text too, so the caption rides on the clipboard as with an image
		'share-link': () => {
			void this.#copyCaption();
			void this.#tracker.settle('share-link', shareData({ url: getSelectedUrl(this.#selection) }));
		},
		'share-text': () => {
			const text = this.#selection.parts?.caption.value;

			if (text) void this.#tracker.settle('share-text', shareData({ text }));
		},
	} satisfies Record<ShareKitActionKind, () => void>;
	#qr: ReturnType<typeof createShareQr>;
	#selection: ShareSelection = { capabilities: new Set() };
	#strings: ShareKitStrings<string> = shareKitStringDefaults;
	#tracker = createShareTracker(
		this,
		() => this.#selection.destination,
		(message) => this.#feedback?.announce(this.#strings[message]),
	);

	connectedCallback() {
		if (this.#abortController) return;

		const payload = readSharePayload(this);

		if (!payload) {
			onDocumentParsed(() => {
				if (this.isConnected) this.connectedCallback();
			});
			return;
		}

		const destinations = getShareDestinations(payload.settings, this.catalogue);

		if (!destinations) return;

		this.#abortController = new AbortController();
		this.#destinations = destinations;
		this.#selection.payload = { ...payload, assets: getShareAssets(payload.assets) };
		this.#strings = getShareStrings(payload.strings ?? {}, new Set(this.catalogue.keys()));
		this.#numberFormat = createNumberFormat(payload.locale);
		this.#feedback = new ShareFeedback(() => this.#selection.parts?.status, this.#strings);

		const { signal } = this.#abortController;

		this.#selection.capabilities = new Set(getShareCapabilities(this.dataset.can));
		this.#files = new ShareAssetFiles({
			canShare: this.#selection.capabilities.has('files'),
			getSource: (tile) => this.#selection.parts?.assets.get(tile),
			signal,
		});

		this.addEventListener('click', this.#handleClick, { signal });
		this.addEventListener('input', this.#handleInput, { signal });
		this.addEventListener('keydown', this.#handleKeydown, { signal });
		this.addEventListener('error', this.#handlePreviewError, { capture: true, signal });
		this.addEventListener('pointerover', ({ target }) => this.#files?.warm(target), { signal });

		for (const type of triggerIntentEvents) {
			this.addEventListener(type, this.#handleTriggerIntent, { signal });
		}
		window.addEventListener('hashchange', this.#handleHashChange, { signal });
		// The trigger ships disabled so a tap before this runs isn't silently lost
		for (const trigger of this.querySelectorAll('[data-share-kit-trigger]')) {
			trigger.toggleAttribute('disabled', false);
		}

		// Deferred so a listener added after `defineShareKit()` in the same task still hears `open`
		queueMicrotask(() => {
			if (!signal.aborted && this.#ownsOpenHash()) this.#open();
		});
	}

	disconnectedCallback() {
		this.#selection.parts?.dialog.remove();
		this.#selection.parts = undefined;
		this.#qr = undefined;
		this.#abortController?.abort();
		this.#abortController = undefined;
		this.#feedback?.dispose();
		this.#feedback = undefined;
		this.#files?.dispose();
		this.#files = undefined;
		this.#selection.destination = undefined;
		this.#isCaptionEdited = false;
		this.#isIconsRequested = false;
		this.#isOver = false;
	}

	// A failed write selects the caption, so it is ready to copy by hand once the reader is back
	async #copyCaption(button?: HTMLElement) {
		const parts = this.#selection.parts;

		if (!parts) return;

		const fallback = parts.captionSection.hidden ? undefined : parts.caption;

		await this.#feedback?.copyText(parts.caption.value, button, fallback);
	}

	#getRendered(id: string | undefined) {
		return this.#destinations?.find((destination) => destination.id === id);
	}

	#handleClick = (event: MouseEvent) => {
		if (!(event.target instanceof Element)) return;

		const trigger = event.target.closest<HTMLElement>('[data-share-kit-trigger]');

		if (trigger) {
			this.#open(trigger.dataset.shareKitTrigger);
			return;
		}

		const button = event.target.closest<HTMLElement>('[data-share-kit-action]');
		const action = button?.dataset.shareKitAction;

		if (!button || !action || !isKeyOf(this.#actions, action)) return;

		this.#actions[action](
			button,
			button.closest<HTMLElement>('[data-share-kit-asset]') ?? undefined,
		);
	};

	#handleClose = () => {
		clearOpenHash(this.#selection.payload?.settings.openHash);
	};

	#handleHashChange = () => {
		if (this.#ownsOpenHash()) this.#open();
	};

	#handleInput = (event: Event) => {
		if (event.target === this.#selection.parts?.caption) this.#isCaptionEdited = true;

		this.#syncCaption();
	};

	#handleKeydown = (event: KeyboardEvent) => {
		const next = getNextRadio(event, this);
		const destination = this.#getRendered(next?.dataset.shareKitDestination);

		if (!next || !destination) return;

		event.preventDefault();
		this.#selectDestination(destination);
		next.focus();
	};

	#handlePreviewError = (event: Event) => {
		if (!(event.target instanceof HTMLImageElement)) return;

		const tile = event.target.closest<HTMLElement>('[data-share-kit-asset]');

		if (!tile) return;

		tile.dataset.shareKitState = 'failed';
		this.#syncDestination();
	};

	#handleTriggerIntent = ({ target }: Event) => {
		if (!(target instanceof Element) || !target.closest('[data-share-kit-trigger]')) return;

		this.#loadIcons();
		void this.loadStylesheet();
	};

	#loadIcons() {
		const signal = this.#abortController?.signal;

		if (!signal || this.#isIconsRequested) return;

		this.#isIconsRequested = true;
		void this.iconSource.load().then((icons) => {
			if (!signal.aborted && this.#selection.parts) patchIcons(this.#selection.parts.dialog, icons);
		});
	}

	#open(destinationId?: string) {
		this.#loadIcons();

		const signal = this.#abortController?.signal;
		const pendingStylesheet = this.loadStylesheet();

		if (!pendingStylesheet) {
			this.#show(destinationId);
			return;
		}

		void pendingStylesheet.then(() => {
			if (!signal?.aborted) this.#show(destinationId);
		});
	}

	#ownsOpenHash() {
		const openHash = this.#selection.payload?.settings.openHash;

		if (!isOpenHash(openHash)) return false;

		for (const element of document.querySelectorAll(this.localName)) {
			if (
				element instanceof ShareKitElement &&
				element.#selection.payload?.settings.openHash === openHash
			) {
				return element === this;
			}
		}

		return false;
	}

	#render() {
		const { payload } = this.#selection;
		const destinations = this.#destinations;
		const signal = this.#abortController?.signal;

		if (!payload || !destinations || !signal) return;

		const { icons, isLoading } = this.iconSource;

		dialogCount += 1;

		const id = `share-kit-${String(dialogCount)}`;
		const parts = renderShareKit({
			capabilities: this.#selection.capabilities,
			destinations,
			icons,
			id,
			isIconsLoading: isLoading,
			payload,
			strings: this.#strings,
		});

		this.#qr = createShareQr({
			capabilities: this.#selection.capabilities,
			closeIcon: icons.close,
			id: `${id}-qr`,
			payload,
			signal,
			strings: this.#strings,
		});

		if (this.#qr) parts.dialog.append(this.#qr.dialog);

		parts.dialog.addEventListener('close', this.#handleClose, { signal });
		polyfillLightDismiss(parts.dialog, signal);
		this.append(parts.dialog);
		this.#selection.parts = parts;
		this.#selection.destination = destinations[0];
		this.#syncDestination();

		return parts;
	}

	// An edited caption keeps the reader's words but swaps in the new destination's tagged link
	#selectDestination(destination: ShareKitDestination<string>) {
		const previousUrl = getSelectedUrl(this.#selection);
		const caption = this.#selection.parts?.caption;

		this.#selection.destination = destination;

		if (caption && this.#isCaptionEdited) {
			const url = getSelectedUrl(this.#selection);

			caption.value = caption.value.replaceAll(previousUrl, () => url);
		}

		this.#syncDestination();
	}

	// Both start inside the tap, before any await, or the browser refuses one of them
	#settleSuggested(action: 'save' | 'share') {
		const tile = getSuggestedAsset(this.#selection);

		if (!tile) return;

		void this.#copyCaption();
		this.#actions[action](tile, tile);
	}

	#show(destinationId?: string) {
		const parts = this.#selection.parts ?? this.#render();

		if (!parts || parts.dialog.open) return;

		const destination = this.#getRendered(destinationId);

		if (destination) this.#selectDestination(destination);

		// `showModal` would focus the heading itself, with a keyboard ring `focusVisible` can't remove
		parts.heading.removeAttribute('tabindex');
		parts.dialog.showModal();
		// Focusing the heading lets a screen reader start from the dialog's name
		parts.heading.tabIndex = -1;
		parts.heading.focus({ focusVisible: false });
		this.#tracker.track('open');
		// Synced again once open, since a status written to a closed dialog goes unannounced
		this.#isOver = false;
		parts.alert.textContent = '';
		this.#syncCaption();
	}

	#syncCaption() {
		const { destination, parts } = this.#selection;

		if (!parts || !destination) return;

		const { isOver, message } = syncCaptionView({
			destination,
			isEdited: this.#isCaptionEdited,
			numberFormat: this.#numberFormat,
			parts,
			primaryAction: getSelectedAction(this.#selection),
			strings: this.#strings,
		});

		const isAnnounced = isOver && parts.dialog.open;

		if (isAnnounced !== this.#isOver) parts.alert.textContent = isAnnounced ? message : '';

		this.#isOver = isAnnounced;
	}

	#syncDestination() {
		const { destination, parts, payload } = this.#selection;

		if (!parts || !payload || !destination) return;

		syncDestinationView({
			assets: getLoadedAssets(parts),
			destination,
			parts,
			strings: this.#strings,
			suggested: getSuggestedAsset(this.#selection),
			url: getSelectedUrl(this.#selection),
		});

		if (!this.#isCaptionEdited) {
			parts.caption.value = fitCaption(
				{
					description: payload.description,
					title: payload.title,
					url: getSelectedUrl(this.#selection),
				},
				destination,
				payload.locale,
			).text;
		}

		this.#syncCaption();

		const prefetched = getPrefetchAsset(this.#selection);

		if (prefetched) void this.#files?.load(prefetched);
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'share-kit': ShareKitElement;
	}
}
