# @xsynaptic/astro-image-loader

An Astro [content-layer](https://docs.astro.build/en/reference/content-loader-reference/) loader that treats images as content entries. It handles discovery, incremental sync, watch mode and caching. You supply metadata extraction, through a `dataHandler` or `plugins`; `/exif` and `/dimensions` ship with it.

```sh
pnpm add @xsynaptic/astro-image-loader
```

## Usage

`defineImageCollection(options)` returns a `{ loader, schema }` pair for `defineCollection`:

```ts
// src/content.config.ts
import { defineImageCollection } from '@xsynaptic/astro-image-loader';
import { dimensionsPlugin } from '@xsynaptic/astro-image-loader/dimensions';
import { exifPlugin } from '@xsynaptic/astro-image-loader/exif';
import { defineCollection } from 'astro:content';

export const collections = {
	images: defineCollection(
		defineImageCollection({
			base: 'src/images',
			plugins: [dimensionsPlugin(), exifPlugin({ gps: true })],
		}),
	),
};
```

Without a `schema`, the base schema (`src`, `modifiedTime`) plus any plugin fragments are used. Pass your own to match a custom `dataHandler`. The bare `imageLoader(options)` factory is also exported.

## Options

The types document every option. Two of them decide what a change re-runs:

- `extractionVersion`: a change re-runs `dataHandler` for every image
- `derivationVersion`: a change re-parses entries from cached `dataHandler` output. Context-dependent values (signed URLs, env-derived fields) belong in schema transforms versioned here, never in `dataHandler` output

`dataHandler` output is cached as JSONL under Astro's `cacheDir`. Pass `cache` a `{ get, set, prune? }` implementation, `createJsonlCache({ filePath })` to move it, or `false` to turn it off.

## Plugins

A plugin bundles the option surface: `{ schema?, dataHandler?, beforeLoad?, afterLoad?, extractionVersion? }`. Pass an array to `plugins`; outputs merge flat (array order wins, the inline `dataHandler` last) and schema fragments merge into the collection schema.

- **`/exif`** (`exifPlugin(options?)`): a curated set of EXIF fields via [exiftool-vendored](https://github.com/photostructure/exiftool-vendored.js). GPS is stripped by default; pass `{ gps: true }` for `latitude`/`longitude`.
- **`/dimensions`** (`dimensionsPlugin()`): `width` and `height` via [sharp](https://sharp.pixelplumbing.com/), after EXIF orientation, so a rotated photo reports the size it displays at.

Both peers are optional; install the one you import.

## Rendering through astro:assets

Entries expose `src` for URL-based rendering. For `<Image>` optimization, add an `image()` field pointing at the image's own basename via the bare factory and a function schema:

```ts
import { imageLoader, ImageLoaderBaseSchema } from '@xsynaptic/astro-image-loader';
import { defineCollection } from 'astro:content';
import path from 'node:path';

const images = defineCollection({
	loader: imageLoader({
		base: 'src/images',
		dataHandler: ({ filePath }) => ({ image: `./${path.basename(filePath)}` }),
	}),
	schema: ({ image }) => ImageLoaderBaseSchema.extend({ image: image() }),
});
```

## Notes

- An entry re-processes only when `{ id, filePath, mtime, extractionVersion }` changes; cached output survives a data store wipe
- `dataHandler` output must be JSON-serializable; use `z.coerce.date()` for dates
- Local images only; remote URLs are out of scope
- Tested on Astro 7 but it should work on Astro 6
- See also: [astro-image-exif-loader](https://github.com/OliverSpeir/astro-image-exif-loader) for a dedicated EXIF-only loader
