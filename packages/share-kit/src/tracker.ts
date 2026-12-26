import type { ShareOutcome } from './assets.js';
import type { ShareKitDestination } from './destinations.js';
import type { ShareKitStrings } from './strings.js';
import type { ShareKitAction, ShareKitActionDetail } from './types.js';

import { isKeyOf } from './dom.js';
import { shareKitActionEventName } from './types.js';

const outcomeMessages = {
	error: 'error',
	retry: 'retry',
	saved: 'saved',
	unsaved: 'saveError',
} as const satisfies Partial<Record<ShareOutcome, keyof ShareKitStrings<string>>>;

export function createShareTracker(
	host: HTMLElement,
	getDestination: () => ShareKitDestination<string> | undefined,
	announce: (message: (typeof outcomeMessages)[keyof typeof outcomeMessages]) => void,
) {
	type SettledAction = 'save' | 'share' | 'share-link' | 'share-text';

	function dispatch(detail: ShareKitActionDetail) {
		host.dispatchEvent(
			new CustomEvent(shareKitActionEventName, { bubbles: true, composed: true, detail }),
		);
	}

	function getDetail(action: ShareKitAction, tile?: HTMLElement) {
		const destination = getDestination();

		if (!destination) return;

		const detail: ShareKitActionDetail = { action, destination: destination.id };

		if (tile?.dataset.shareKitAsset) detail.asset = tile.dataset.shareKitAsset;

		return detail;
	}

	return {
		// Read before the await, since the reader can pick another destination while a slow file loads
		async settle(
			action: SettledAction,
			pending: Promise<ShareOutcome> | undefined,
			tile?: HTMLElement,
		) {
			const detail = getDetail(action, tile);
			const outcome = await pending;

			if (outcome && isKeyOf(outcomeMessages, outcome)) announce(outcomeMessages[outcome]);

			if (!detail || !outcome) return;

			dispatch({ ...detail, outcome: outcome === 'unsaved' ? 'error' : outcome });
		},
		track(action: Exclude<ShareKitAction, SettledAction>, tile?: HTMLElement) {
			const detail = getDetail(action, tile);

			if (detail) dispatch(detail);
		},
	};
}
