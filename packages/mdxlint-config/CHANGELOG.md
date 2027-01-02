# @xsynaptic/mdxlint-config

## 2.0.1

### Patch Changes

- Update dependencies.

## 2.0.0

### Major Changes

- Drop textlint. The `mdxlint-content` CLI no longer looks for a `.textlintrc.json`, and `textlint` is no longer a dependency. Prose rules now run inside the remark pipeline via `@xsynaptic/remark-prose-rules`, added per project in `.mdxlintrc.mjs`, so the same rules drive the CLI check and live editor diagnostics.

  Under `--fix` the CLI sets `editorialFixes` on the processor, so terminology substitutions apply in a batch run but stay quickfix-only in the editor.

## 1.0.2

### Patch Changes

- Bump `chalk` to `^6.0.0`. No API change; the major only raises the Node floor to 22, below this package's existing `>=24`.

## 1.0.1

### Patch Changes

- Drop the `[remarkLintListItemIndent, 'mixed']` override so list indentation is no longer self-contradictory. The rule stays active at `'one'` via `remark-preset-lint-recommended`, matching `settings.listItemIndent: 'one'`. Previously the override demanded tab-size indentation on loose list items while remark-stringify emitted one space, so any file with a loose list warned on every run and `--fix` wrote back the form the rule had just rejected, leaving consumers unable to reach zero warnings.

  `remark-lint-list-item-indent` is no longer a direct dependency; it comes in through the preset.

## 1.0.0

### Major Changes

- First stable release. No API changes: the public surface is now covered by semver, so patches and minor releases reach a `^1.0.0` range without a manual bump.

  The Sätteri plugins stay on `0.x` until Sätteri itself reaches 1.0.

## 0.2.0

### Minor Changes

- Add `@xsynaptic/mdxlint-config`: a shared mdxlint base config plus an `mdxlint-content` CLI that formats and lints MDX content with conditional writes (only changed files are rewritten). textlint support is per-project via a local `.textlintrc.json`.
