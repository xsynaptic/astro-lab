# @xsynaptic/satteri-reading-time

## 0.3.3

### Patch Changes

- Accept satteri `^0.12.0` as a peer alongside `^0.10.0` and `^0.11.0`, which `@astrojs/markdown-satteri` still bundles.

## 0.3.2

### Patch Changes

- Accept satteri `^0.11.0` as a peer alongside `^0.10.0`, which `@astrojs/markdown-satteri` still bundles.

## 0.3.1

### Patch Changes

- Report the precise return type rather than the wider `MdastPluginInput`, so consumers that type their plugin option narrowly accept these plugins.

## 0.3.0

### Minor Changes

- Require satteri `^0.10.0`. Counts once in the new `after` hook, replacing a recount on every text node.

## 0.2.1

### Patch Changes

- Updated dependencies
  - @xsynaptic/word-count@1.0.0

## 0.2.0

### Minor Changes

- New package: a Sätteri mdast plugin that estimates multilingual reading time and injects it into Astro's frontmatter (surfaced as `remarkPluginFrontmatter`). Counts whitespace-delimited words and per-character scripts at separate rates via `@xsynaptic/word-count`, excludes fenced code by default, and works across MDX components.

### Patch Changes

- Updated dependencies
  - @xsynaptic/word-count@0.2.0
