import type { ShareCapability } from './actions.js';
import type { ShareKitDestination } from './destinations.js';
import type { ShareKitParts } from './render.js';
import type { ShareKitPayload } from './types.js';

import { getDestinationUrl, getPrimaryAction } from './destinations.js';
import { getSuggestedImage } from './formats.js';

export interface ShareSelection {
	capabilities: ReadonlySet<ShareCapability>;
	destination?: ShareKitDestination<string> | undefined;
	parts?: ShareKitParts | undefined;
	payload?: ShareKitPayload<string>;
}

function getDevice(capabilities: ReadonlySet<ShareCapability>) {
	return capabilities.has('mobile') ? 'mobile' : 'desktop';
}

export function getLoadedAssets(parts: ShareKitParts) {
	return parts.tiles.filter((tile) => tile.dataset.shareKitState !== 'failed');
}

export function getSelectedUrl({ destination, payload }: ShareSelection) {
	if (!payload || !destination) return payload?.url ?? '';

	return getDestinationUrl(payload.url, destination, payload.settings.utmMedium);
}

export function getSuggestedAsset({ destination, parts }: ShareSelection) {
	if (!parts || !destination) return;

	const tiles = getLoadedAssets(parts);
	const assets = tiles.flatMap((tile) => parts.assets.get(tile) ?? []);
	const suggested = getSuggestedImage(assets, destination.images);

	return tiles.find((tile) => parts.assets.get(tile) === suggested);
}

// `?:` rejects an explicit `undefined`, so the optional fields are spread in only when present
export function getComposerUrl(selection: ShareSelection) {
	const { capabilities, destination, parts, payload } = selection;
	const composer = destination?.composer;

	if (!parts || !payload || !composer) return;

	const suggested = getSuggestedAsset(selection);
	const media = suggested ? parts.assets.get(suggested)?.src : undefined;

	return composer({
		...(payload.description === undefined ? {} : { description: payload.description }),
		device: getDevice(capabilities),
		...(media === undefined ? {} : { media: new URL(media, location.href).href }),
		text: parts.caption.value,
		title: payload.title,
		url: getSelectedUrl(selection),
	});
}

export function getSelectedAction(selection: ShareSelection) {
	const { capabilities, destination } = selection;

	if (!destination) return 'copy-caption';

	return getPrimaryAction(destination.actions[getDevice(capabilities)], {
		canShareFiles: capabilities.has('files'),
		canShareText: capabilities.has('link'),
		composerUrl: getComposerUrl(selection),
		hasSuggestedImage: getSuggestedAsset(selection) !== undefined,
	});
}

// The primary button shares the suggested image on a phone, so only that file is fetched ahead
export function getPrefetchAsset(selection: ShareSelection) {
	const { capabilities } = selection;

	if (!capabilities.has('files') || !capabilities.has('mobile')) return;

	return getSuggestedAsset(selection);
}
