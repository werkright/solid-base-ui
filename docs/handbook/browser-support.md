# Browser support

Which browsers are supported, and which native features the components rely on.

## The floor

| Browser | Minimum version |
| --- | --- |
| Chrome (and other Chromium browsers) | 159 |
| Firefox | 162 |
| Safari | 27.3 |

These were the current stable releases in December 2026. There are no polyfills and no fallbacks for older browsers. Older versions are not supported and may break.

The rule behind the floor is simple. A feature carries behavior only when all three engines ship it. A feature that only Chrome ships may be used only where its absence changes nothing but polish.

Base UI supports a much older floor (Baseline Widely Available at its last major release). That is the main reason it needs JavaScript for positioning, focus trapping and layering, and this library does not.

## Native features that carry behavior

| Feature | Chrome | Firefox | Safari | Used for |
| --- | --- | --- | --- | --- |
| Popover API, `popover="manual"` | | | | Every popup sits in the top layer, no portal or z-index math. |
| `showPopover({ source })` and the implicit anchor | 133 | 144 (anchor 147) | 26 | Anchoring a popup to the trigger that opened it. |
| `<dialog>` with `showModal()`, `closedby`, `requestClose()`, cancelable `cancel` | 134 | 141 | 27.3 | Dialog, AlertDialog and Drawer. Focus trap, inert page and Escape. |
| `CloseWatcher` | 126 | 149 | 27.3 | Escape and the Android back gesture for popups. Where it is missing the library listens for Escape itself, so popups also work in Safari 26 to 27.2. |
| CSS anchor positioning (`position-area`, `position-try-fallbacks`, `anchor-size()`, `position-visibility`) | 125 | 147 | 26 | Positioner parts, instead of Floating UI. |
| `@starting-style` and `transition-behavior: allow-discrete` | 117 | 129 | 17.5 | Enter animations. |
| `element.getAnimations()` | | | | Waiting for exit animations before hiding a part. |
| `hidden="until-found"` and `beforematch` | 102 | 148 | 26.2 (partial) | Collapsible and Accordion `hiddenUntilFound`. |
| `scrollbar-width` | | | | Hiding native scrollbars in Scroll Area and Select without a `<style>` element. |
| `field-sizing` and `:user-invalid` | 123 | 152 | 26.2 | Available for styling Input and Field. |
| Same document view transitions | 111 | 144 | 18 | Optional polish in your own code. |

Empty cells are features that shipped in all three engines long before the floor.

Light dismiss (closing a popup on an outside press) is implemented by the library on top of `popover="manual"`. A native `popover="auto"` hides at once, which would cut off exit animations.

## Chrome only features, polish at most

These are not used for behavior. Some are fine in your own CSS as progressive enhancement.

- `interestfor` (Safari opposes it)
- `focusgroup`, so roving focus in Menu, Tabs, Toolbar and others stays JavaScript
- anchored container queries (`@container anchored(fallback)`), so `data-side` and `data-align` are measured from layout instead
- customizable select (`appearance: base-select`), so Select is a custom listbox on a popover
- `calc-size()` and `interpolate-size`, so panel heights are measured into `--collapsible-panel-height` and `--accordion-panel-height`
- `scroll-state()` queries, `::scroll-marker` and `::scroll-button`
- `overlay` (removal proposed), so exit animations wait on `getAnimations()` instead of transitioning `overlay`
- `reading-flow`, `scrollIntoView({ container })` and element scoped view transitions

`moveBefore()` is missing in Safari. `if()` and `@function` are missing in Firefox.

## Not shipped anywhere yet

Native menu elements (`<menulist>`, `<menuitem>`), tabs, combobox, filterable select, toast and navigation menu have no native element in any engine. Native menu elements are a WHATWG stage 3 proposal that Chrome targets for version 162. These components stay custom until all three engines ship them.

## Testing

Every module is tested end to end in Chromium, Firefox and WebKit through Playwright, plus a smoke run in real Safari through safaridriver. The Safari job does not block CI yet, because hosted macOS runners lag behind Safari releases.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
