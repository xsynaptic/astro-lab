# @xsynaptic/eslint-config

## 6.12.0

### Minor Changes

- Bump `typescript-eslint` to 8.79.0, which adds `no-unnecessary-type-annotations`, `no-unsafe-never` and `restrict-comparison-operands`.

## 6.11.0

### Minor Changes

- Bump `eslint-plugin-unicorn` to v81; turn off `no-null` and `no-magic-escape-sequences`.

## 6.10.2

### Patch Changes

- Declare `eslint-plugin-jsx-a11y` as an optional peer, since `getAstroConfig({ a11y })` loads it from the consuming project.

## 6.10.1

### Patch Changes

- Bump `typescript-eslint` to 8.74.0.

## 6.10.0

### Minor Changes

- Bump `eslint-plugin-unicorn` `^79.0` → `^80.0` and `typescript-eslint` to 8.73.0. New preset rules `unicorn/prefer-options-parameter` and `@typescript-eslint/no-unsafe-class-instance-assignment` may report existing code. `getConfig` now requires its config array.

### Patch Changes

- Disable typescript-eslint's single-run inference by default, which ran out of heap in repos with many tsconfigs.

## 6.9.0

### Minor Changes

- Lint `*.test.{ts,tsx}` with a subset of `@vitest/eslint-plugin`, counting `test` from `@fast-check/vitest` as a test. `restrictedSyntaxDefaults` also reports `.only.prop`, `.skip.prop`, and a fast-check property that returns early instead of calling `fc.pre()`. Expect new reports: replace `if (!x) throw` guards in tests with `assert(x)` from `vitest`, and drop any local `vitest` plugin registration.

## 6.8.1

### Patch Changes

- The test relaxations (`max-lines-per-function`, `max-statements`, `unicorn/no-unnecessary-parameters`) also cover `*.spec.{ts,tsx}`, so Playwright specs get them too

## 6.8.0

### Minor Changes

- Bump `eslint-plugin-unicorn` `^78.0` → `^79.0` and `typescript-eslint` to 8.72.1. Turn `prefer-default-parameters` back on, since it now skips the unsafe `||` fallbacks it was disabled for, and drop the config-file override for `no-top-level-side-effects`, which no longer reports unknown calls such as `export default getConfig()`. `prefer-smaller-scope` now checks type aliases, so expect reports on a module-level `type` used in only one block.

## 6.7.0

### Minor Changes

- Bump `eslint-plugin-unicorn` `^77.0` → `^78.0` and `typescript-eslint` to 8.71.2. Unicorn now reports code that contains comments, `no-negated-condition` covers `&&` and `||` chains of negated operands, and `prefer-logical-operator-over-ternary` covers non-boolean conditions, so expect a few new reports.

## 6.6.0

### Minor Changes

- Bump `eslint-plugin-unicorn` `^76.0` → `^77.0`. Turn off `prefer-default-parameters`, `no-unnecessary-array-flat-map`, and `no-asterisk-prefix-in-documentation-comments`; turn off `no-top-level-side-effects` in config and rc files, and `no-unnecessary-parameters` in tests.

### Patch Changes

- Enforce `logical-assignment-operators: never` as intended; it sat before `eslint-plugin-unicorn`'s recommended preset, which turned it back off.
- Turn type-checked rules off for `.js`, `.mjs`, and `.cjs` files in `getConfig` itself; the block lived in `getAstroConfig`, so a project without the Astro config failed on any JavaScript file the project service could not find.

## 6.5.1

### Patch Changes

- Bump `eslint-plugin-perfectionist` to 5.12.1 and `typescript-eslint` to 8.70.1.

## 6.5.0

### Minor Changes

- Promote the rules every consumer set locally, and add `getBrowserConfig()`

## 6.4.0

### Minor Changes

- Ignore `.claude/worktrees/` by default, so Claude Code worktrees nested in a project no longer lint as its source
- Bump `eslint-plugin-unicorn` `^74.0` → `^76.0`, plus patch bumps to `eslint-plugin-astro`, `eslint-plugin-perfectionist`, and `@eslint-community/eslint-plugin-eslint-comments`.

  Disable `prefer-ternary`, `prefer-early-return`, and `prefer-combined-guards`; v75 widened all three into the guard-clause style this config is built around.

