# @werkright/solid-base-ui

The [Base UI](https://base-ui.com) v1.9 API for SolidJS 2, built on what browsers now do natively. Same parts, props, state, data attributes and CSS variables as Base UI, so components written for Base UI (shadcn's base styles included) port to Solid with only Solid syntax changes.

Zero runtime dependencies besides `solid-js` and `@solidjs/web`. Not affiliated with MUI or Base UI.

## What the browser does instead of JavaScript

| Concern | Base UI (React) | solid-base-ui |
| --- | --- | --- |
| Positioning | Floating UI | CSS anchor positioning (`position-area`, `position-try-fallbacks`, `anchor-size()`) |
| Layering and portals | portals, z-index, focus guards | the top layer (`popover="manual"`, `<dialog>`) plus a body portal |
| Focus trap and inert page | JavaScript focus manager | `<dialog>.showModal()` |
| Escape and back gesture | dismiss stack | `CloseWatcher` |
| Controlled state, stores | React hooks | Solid signals |

## Browser support

Current stable releases only, no polyfills: Chrome 159, Firefox 162, Safari 27.3 and newer. Older browsers are not supported.

## Install

```sh
bun add @werkright/solid-base-ui
```

Peer dependencies are `solid-js` and `@solidjs/web` 2.x. The package ships source under the `solid` export condition, so `@solidjs/vite-plugin` compiles it with your app's settings (client, server or hydratable).

## Use

```tsx
import { Menu } from "@werkright/solid-base-ui/menu";

<Menu.Root>
  <Menu.Trigger class="btn">Options</Menu.Trigger>
  <Menu.Portal>
    <Menu.Positioner sideOffset={4}>
      <Menu.Popup class="menu data-open:animate-in data-closed:animate-out">
        <Menu.Item onClick={rename}>Rename</Menu.Item>
        <Menu.Item onClick={remove}>Delete</Menu.Item>
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>;
```

Every module is its own entry point (`@werkright/solid-base-ui/select`, `@werkright/solid-base-ui/dialog`, `@werkright/solid-base-ui/use-render` and so on), matching Base UI's module names.

## Differences from Base UI

- Solid uses `class` instead of `className`. `class` and `style` also accept a function of the part's state.
- `render` takes a function `(props, state) => JSX`, a tag name, or a JSX element. The element form spreads props onto an already created node and therefore works in the browser only. Use the function form for server rendered parts.
- Popup content is not rendered on the server, as in Base UI.

## Testing

Every module is covered by end to end tests in Chromium, Firefox and WebKit, each page server rendered and hydrated, failing on any console warning or server error, plus a smoke run in real Safari.

## License

MIT
