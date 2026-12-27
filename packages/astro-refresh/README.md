# @xsynaptic/astro-refresh

Refreshes tabs left open across a deploy, for static Astro sites using `<ClientRouter />`. Without it, the router swaps new HTML into a page still running the old build's JavaScript.

```sh
pnpm add @xsynaptic/astro-refresh
```

## Usage

Call it once, from a `<script>` in a layout every page shares:

```astro
<script>
	import { refreshOutdatedTab } from '@xsynaptic/astro-refresh';

	refreshOutdatedTab(() => {
		console.log('Refreshed for a new build');
	});
</script>
```

The callback runs after the refresh, on the new page, so an analytics event sent from it isn't lost to the page unload.

## How it works

It remembers the hashed scripts, stylesheets and island files the tab has loaded. When the next page links one of them under the same name with a different hash, that navigation becomes a full page load. A deploy that changes only content doesn't refresh the tab, and nothing extra is requested.

It reads Astro's default file names, `name.hash.js` and `name.hash.css` with an 8-character hash. It ignores unhashed files, so it does nothing in dev.

## Testing

`deployChangedScript` makes one page link a script under a new hash, as if a deploy had changed it, so a [Playwright](https://playwright.dev) test can check that your site refreshes. Run it against a build, since dev doesn't hash file names:

```ts
import { deployChangedScript } from '@xsynaptic/astro-refresh/testing';

await deployChangedScript(page, '/about/', 'base-layout');
await page.goto('/');
await page.getByRole('link', { name: 'About' }).click();
```

The script name is the part of the file name before the first dot.

## Limits

- A renamed script counts as new, so a rename alone doesn't refresh the tab
- Scripts Astro inlines have no file name to compare
- Two different files with the same name before the hash, linked from different pages, refresh the tab on every visit between them

## License

[MIT](./LICENSE)
