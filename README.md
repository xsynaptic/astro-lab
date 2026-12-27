# astro-lab

A collection of reusable plugins, utilities, and configs for Astro projects. Built for my own use, but published via npm under the `@xsynaptic` scope for public consumption.

## Astro

- [`@xsynaptic/astro-build-logger`](packages/astro-build-logger): Astro integration that logs build duration, page count, and output size to JSONL
- [`@xsynaptic/astro-font-devtools`](packages/astro-font-devtools): Astro dev toolbar app for browsing fonts (Google, Fontsource, Bunny, Fontshare) and previewing them live on your site
- [`@xsynaptic/astro-image-loader`](packages/astro-image-loader): Astro loader treating images as content entries, with incremental sync, caching, and pluggable EXIF/dimensions extraction
- [`@xsynaptic/astro-image-pipeline`](packages/astro-image-pipeline): Astro integration that records the images each build uses and renders them with sharp outside the bundler
- [`@xsynaptic/astro-pagefind`](packages/astro-pagefind): Pagefind search for Astro, with a versioned bundle
- [`@xsynaptic/astro-refresh`](packages/astro-refresh): Refreshes tabs left open across a deploy, for static sites using `<ClientRouter />`
- [`@xsynaptic/astro-scripts`](packages/astro-scripts): toolkit for an Astro project's scripts package, with a command runner, swappable output reporters, and a bridge into the content layer
- [`@xsynaptic/astro-sitemap-lastmod`](packages/astro-sitemap-lastmod): Astro integration that adds `lastmod` dates to the sitemap from `@astrojs/sitemap`, recorded by a script or your content loaders
- [`@xsynaptic/astro-syndication`](packages/astro-syndication): Helpers for standardizing syndication: a shared item model, off-page rendering, feed-safe HTML, and an RSS writer

## Sätteri

[Sätteri](https://satteri.bruits.org/) is a new Rust-based Markdown compiler and the default for Astro as of 2026.

- [`@xsynaptic/satteri-auto-import`](packages/satteri-auto-import): Sätteri mdast plugin that injects ESM imports into MDX
- [`@xsynaptic/satteri-img-group`](packages/satteri-img-group): Sätteri mdast plugin that stamps grouped images with their arrangement context
- [`@xsynaptic/satteri-reading-time`](packages/satteri-reading-time): Sätteri mdast plugin that estimates multilingual reading time and injects it into Astro frontmatter
- [`@xsynaptic/satteri-trailing-slash`](packages/satteri-trailing-slash): Sätteri hast plugin that normalizes trailing slashes on internal Markdown links to match a project's `trailingSlash` setting
- [`@xsynaptic/satteri-wrap-cjk`](packages/satteri-wrap-cjk): Sätteri hast plugin to wrap CJK character runs for styling

## Unified

[unified](https://unifiedjs.com/) has long been the standard for AST processing in the JavaScript ecosystem. It remains an option for Astro but these tools and plugins are deprecated in favor of Sätteri.

- [`@xsynaptic/rehype-wrap-cjk`](packages/rehype-wrap-cjk): rehype plugin to wrap CJK character runs for styling
- [`@xsynaptic/unified-tools`](packages/unified-tools): remark/rehype/retext pipelines for markup and text

## Configs

- [`@xsynaptic/eslint-config`](packages/eslint-config): ESLint flat-config factory for TypeScript projects
- [`@xsynaptic/mdxlint-config`](packages/mdxlint-config): shared mdxlint config and a conditional-write CLI for formatting and linting MDX content
- [`@xsynaptic/stylelint-config`](packages/stylelint-config): shared Stylelint config for Astro projects using Tailwind CSS v4

## Web components

- [`@xsynaptic/share-kit`](packages/share-kit): share dialog custom element for posting a page to social platforms
- [`@xsynaptic/web-components`](packages/web-components): small light-DOM custom elements: 404 path suggestions, pagination controls, a back-to-top button, and loading and reading progress bars

## Other

- [`@xsynaptic/analytics`](packages/analytics): typed analytics events with a Umami adapter
- [`@xsynaptic/remark-prose-rules`](packages/remark-prose-rules): remark plugin for mdxlint that reports and fixes diacritics, terminology, and pattern issues in prose
- [`@xsynaptic/unpic-imagor`](packages/unpic-imagor): unpic URL provider for the imagor image server
- [`@xsynaptic/word-count`](packages/word-count): fast, dependency-free multilingual word counter

## Development

```sh
pnpm install      # install dependencies and build every package
pnpm build        # rebuild packages (tsdown -> dist)
pnpm test         # run all tests (vitest)
pnpm check        # report-only: prettier check, lint, type-check, knip, fallow, tests, size budgets
pnpm size         # size budgets alone; add --why for a treemap of what makes up each bundle
pnpm fix          # auto-fix: prettier write + eslint --fix, then type-check, knip, fallow, size budgets
```

## Releasing

Versioning and publishing are managed by [changesets](https://github.com/changesets/changesets):

```sh
pnpm version-packages  # apply pending changesets and update changelogs, then commit the result
pnpm release           # check, publish to npm, and push with tags
```

`pnpm release` refuses to start while changesets are pending or `packages/`, `.changeset/`, or `pnpm-lock.yaml` has uncommitted changes: Changesets publishes from the working tree and tags the current commit.
