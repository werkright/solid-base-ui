# Changelog

Changes per release, taken from the git history of [werkright/solid-base-ui](https://github.com/werkright/solid-base-ui/commits/main).

## 0.1.3 (2026-12-16)

- Positioners shift the popup inside the collision boundary like Base UI's `shift` and `limitShift`. `collisionPadding`, `collisionBoundary`, `sticky` and `disableAnchorTracking` now take effect in Popover, Tooltip, PreviewCard, Menu, ContextMenu, Menubar, Select, Combobox, Autocomplete, NavigationMenu and Toast. The arrow and `--transform-origin` follow the shift. `collisionAvoidance` accepts `side: "shift"`.
- A modal Menu renders Base UI's internal backdrop, which blocks outside presses and hover with the trigger cut out. Menubar cuts out the whole bar, ContextMenu covers the page. `modal={false}` and menus opened on hover stay non modal.
- Toast's anchored `--available-height` subtracts `sideOffset` and the collision padding like Base UI.

## 0.1.2 (2026-12-16)

- API parity with Base UI v1.9 is checked in CI by `bun run parity`, which compares every part, prop, state field, data attribute and CSS variable with Base UI's source. It reports nothing missing.
- Portal renders a `<div data-base-ui-portal>` that takes `class`, `style` and `render`. The dialog family keeps the `<dialog>` as its portal.
- Positioners and popups set `data-anchor-hidden`, arrows set `data-uncentered` and respect `arrowPadding`. Select, Combobox and Autocomplete triggers set `data-required`.
- Toast's Positioner sets the anchor and available size CSS variables.
- `Field.Control` works with `<textarea>` and `<select>` through `render`.
- `mergeProps` exports `mergeClassNames` and `makeEventPreventable`.
- Documentation for every module, adapted from the Base UI docs.

## 0.1.1 (2026-12-16)

- Release with no code changes over 0.1.0.

## 0.1.0 (2026-12-16)

- First release, under the scoped name `@werkright/solid-base-ui`. npm refused the unscoped name `solid-base-ui` as too similar to an existing package.
- README describes the Base UI v1.9 API on native web features.

- All Base UI v1.9 modules ported to Solid 2, each with an end to end spec. Every module renders on the server and hydrates.
- Popups mount through a real portal into `document.body`. Nested popups stay in place inside their parent's portal.
- Server rendering runs without errors or signal writes, and the e2e run fails on any server log problem or console warning.
- The full e2e suite passes in Chromium, Firefox and WebKit. Select measures its alignment without running animations and rounds for whole pixel scrolling. A modal Popover blocks outside hover and press with a backdrop, like Base UI.
- End to end tests run on every branch push. CI runs Chromium, Firefox and WebKit through Playwright and real Safari through safaridriver.

## 2026-12-15, first primitives

- Button, Input, Field, Toggle, ToggleGroup, Select, Menu and Collapsible on native elements, under the working name `solid-base-ui`.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