## 6.3.1

### Patch Changes

- Bump `typescript-eslint` to 8.70.0.

## 6.3.0

### Minor Changes

- Bump `eslint-plugin-unicorn` `^73.0` → `^74.0`.

## 6.2.2

### Patch Changes

- Bump `typescript-eslint` to 8.68.0.

## 6.2.1

### Patch Changes

- Disable `unicorn/single-line-block-comment-style`, added to unicorn's recommended set in `^73.0` (see 6.2.0). Its autofix expands every single-line `/* */` and `/** */` into a three-line block, rewriting JSDoc across existing codebases for no functional gain.

## 6.2.0

### Minor Changes

- Bump `eslint-plugin-unicorn` `^72.0` → `^73.0`. Adds `single-line-block-comment-style` and `no-unsafe-sqlite-interpolation` to recommended, and `consistent-boolean-name` now flags async predicates, so projects running `eslint --max-warnings 0` may see new findings.

## 6.1.1

### Patch Changes

- Update `@eslint/config-helpers` to `^0.7.0` and `typescript-eslint` to `^8.65.0`. The latter can change rule behaviour, so a project running `eslint --max-warnings 0` may see new findings.

## 6.1.0

### Minor Changes

- Bump plugin dependencies: `eslint-plugin-unicorn` `^71.1` → `^72.0` and `eslint-plugin-astro` `^3.0.0` → `^3.0.1`.

## 6.0.0

### Major Changes

