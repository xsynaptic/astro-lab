# @xsynaptic/unified-tools

## 5.1.8

### Patch Changes

- Update dependencies.

## 5.1.7

### Patch Changes

- Use default parameters for options.

## 5.1.6

### Patch Changes

- `wrapCjk` and the language wrappers no longer prefix an `id`, `name`, `aria-describedby` or `aria-labelledby` value twice when given their own output; wrapping already-wrapped HTML now returns it unchanged.

## 5.1.5

### Patch Changes

- `wrapCjk` keeps an existing wrapper whose attribute is hyphenated, such as `data-lang`, instead of stripping it and wrapping again
- Updated dependencies
  - @xsynaptic/rehype-wrap-cjk@3.1.0

## 5.1.4

### Patch Changes

- `wrapCjk` keeps a wrapper already in its input, such as a hand-written `<span class="cjk">` or its own earlier output, instead of stripping its class and wrapping the text again

## 5.1.3

### Patch Changes

- Publish `@xsynaptic/rehype-wrap-cjk` as a `^` range rather than an exact pin, so patch releases reach consumers without a republish.

## 5.1.2

### Patch Changes

- Updated dependencies
  - @xsynaptic/rehype-wrap-cjk@3.0.2

## 5.1.1

### Patch Changes

- Updated dependencies
  - @xsynaptic/rehype-wrap-cjk@3.0.1

## 5.1.0

### Minor Changes

- Default smartypants to `dashes: 'oldschool'` in both `stylizeText` and `transformMarkdown`, and expose `smartypantsOptions` on `transformMarkdown` so callers can override (e.g. `{ dashes: true }`). Note the default output change: `--` now renders as an en-dash (`–`) and `---` as an em-dash (`—`), where previously `--` rendered as an em-dash. Pass `{ dashes: true }` to restore the prior behavior.

## 5.0.0

### Major Changes

- 28cd802: CJK wrapping now runs after sanitization in `wrapCjk`, `wrapChinese`, `wrapJapanese`, `wrapKorean`, and `transformMarkdown`, so the wrapper's `class` (including the default `cjk`) is preserved instead of being stripped by rehype-sanitize. The wrappers are generated from trusted options rather than the input, so adding them after sanitization is safe.

  `wrapCjk` also now requires `wrapCjkOptions`. Calling it without options previously produced no wrapping at all, so the parameter is required to make that misuse a type error.

### Patch Changes

- 28cd802: Relocate into the `astro-lab` monorepo: update repository and homepage metadata, add a LICENSE file, and standardize packaging (tsdown entry, manifest fields). No changes to the public API.
- Updated dependencies [28cd802]
- Updated dependencies [28cd802]
  - @xsynaptic/rehype-wrap-cjk@3.0.0
