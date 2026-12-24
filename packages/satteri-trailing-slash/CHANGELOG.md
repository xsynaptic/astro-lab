# @xsynaptic/satteri-trailing-slash

## 0.2.4

### Patch Changes

- Accept satteri `^0.12.0` as a peer alongside `^0.10.0` and `^0.11.0`, which `@astrojs/markdown-satteri` still bundles.

## 0.2.3

### Patch Changes

- `'never'` now strips a run of trailing slashes, so `/about//` becomes `/about` instead of `/about/`

## 0.2.2

### Patch Changes

- `'never'` now strips every trailing slash, not just the last one

## 0.2.1

### Patch Changes

- Accept satteri `^0.11.0` as a peer alongside `^0.10.0`, which `@astrojs/markdown-satteri` still bundles.

## 0.2.0

### Minor Changes

- Require satteri `^0.10.0`.

## 0.1.0

### Minor Changes

- Initial release: Sätteri hast plugin that normalizes trailing slashes on internal markdown links to match an Astro project's `trailingSlash` setting. A single `trailingSlash: 'always' | 'never' | 'ignore'` option (default `'ignore'`, a no-op) rewrites root-relative `<a href>` links, preserving any query or hash suffix and skipping external, protocol-relative, hash-only, `mailto:`/`tel:`, and file-extension links. Requires `satteri@^0.9.0`.
