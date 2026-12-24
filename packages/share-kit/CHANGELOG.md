# @xsynaptic/share-kit

## 0.11.0

### Minor Changes

- Add a `stylesheet` option to `defineShareKit()`, a URL or a loader function, to load the dialog's styles on first use instead of with the page.

## 0.10.0

### Minor Changes

- An icon can be a `ShareKitIconShape` as well as a bare path, to draw it from another grid, with several paths, or as an outline.

## 0.9.1

### Patch Changes

- Drop the pseudo-elements from the dialog's `box-sizing` reset; `:where()` can't match them, so they never applied.

## 0.9.0

### Minor Changes

- Remove `classNames`; restyle the dialog through its `share-kit-*` classes instead. Tokens now work when set on any ancestor, and `--share-kit-focus-ring` sets the focus ring.

## 0.8.0

### Minor Changes

- Destination labels no longer break mid-word, and on phones the destination row always shows part of the next tile, so it's clear the row scrolls. The title no longer shows a focus ring when the dialog opens. Adds a `title` class role, `--share-kit-backdrop-filter` and the `ShareKitDestinationHintKey` type. Browser support now starts at Chrome 122 and Safari 17.4, the first versions where `--share-kit-backdrop` reaches the backdrop.

## 0.7.0

### Minor Changes

- Remove `shareKitMessages` and its icon; drop `messages` from your destinations, icons and strings, since Anywhere opens the same share sheet. The dialog widens to fit its destinations on one row, up to 52rem. Images take their shape when they all share one, a lone image drops its label, and the Images section hides when no image loads. Counts group digits for the payload's locale. Adds `--share-kit-backdrop`, `--share-kit-font-display` and the `ShareKitDestinationStringKey` type, and any host focus rule now overrides the focus ring.

## 0.6.0

### Minor Changes

- Drop the More button: `settings.destinations` is now the only list, so merge `destinationsMore` into it, and remove the `more` icon and string from your overrides. Buttons show a press, and a copy button's own Copied label is no longer repeated in the footer. Closing the dialog while its QR code loads no longer leaves an invisible modal blocking the page, and `<share-kit hidden>` stays hidden.

## 0.5.0

### Minor Changes

- Rework the dialog's layout and wording:

  - The text field is called Text, or Title for Reddit, and disappears for Story, where the link is the whole post
  - The link row comes last, copies the link tagged for the chosen destination, and holds the QR code behind an Open on phone button
  - On a computer, Instagram and Story save the suggested image and copy the text
  - Mastodon opens its official share page, which asks for the reader's server
  - Help lines say what the reader has to do next, including one for the images
  - A trigger can open the dialog on a chosen destination, and a dialog with one destination drops the destination row
  - When several dialogs share an open hash, only the first opens
  - The destination row wraps on wide screens and scrolls under a fade on narrow ones
  - Smaller fixes: Reset appears only after an edit, the counter shows how far over the limit the text is, images offer Share only on phones, image labels sit above the images, and the default blue is softer

  Some wording keys are renamed or added, so check any strings you override, and drop the QR icon from your icons, since nothing uses it now.

## 0.4.0

### Minor Changes

- `share-kit:action` now fires when a share or save finishes, with an `outcome` that says how it went. LINE is built in as `shareKitLine`. Copy link moves up under the caption. X captions count a bare domain like `example.com` as a link, as X does.

## 0.3.0

### Minor Changes

- Hosts register their destinations, built-in or their own, through `defineShareKit({ destinations })`; images carry an `id` in place of `role`, the `data-can` token `handheld` is now `mobile`, and icons can load lazily

## 0.2.1

### Patch Changes

- Mastodon captions count an emoji sequence as one character, as Mastodon's composer does

## 0.2.0

### Minor Changes

- `defineShareKit` no longer bundles brand icons: pass the ones you show, plus `shareKitInterfaceIcons` for the dialog's own
- A hash-opened dialog's `open` event now reaches listeners added after `defineShareKit()`, and `shareKitStringDefaults` is no longer exported

## 0.1.0

### Minor Changes

- Initial release
