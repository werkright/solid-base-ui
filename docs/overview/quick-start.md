# Quick start

A quick guide to getting started with solid-base-ui.

## Install the library

```sh
bun add @werkright/solid-base-ui
```

```sh
npm install @werkright/solid-base-ui
```

The peer dependencies are `solid-js` and `@solidjs/web` 2.x. There are no other runtime dependencies.

Every component is its own entry point, such as `@werkright/solid-base-ui/popover` or `@werkright/solid-base-ui/select`. The package is marked free of side effects, so your bundle contains only the modules you import.

## Set up

### Compile from source

The package ships TypeScript and JSX source under the `solid` export condition. `@solidjs/vite-plugin` resolves that condition and compiles the components with your app's own settings (client, server or hydratable). No extra configuration is needed in a Vite project that uses the Solid plugin.

### Portals and stacking

There is no portal or `z-index` setup. Every popup (Popover, Menu, Select, Tooltip and the others) is a `popover="manual"` element in the browser's top layer, and the dialog family uses `<dialog>` opened with `showModal()`. The top layer always paints above the page, so `z-index` in your styles cannot hide a popup.

`<Portal>` parts still exist and still move popup content to the end of `document.body` inside a `<div data-base-ui-portal>`, like Base UI. The dialog family is the exception, its Portal is the `<dialog>` itself. Keep them in your markup so the anatomy matches Base UI.

### Browser support

The floor is Chrome 159, Firefox 162 and Safari 27.3. Older browsers are not supported and no polyfills are shipped. See [Browser support](../handbook/browser-support.md).

## Assemble a component

This example imports [Popover](../components/popover.md), assembles its parts and styles them with plain CSS. The components are unstyled, so Tailwind, CSS Modules or any other styling approach works the same way.

```tsx
import { Popover } from "@werkright/solid-base-ui/popover";
import "./popover.css";

export default function ExamplePopover() {
  return (
    <Popover.Root>
      <Popover.Trigger class="button">Notifications</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8}>
          <Popover.Popup class="popup">
            <Popover.Arrow class="arrow" />
            <Popover.Title class="title">Notifications</Popover.Title>
            <Popover.Description class="description">
              You are all caught up. Good job!
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
```

```css
.button {
  display: flex;
  align-items: center;
  height: 2rem;
  padding: 0 0.75rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  font-size: 0.875rem;

  &:focus-visible {
    outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
    outline-offset: -1px;
  }
}

.popup {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-width: 500px;
  padding: 0.75rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  transform-origin: var(--transform-origin);
  transition:
    transform 100ms ease-out,
    opacity 100ms ease-out;

  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
    transform: scale(0.98);
  }
}

.arrow {
  display: block;
  position: relative;
  width: 12px;
  height: 6px;
  overflow: clip;

  &[data-side="top"] {
    bottom: -6px;
    rotate: 180deg;
  }

  &[data-side="bottom"] {
    top: -6px;
  }

  &::before {
    content: "";
    position: absolute;
    bottom: 0;
    left: 50%;
    box-sizing: border-box;
    width: calc(6px * sqrt(2));
    height: calc(6px * sqrt(2));
    border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
    background-color: light-dark(white, oklch(14.5% 0 0deg));
    transform: translate(-50%, 50%) rotate(45deg);
  }
}

.title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 700;
}

.description {
  margin: 0;
  font-size: 0.875rem;
  color: light-dark(oklch(43.9% 0 0deg), oklch(70.8% 0 0deg));
}
```

The CSS uses `light-dark()`, so it follows the page's `color-scheme`.

## Pre-styled components

[shadcn/ui](https://ui.shadcn.com/) ships styled components on top of Base UI. The parts, props, data attributes and CSS variables here match Base UI v1.9, so shadcn's Base UI examples port to Solid by changing `className` to `class` and the event and ref syntax to Solid's.

## Next steps

Continue with the [Handbook](../handbook/styling.md) for styling, animation and composition, or browse the [components](../README.md#components).

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
