# Accessibility

How solid-base-ui handles accessibility, and what your application still has to do.

The components handle ARIA attributes, roles, pointer interactions, keyboard navigation and focus management. Where the browser already provides the behavior natively, the component uses the native feature instead of reimplementing it. Modal dialogs use `<dialog>` with `showModal()`, which makes the rest of the page inert and keeps focus inside without a JavaScript focus trap. Escape and the Android back gesture reach popups through `CloseWatcher`.

This page highlights the main accessibility features and the places where you need to add to the library.

## Keyboard navigation

The components follow the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) for keyboard support. This matters for users who cannot use a pointer, and for users who simply prefer the keyboard.

Many components support the arrow keys, alphanumeric keys, <kbd>Home</kbd>, <kbd>End</kbd>, <kbd>Enter</kbd> and <kbd>Esc</kbd>. Roving focus in composite widgets (Menu, Tabs, Toolbar, RadioGroup and others) is implemented in JavaScript, because the native `focusgroup` attribute ships in Chrome only.

## Focus management

The components move focus after an interaction on their own. Popups accept `initialFocus` and `finalFocus` on their Popup part to choose which element gets focus when they open and close.

Showing focus is your job. Style `:focus-visible` (or `:focus`) on every interactive part. WCAG has [guidelines on focus appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance).

## Color contrast

Every foreground element needs enough contrast against its background. Unless your application has strict requirements around current standards, consider [APCA](https://apcacontrast.com/).

## Accessible labels

Form, Input, Field and Fieldset associate labels, descriptions and errors with their controls automatically. A native `<label>` works too.

Custom controls often need an accessible name from `alt`, `aria-label` or `aria-labelledby`. WAI-ARIA describes [how accessible names are computed](https://www.w3.org/TR/wai-aria-1.2/#namecalculation). The [Forms handbook](../handbook/forms.md) lists which label part to use for each control.

### Server rendering and ARIA relations

Relations between parts use `id` based attributes such as `aria-labelledby` and `aria-describedby`, not ARIA element reflection. A label and its control are therefore linked in the server rendered HTML before any script runs. Relations to popup content such as `aria-controls` appear once the popup is mounted, since popup content is not server rendered.

## Testing

Every module has an end to end suite that runs in Chromium, Firefox and WebKit. The specs drive the components with the keyboard and pointer and check roles and ARIA attributes, on pages that were server rendered and hydrated. A smoke run also covers real Safari. Screen reader testing is not automated, so test the flows that matter to you with the screen readers your users have.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
