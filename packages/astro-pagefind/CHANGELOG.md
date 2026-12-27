# @xsynaptic/astro-pagefind

## 0.3.1

### Patch Changes

- Reload the Pagefind index each time `<search-toggle>` reopens, so search keeps working in a tab left open across a deploy

## 0.3.0

### Minor Changes

- Rename `search-toggle:search` to `search-toggle:search-end`, with `searchToggleSearchEndEventName` and `SearchToggleSearchEndDetail`, and add `normalizeSearchQuery` to `./search-toggle`

## 0.2.1

### Patch Changes

- Clear the search input when the modal closes in WebKit, where Pagefind's own reset skipped the still-focused input

## 0.2.0

### Minor Changes

- Add `./search-toggle`, a `<search-toggle>` element that loads Pagefind's modal search on first use, with its stylesheet at `./search-toggle.css`

## 0.1.0

### Minor Changes

- Initial release
