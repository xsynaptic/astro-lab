# @xsynaptic/satteri-wrap-cjk

## 0.3.2

### Patch Changes

- Accept satteri `^0.12.0` as a peer alongside `^0.10.0` and `^0.11.0`, which `@astrojs/markdown-satteri` still bundles.

## 0.3.1

### Patch Changes

- Accept satteri `^0.11.0` as a peer alongside `^0.10.0`, which `@astrojs/markdown-satteri` still bundles.

## 0.3.0

### Minor Changes

- Require satteri `^0.10.0`. Shields text from inline HTML written by hand in plain Markdown, whose tags arrive as opaque raw siblings the `ctx.parent()` climb could not see: `<code>中文</code>` no longer wraps its content, and an author's own `<span class="cjk">` is no longer doubled.

## 0.2.0

### Minor Changes

- Wrap CJK in a single text-node visitor that climbs `ctx.parent()` to skip code-like tags and existing wrappers, so CJK runs are wrapped everywhere except code. Requires `satteri@^0.9.0`.

## 0.1.1

### Patch Changes

- Fix `wrapCjk` being typed as an asynchronous plugin. The explicit `HastPluginInput` return annotation permitted `Promise`-returning visitors, which made satteri infer a `Promise` result for `markdownToHtml`/`mdxToJs` whenever the plugin was passed via `hastPlugins`. The return type is now inferred from the synchronous visitors, so callers get a synchronous result. No runtime change.

## 0.1.0

### Minor Changes

- Initial release: Sätteri mdast/hast plugins ported from the unified originals. `satteri-auto-import` injects ESM imports into MDX, `satteri-wrap-cjk` wraps CJK character runs, and `satteri-img-group` stamps `<ImgGroup>`/`<Img>` layout context.
