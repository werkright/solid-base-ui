# solid-base-ui documentation

Documentation for [`@werkright/solid-base-ui`](https://www.npmjs.com/package/@werkright/solid-base-ui), unstyled SolidJS 2 components with the API of Base UI v1.9, built on native web platform features.

This project is not affiliated with, endorsed by or sponsored by MUI or the Base UI team. Base UI is a project of MUI. The API and large parts of this documentation are adapted from the [Base UI documentation](https://base-ui.com) under its MIT license, Copyright (c) 2019 Material-UI SAS.

## Overview

| Page | Description |
| --- | --- |
| [Quick start](./overview/quick-start.md) | Install the package and assemble a first component. |
| [Accessibility](./overview/accessibility.md) | What the components handle and what is left to you. |
| [About](./overview/about.md) | Goals, features and how the library relates to Base UI. |
| [Changelog](./overview/changelog.md) | Changes per release. |

## Handbook

| Page | Description |
| --- | --- |
| [Styling](./handbook/styling.md) | `class`, data attributes, CSS variables and `style`. |
| [Animation](./handbook/animation.md) | CSS transitions, keyframes and the Web Animations API. |
| [Composition](./handbook/composition.md) | The `render` prop and composing your own components. |
| [Customization](./handbook/customization.md) | Change events, `eventDetails` and controlled state. |
| [Forms](./handbook/forms.md) | Labels, validation, submission and server errors. |
| [TypeScript](./handbook/typescript.md) | Namespaced `Props`, `State` and event types. |
| [Server rendering](./handbook/ssr.md) | What renders on the server and how hydration works. |
| [Browser support](./handbook/browser-support.md) | The browser floor and the native features behind each component. |

## Components

| Component | Description |
| --- | --- |
| [Accordion](./components/accordion.md) | A set of collapsible panels with headings. |
| [Alert Dialog](./components/alert-dialog.md) | A dialog that requires a user response to proceed. |
| [Autocomplete](./components/autocomplete.md) | An input that suggests options as you type. |
| [Avatar](./components/avatar.md) | An easily stylable avatar component. |
| [Button](./components/button.md) | A button component that can be rendered as another tag or focusable when disabled. |
| [Checkbox Group](./components/checkbox-group.md) | Provides shared state to a series of checkboxes. |
| [Checkbox](./components/checkbox.md) | An easily stylable checkbox component. |
| [Collapsible](./components/collapsible.md) | A collapsible panel controlled by a button. |
| [Combobox](./components/combobox.md) | An input combined with a list of predefined items to select. |
| [Context Menu](./components/context-menu.md) | A menu that appears at the pointer on right click or long press. |
| [Dialog](./components/dialog.md) | A popup that opens on top of the entire page. |
| [Drawer](./components/drawer.md) | A panel that slides in from the edge of the screen. |
| [Field](./components/field.md) | A component that provides labeling and validation for form controls. |
| [Fieldset](./components/fieldset.md) | A native fieldset element with an easily stylable legend. |
| [Form](./components/form.md) | A native form element with consolidated error handling. |
| [Input](./components/input.md) | A native input element that automatically works with [Field](./components/field.md). |
| [Menu](./components/menu.md) | A list of actions in a dropdown, enhanced with keyboard navigation. |
| [Menubar](./components/menubar.md) | A menu bar providing commands and options for your application. |
| [Meter](./components/meter.md) | A graphical display of a numeric value within a range. |
| [Navigation Menu](./components/navigation-menu.md) | A collection of links and menus for website navigation. |
| [Number Field](./components/number-field.md) | A numeric input element with increment and decrement buttons, and a scrub area. |
| [OTP Field](./components/otp-field.md) | A one time password input composed of individual character slots. |
| [Popover](./components/popover.md) | An accessible popup anchored to a button. |
| [Preview Card](./components/preview-card.md) | A link that shows a preview of its destination without interrupting keyboard or screen reader navigation. |
| [Progress](./components/progress.md) | Displays the status of a task that takes a long time. |
| [Radio Group](./components/radio-group.md) | Provides shared state to a series of radio buttons. |
| [Radio](./components/radio.md) | A radio button that is part of a [Radio Group](./components/radio-group.md). |
| [Scroll Area](./components/scroll-area.md) | A native scroll container with custom scrollbars. |
| [Select](./components/select.md) | A common form component for choosing a predefined value in a dropdown menu. |
| [Separator](./components/separator.md) | A separator element accessible to screen readers. |
| [Slider](./components/slider.md) | An easily stylable range input. |
| [Switch](./components/switch.md) | A control that indicates whether a setting is on or off. |
| [Tabs](./components/tabs.md) | A component for toggling between related panels on the same page. |
| [Toast](./components/toast.md) | Generates toast notifications. |
| [Toggle Group](./components/toggle-group.md) | Provides a shared state to a series of toggle buttons. |
| [Toggle](./components/toggle.md) | A two state button that can be on or off. |
| [Toolbar](./components/toolbar.md) | A container for grouping a set of buttons and controls. |
| [Tooltip](./components/tooltip.md) | A popup that appears when an element is hovered or focused, showing a hint for sighted users. |
| [useMediaQuery (unstable)](./components/unstable-use-media-query.md) | Whether a CSS media query matches, server rendering safe. |

## Utilities

| Utility | Description |
| --- | --- |
| [useRender](./utils/use-render.md) | Give your own components a `render` prop. |
| [mergeProps](./utils/merge-props.md) | Merge props with chained handlers, composed refs and combined classes. |
| [Direction Provider](./utils/direction-provider.md) | Right to left behavior for the components. |
| [CSP Provider](./utils/csp-provider.md) | A nonce for inline scripts under a Content Security Policy. |

## Conventions in these docs

- Every module is its own entry point, `@werkright/solid-base-ui/<module>`.
- Examples use Solid 2. Props are read, not destructured, `class` replaces `className`, and controlled examples use signals.
- `render` examples use the function form, `render={(props) => <a {...props} />}`, because it renders on the server.
- Each page ends with a "Differences from Base UI" section wherever the behavior or API differs.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
