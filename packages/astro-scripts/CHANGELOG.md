# @xsynaptic/astro-scripts

## 0.18.2

### Patch Changes

- Accept satteri `^0.12.0` as a peer alongside `^0.10.0` and `^0.11.0`, which `@astrojs/markdown-satteri` still bundles.

## 0.18.1

### Patch Changes

- Update dependencies.

## 0.18.0

### Minor Changes

- `readSubprocess` takes a `Readable` as `input` and an `onStdout` callback for streaming. `parseNumberOption` takes `integer` and `min`. A subprocess that exits before reading all its input no longer crashes with `EPIPE`.

## 0.17.1

### Patch Changes

- `formatError` follows the `cause` chain, so a failed `fetch` reads `fetch failed: read ECONNRESET`

## 0.17.0

### Minor Changes

- `getAstroPaths()` returns the resolved `outDir`, `clientDir` and `cacheDir`

## 0.16.2

### Patch Changes

- Durations from 59.95s up to a minute read `1m 00s` rather than `60.0s`, and a wrapped list of positional choices no longer runs one character past the help width

## 0.16.1

### Patch Changes

- Plain output keeps colour when `FORCE_COLOR` is set, so a script run over SSH without a terminal still prints in colour

## 0.16.0

### Minor Changes

- `withAstroContent` fails early when `.astro/` has no content store, and `getCollectionEntries` warns about entries edited or deleted since the last sync.

## 0.15.1

### Patch Changes

- Strip every non-colour escape from subprocess output, including two-byte ones like `ESC 7` and string sequences like sixel, which also stops `onLine` and `capture` losing the character after `ESC 7`

## 0.15.0

### Minor Changes

- Breaking: `getEntryCommitDates` moves to `@xsynaptic/astro-sitemap-lastmod/write` as `createCommitDateReader`.

## 0.14.0

### Minor Changes

- Breaking: `runChild`, `readChild` and `ChildResult` are renamed `runSubprocess`, `readSubprocess` and `SubprocessResult`, and failures read "Subprocess exited with code…".

## 0.13.0

### Minor Changes

- Breaking: `fetchUrl` (ky) replaces `fetchWithRetry`, and MDX component checks parse with Sätteri, a new optional peer. Commit dates handle non-ASCII paths, and an aborted subprocess that ignores SIGTERM is stopped after 5 s.

## 0.12.0

### Minor Changes

- Breaking: prefixed environment variables, `withAstroModules` unexported, Vite resolved from Astro instead of a peer; `findWorkspaceRoot` works without pnpm

## 0.11.0

### Minor Changes

- `--json` writes its events to stdout, with `log.data` as a `data` event, so `--json | jq` reads the stream without `2>&1`.

### Patch Changes

- `formatDuration` reads hours and minutes from an hour up (`9h 26m`, not `566m 17s`).

## 0.10.1

### Patch Changes

- Speed up `getEntryCommitDates` by giving `git log` one pathspec per repository; a progress that finishes inside its render interval reports the rate of the whole run.

## 0.10.0

### Minor Changes

- Share one Vite server per command; add `signal` to `fetchWithRetry`, which also retries network failures; add `capture` to `runChild` and `label` to `checkComponentTargets`; keep every repeated step warning and skip; speed up `getEntryCommitDates`.

## 0.9.0

### Minor Changes

- Add `readChild` to capture a child's output, and `env`, `input`, `onLine` (replacing `filter`) and `describe` on `runChild`; `withStep` takes `describe`, its `Step` gains `warn(detail)` and `skip(reason)`, and `end` lists warned and skipped steps; every status close carries `durationMs`; nested events carry `parent`; a leading `--` is dropped; `plain` progress prints at each tenth; `withStatus` is removed in favour of `withSpinner`.
- Add the shared content checks (`checkReferences`, `checkEntryIds`, `checkComponentProps`, `checkComponentTargets`) with their MDX helpers, `getEntryCommitDates`, `fetchWithRetry`, and a `severity` option on `toValidationResult`; each check locates an issue as `file:line`.

## 0.8.0

### Minor Changes

- Add `step.warn()` to `withStep`; a step's closing status carries `durationMs`, `runValidations` takes `(names, checks, { only })` and defaults to the command's signal, and durations under a second read in milliseconds.

## 0.7.0

### Minor Changes

- Add `withStep` and positional `choices`; `runChild` defaults to the command's signal, nested commands skip their title and footer, nested `log.data` arrives as a `data` event, a failed child names its command, and a zero-width terminal renders `plain`.

## 0.6.0

### Minor Changes

- Add `runChild`, which runs a child process as a step and keeps its output off stdout; under `--json` its lines arrive as `output` events. It replaces `$({ stdio: 'inherit' })` for build, check and test steps, and a hand-piped filter such as resonance's `runWrangler`. A child step's status `start` event carries its `argv`.

## 0.5.0

### Minor Changes

- `createProgress` requires its `total` again and `setTotal` is gone: its only callers now learn the total before the run starts. A JSON `progress` event always carries `total`.

## 0.4.1

### Patch Changes

- A positional marked `required: true` types as present, so `const [id] = positionals` reads a `string` and a `[id = '']` default can go.

## 0.4.0

### Minor Changes

- Add content validation: `runValidations` runs a project's checks and reports each result as command output, structured under `--json`.

## 0.3.1

### Patch Changes

- `createProgress` takes its `total` later through `setTotal`, counting without one until then (a JSON `progress` event omits `total` until it is known). A positional marked `required: true` reads `<name>` in the usage line, and a run without it fails with "See --help".

## 0.3.0

### Minor Changes

- `log`, `Status` and `Progress` members can be passed as values under `@typescript-eslint/unbound-method`; export the `Status` and `Progress` types.

## 0.2.1

### Patch Changes

- `UserError` detail, and fixes from spectralcodex.

## 0.2.0

### Minor Changes

- Single entry point, `UserError`, report output, and fixes from integrating into spectralcodex.

## 0.1.0

### Minor Changes

- First release: a project-bound command runner, output through `pretty`, `plain` and `json` reporters, progress and status helpers, `findWorkspaceRoot`, and a `/astro` bridge (`withAstroModules`, `withAstroContent`, `getCollectionEntries`) for reading `astro:content` from scripts.