- Upgrade `eslint-plugin-astro` to v3 (`astro-eslint-parser` v3, Astro's Rust `@astrojs/compiler-rs`; adds `astro/no-prerender-export-outside-pages` to recommended, drops the deprecated `no-omitted-end-tags` and `valid-compile` rules).

  BREAKING: `getAstroConfig`'s `a11y` option now takes a level string (`'strict' | 'recommended'`) instead of a jsx-a11y config array. The plugin resolves the config internally, so consumers no longer import `eslint-plugin-astro` themselves. Migrate `getAstroConfig({ a11y: astroPlugin.configs['jsx-a11y-strict'] })` to `getAstroConfig({ a11y: 'strict' })` and drop the direct `eslint-plugin-astro` dependency. Consumers using `a11y` must have `eslint-plugin-jsx-a11y` installed.

## 5.2.0

### Minor Changes

- Bump plugin dependencies: `eslint-plugin-unicorn` `^69` → `^71.1`, `eslint-plugin-perfectionist` `^5.9.1` → `^5.10.0`, and `typescript-eslint` `^8.62.1` → `^8.63.0`. Dropped the `unicorn/prefer-uint8array-base64` override; unicorn 71.0.0 removed that rule from its presets, so the override was a no-op.

## 5.1.0

### Minor Changes

- Update `eslint-plugin-unicorn` to v69 and `eslint-plugin-astro` to v2.1. The unicorn major may surface new lint warnings in consuming projects.

## 5.0.1

### Patch Changes

- Enforce ternary-style conditional object spreads via `unicorn/consistent-conditional-object-spread: ['error', 'ternary']`, consistent with the existing no-`&&`-in-JSX rendering rule.

## 5.0.0

### Major Changes

- Upgrade `eslint-plugin-astro` to v2 and `eslint-plugin-unicorn` to v68.

  Breaking:

  - `eslint-plugin-astro` v2 requires ESLint `>=10` and Node `^22.22.3 || ^24.16.0 || >=26.3.0`, and adds `astro/no-prerender-export-outside-pages` to the recommended config.
  - `eslint-plugin-unicorn` v68 renames `prevent-abbreviations` to `name-replacements` and adds rules to the recommended preset.

  Consumers must be on ESLint 10 and a supported Node version, and may need to triage newly reported lint errors.

## 4.0.1

### Patch Changes

- Fold commonly-disabled unicorn v67 rules into the shared config so downstream apps stop duplicating them: turn off `consistent-class-member-order`, `no-invalid-argument-count`, `no-top-level-assignment-in-function`, and `prefer-uint8array-base64`; set `max-nested-calls` to `max: 5`; turn off `wc/guard-super-call` in `getWebComponentConfig`.

## 4.0.0

### Major Changes

- Require ESLint 10. `@eslint/js` is bumped to v10 and the bundled `eslint-plugin-unicorn` now sits at v67, which peers on `eslint >=10.4`. Consumers must upgrade to `eslint@^10` (and bump `@eslint/js` to v10 if they pin it directly).

  The unicorn v67 `recommended` set (up from v65 in 3.8.0) adds several rules that consumers inherit through the spread config, including `consistent-boolean-name`, `prefer-await`, `prefer-switch`, `max-nested-calls`, and `no-top-level-side-effects`. Expect new findings on existing code.

  `unicorn/prefer-iterator-to-array` is disabled. It steers `[...iterable]` toward `Iterator#toArray()`, an ES2025 iterator helper that requires the `esnext.iterator` TypeScript lib and lacks support in older browsers, so the plain spread is kept instead.

## 3.8.0

### Minor Changes

- Bump bundled dependencies: `eslint-plugin-unicorn` to v65 (a major bump that changes the spread `recommended` rule set consumers inherit) and `typescript-eslint` to ^8.61.

## 3.7.0

### Minor Changes

- Require a description on every ESLint disable directive via `@eslint-community/eslint-comments/require-description` (e.g. `// eslint-disable-next-line no-foo -- reason`). `eslint-enable` is exempt. This newly flags existing disable comments that lack a description.

### Patch Changes

- Document `getAstroConfig()`'s two cwd-resolved peers in the README: `eslint-plugin-jsx-a11y` (for a11y) and `@typescript-eslint/parser` (for TypeScript in `.astro` `<script>` tags). Both must be installed in the consuming project directly, since eslint-plugin-astro resolves them from the project root rather than transitively.

## 3.6.0

### Minor Changes

- Forbid JSX `&&` conditional rendering by default and make `no-restricted-syntax` extendable. The base config now flags `condition && <Element />` inside JSX, steering toward a ternary returning `undefined`. A new `restrictedSyntax` option concatenates extra selectors onto the defaults so consumers can add their own restrictions without clobbering the built-in entries (ESLint's `rules` keys replace wholesale rather than merging). The default selectors are also exported as `restrictedSyntaxDefaults`.
- Add `getAstroConfig()`: Astro plugin rules, `.astro` parser wiring, and the disableTypeChecked blocks `.astro` files need. Opt into a11y by passing a config (e.g. `astroPlugin.configs['flat/jsx-a11y-strict']`). Bundles `eslint-plugin-astro`.

## 3.5.0

### Minor Changes

- Adopt perfectionist's full `recommended-natural` ruleset instead of enabling only `sort-imports`. The previous config turned nearly every perfectionist rule off; this takes advantage of the plugin's dependency-aware sorting and per-rule guards. The custom `sort-imports` options were dropped as redundant: perfectionist v5's default `internalPattern` already covers `~/`, `@/`, and `#`, and `recommended-natural` applies natural ordering globally.

  Consumers can disable or adjust any individual rule via their own config (it overrides last). Note: this newly flags previously-passing code, though all violations are autofixable with `eslint --fix`.

## 3.4.1

### Patch Changes

- Configure `unicorn/number-literal-case` with `hexadecimalValue: 'lowercase'` so hexadecimal literals are enforced as lowercase, matching Prettier. This resolves the autofix oscillation where ESLint wanted uppercase hex digits and Prettier rewrote them to lowercase.

## 3.4.0

### Minor Changes

- 28cd802: Add an opt-in `getWebComponentConfig(files)` export with best-practice rules for authoring native web components (custom elements). `eslint-plugin-wc` is now bundled as a dependency.

### Patch Changes

- 28cd802: Relocate into the `astro-lab` monorepo: update repository and homepage metadata, add a LICENSE file, and standardize packaging (tsdown entry, manifest fields). No changes to the public API.
