# @werkright/solid-base-ui

[![npm](https://img.shields.io/npm/v/@werkright/solid-base-ui)](https://www.npmjs.com/package/@werkright/solid-base-ui)
[![License MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/werkright/solid-base-ui/blob/main/LICENSE)
[![E2E](https://github.com/werkright/solid-base-ui/actions/workflows/e2e.yml/badge.svg)](https://github.com/werkright/solid-base-ui/actions/workflows/e2e.yml)

Unstyled, accessible components for SolidJS 2 with the [Base UI](https://base-ui.com) v1.9 API, built on what browsers now do natively. Same parts, props, state, data attributes and CSS variables as Base UI, so components written for Base UI (shadcn's Base UI styles included) port to Solid with only Solid syntax changes.

No runtime dependencies besides `solid-js` and `@solidjs/web`. Not affiliated with MUI or Base UI.

[Documentation](https://github.com/werkright/solid-base-ui/blob/main/docs/README.md)

## Install

```sh
bun add @werkright/solid-base-ui
```

Peer dependencies are `solid-js` and `@solidjs/web` 2.x. The package ships source under the `solid` export condition, so `@solidjs/vite-plugin` compiles it with your app's settings (client, server or hydratable).

Every module is its own entry point, such as `@werkright/solid-base-ui/select` or `@werkright/solid-base-ui/use-render`, matching Base UI's module names.

With Tailwind 4 and shadcn's Base UI styles, import the state variants (`data-open:`, `data-checked:`, `data-horizontal:` and the rest, as in shadcn's own `tailwind.css`) once in your stylesheet:

```css
@import "@werkright/solid-base-ui/tailwind.css";
```

## Quick start

```tsx
import { Popover } from "@werkright/solid-base-ui/popover";

export default function Notifications() {
  return (
    <Popover.Root>
      <Popover.Trigger class="button">Notifications</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8}>
          <Popover.Popup class="popup">
            <Popover.Arrow class="arrow" />
            <Popover.Title class="title">Notifications</Popover.Title>
            <Popover.Description>You are all caught up. Good job!</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
```

The components are unstyled. Style them with `class`, the `data-*` state attributes and the CSS variables listed on each component page. See the [quick start](https://github.com/werkright/solid-base-ui/blob/main/docs/overview/quick-start.md) for a full example with CSS.

## Components

| Component | Module | Description |
| --- | --- | --- |
| [Accordion](https://github.com/werkright/solid-base-ui/blob/main/docs/components/accordion.md) | `accordion` | A set of collapsible panels with headings. |
| [Alert Dialog](https://github.com/werkright/solid-base-ui/blob/main/docs/components/alert-dialog.md) | `alert-dialog` | A dialog that requires a user response to proceed. |
| [Autocomplete](https://github.com/werkright/solid-base-ui/blob/main/docs/components/autocomplete.md) | `autocomplete` | An input that suggests options as you type. |
| [Avatar](https://github.com/werkright/solid-base-ui/blob/main/docs/components/avatar.md) | `avatar` | An easily stylable avatar component. |
| [Button](https://github.com/werkright/solid-base-ui/blob/main/docs/components/button.md) | `button` | A button component that can be rendered as another tag or focusable when disabled. |
| [Checkbox](https://github.com/werkright/solid-base-ui/blob/main/docs/components/checkbox.md) | `checkbox` | An easily stylable checkbox component. |
| [Checkbox Group](https://github.com/werkright/solid-base-ui/blob/main/docs/components/checkbox-group.md) | `checkbox-group` | Provides shared state to a series of checkboxes. |
| [Collapsible](https://github.com/werkright/solid-base-ui/blob/main/docs/components/collapsible.md) | `collapsible` | A collapsible panel controlled by a button. |
| [Combobox](https://github.com/werkright/solid-base-ui/blob/main/docs/components/combobox.md) | `combobox` | An input combined with a list of predefined items to select. |
| [Context Menu](https://github.com/werkright/solid-base-ui/blob/main/docs/components/context-menu.md) | `context-menu` | A menu that appears at the pointer on right click or long press. |
| [Dialog](https://github.com/werkright/solid-base-ui/blob/main/docs/components/dialog.md) | `dialog` | A popup that opens on top of the entire page. |
| [Drawer](https://github.com/werkright/solid-base-ui/blob/main/docs/components/drawer.md) | `drawer` | A panel that slides in from the edge of the screen. |
| [Field](https://github.com/werkright/solid-base-ui/blob/main/docs/components/field.md) | `field` | A component that provides labeling and validation for form controls. |
| [Fieldset](https://github.com/werkright/solid-base-ui/blob/main/docs/components/fieldset.md) | `fieldset` | A native fieldset element with an easily stylable legend. |
| [Form](https://github.com/werkright/solid-base-ui/blob/main/docs/components/form.md) | `form` | A native form element with consolidated error handling. |
| [Input](https://github.com/werkright/solid-base-ui/blob/main/docs/components/input.md) | `input` | A native input element that automatically works with [Field](https://github.com/werkright/solid-base-ui/blob/main/docs/components/field.md). |
| [Menu](https://github.com/werkright/solid-base-ui/blob/main/docs/components/menu.md) | `menu` | A list of actions in a dropdown, enhanced with keyboard navigation. |
| [Menubar](https://github.com/werkright/solid-base-ui/blob/main/docs/components/menubar.md) | `menubar` | A menu bar providing commands and options for your application. |
| [Meter](https://github.com/werkright/solid-base-ui/blob/main/docs/components/meter.md) | `meter` | A graphical display of a numeric value within a range. |
| [Navigation Menu](https://github.com/werkright/solid-base-ui/blob/main/docs/components/navigation-menu.md) | `navigation-menu` | A collection of links and menus for website navigation. |
| [Number Field](https://github.com/werkright/solid-base-ui/blob/main/docs/components/number-field.md) | `number-field` | A numeric input element with increment and decrement buttons, and a scrub area. |
| [OTP Field](https://github.com/werkright/solid-base-ui/blob/main/docs/components/otp-field.md) | `otp-field` | A one time password input composed of individual character slots. |
| [Popover](https://github.com/werkright/solid-base-ui/blob/main/docs/components/popover.md) | `popover` | An accessible popup anchored to a button. |
| [Preview Card](https://github.com/werkright/solid-base-ui/blob/main/docs/components/preview-card.md) | `preview-card` | A link that shows a preview of its destination without interrupting keyboard or screen reader navigation. |
| [Progress](https://github.com/werkright/solid-base-ui/blob/main/docs/components/progress.md) | `progress` | Displays the status of a task that takes a long time. |
| [Radio](https://github.com/werkright/solid-base-ui/blob/main/docs/components/radio.md) | `radio` | A radio button that is part of a [Radio Group](https://github.com/werkright/solid-base-ui/blob/main/docs/components/radio-group.md). |
| [Radio Group](https://github.com/werkright/solid-base-ui/blob/main/docs/components/radio-group.md) | `radio-group` | Provides shared state to a series of radio buttons. |
| [Scroll Area](https://github.com/werkright/solid-base-ui/blob/main/docs/components/scroll-area.md) | `scroll-area` | A native scroll container with custom scrollbars. |
| [Select](https://github.com/werkright/solid-base-ui/blob/main/docs/components/select.md) | `select` | A common form component for choosing a predefined value in a dropdown menu. |
| [Separator](https://github.com/werkright/solid-base-ui/blob/main/docs/components/separator.md) | `separator` | A separator element accessible to screen readers. |
| [Slider](https://github.com/werkright/solid-base-ui/blob/main/docs/components/slider.md) | `slider` | An easily stylable range input. |
| [Switch](https://github.com/werkright/solid-base-ui/blob/main/docs/components/switch.md) | `switch` | A control that indicates whether a setting is on or off. |
| [Tabs](https://github.com/werkright/solid-base-ui/blob/main/docs/components/tabs.md) | `tabs` | A component for toggling between related panels on the same page. |
| [Toast](https://github.com/werkright/solid-base-ui/blob/main/docs/components/toast.md) | `toast` | Generates toast notifications. |
| [Toggle](https://github.com/werkright/solid-base-ui/blob/main/docs/components/toggle.md) | `toggle` | A two state button that can be on or off. |
| [Toggle Group](https://github.com/werkright/solid-base-ui/blob/main/docs/components/toggle-group.md) | `toggle-group` | Provides a shared state to a series of toggle buttons. |
| [Toolbar](https://github.com/werkright/solid-base-ui/blob/main/docs/components/toolbar.md) | `toolbar` | A container for grouping a set of buttons and controls. |
| [Tooltip](https://github.com/werkright/solid-base-ui/blob/main/docs/components/tooltip.md) | `tooltip` | A popup that appears when an element is hovered or focused, showing a hint for sighted users. |
| [useMediaQuery (unstable)](https://github.com/werkright/solid-base-ui/blob/main/docs/components/unstable-use-media-query.md) | `unstable-use-media-query` | Whether a CSS media query matches, server rendering safe. |

Utilities are [useRender](https://github.com/werkright/solid-base-ui/blob/main/docs/utils/use-render.md), [mergeProps](https://github.com/werkright/solid-base-ui/blob/main/docs/utils/merge-props.md), [DirectionProvider](https://github.com/werkright/solid-base-ui/blob/main/docs/utils/direction-provider.md) and [CSPProvider](https://github.com/werkright/solid-base-ui/blob/main/docs/utils/csp-provider.md). The handbook covers [styling](https://github.com/werkright/solid-base-ui/blob/main/docs/handbook/styling.md), [animation](https://github.com/werkright/solid-base-ui/blob/main/docs/handbook/animation.md), [composition](https://github.com/werkright/solid-base-ui/blob/main/docs/handbook/composition.md), [customization](https://github.com/werkright/solid-base-ui/blob/main/docs/handbook/customization.md), [forms](https://github.com/werkright/solid-base-ui/blob/main/docs/handbook/forms.md), [TypeScript](https://github.com/werkright/solid-base-ui/blob/main/docs/handbook/typescript.md) and [server rendering](https://github.com/werkright/solid-base-ui/blob/main/docs/handbook/ssr.md).

## How it differs from Base UI

### The browser does the work

| Concern | Base UI (React) | solid-base-ui |
| --- | --- | --- |
| Positioning | Floating UI | CSS anchor positioning (`position-area`, `position-try-fallbacks`, `anchor-size()`) |
| Layering | portals, z-index, focus guards | the top layer (`popover="manual"`, `<dialog>`) plus a body portal |
| Focus trap and inert page | JavaScript focus manager | `<dialog>.showModal()` |
| Escape and back gesture | dismiss stack | `CloseWatcher` |
| Exit animations | detects CSS and some Motion animations | waits on `getAnimations()`, any CSS or Web Animations API animation |
| Hidden scrollbars | injected `<style>` element | `scrollbar-width: none` |
| Controlled state | React hooks | Solid signals |

### The `render` prop

`render` takes a function, a tag name or a JSX element.

| Form | Example | Server rendering |
| --- | --- | --- |
| Function | `render={(props, state) => <a {...props} />}` | yes |
| Tag name | `render="h2"` | yes |
| JSX element | `render={<a href="/jobs" />}` | browser only |

The element form spreads the props onto an already created node, so it only works in the browser. Use the function form for anything that is server rendered. See [composition](https://github.com/werkright/solid-base-ui/blob/main/docs/handbook/composition.md).

### Solid conventions

- `class` instead of `className`. `class` and `style` also accept a function of the part's state, and `class` accepts Solid's object and array forms.
- Controlled props take values (`open={open()}`), change handlers receive `(value, eventDetails)` as in Base UI.
- `useDirection()` returns an accessor. `mergeProps` composes refs and keeps getters, so its result stays reactive.
- Popup content is not rendered on the server, as in Base UI.

Every component page ends with a "Differences from Base UI" section.

## Browser support

Current stable releases only, Chrome 159, Firefox 162 and Safari 27.3 and newer, without polyfills. A native feature carries behavior only when all three engines ship it. See [browser support](https://github.com/werkright/solid-base-ui/blob/main/docs/handbook/browser-support.md) for the feature list.

## Testing

- End to end tests for every module run in Chromium, Firefox and WebKit through Playwright. Each fixture is server rendered and hydrated, and a test fails on any console warning or server error. A smoke run covers real Safari through safaridriver.
- An API parity checker (`bun run parity`) compares every part, prop, state field, data attribute and CSS variable with the Base UI v1.9 source and runs in CI. Deliberate differences are listed with a reason in `scripts/parity-allow.json`.
- `bun run typecheck` and `bun run lint` (oxlint with `eslint-plugin-solid`) gate every release.

## License

MIT, see [LICENSE](https://github.com/werkright/solid-base-ui/blob/main/LICENSE).

The API and documentation are adapted from [Base UI](https://github.com/mui/base-ui), MIT, Copyright (c) 2019 Material-UI SAS. This project is not affiliated with MUI or Base UI.
