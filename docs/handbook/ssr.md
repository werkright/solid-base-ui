# Server rendering

How the components render on the server and hydrate in the browser.

Every component renders on the server and hydrates without warnings. The package ships source, and `@solidjs/vite-plugin` compiles it with your app's settings, so the same components work in a client only app, a server rendered app with `ssr: true`, or Solid's start mode.

## What is rendered on the server

Everything outside popups is rendered into the HTML. Triggers, inputs, labels, tabs, accordions, sliders and the rest are in the server markup, with their state data attributes, ARIA attributes and `id` relations.

Popup content is not server rendered. Everything inside a `<Portal>` part (Popover, Menu, Select, Tooltip, Dialog, Drawer and the other popups) is created in the browser after hydration, as in Base UI. A popup with `defaultOpen` or `open` set opens once the page hydrated. Content that search engines or users without JavaScript must see belongs outside a popup.

Open Collapsible and Accordion panels are part of the server markup. Closed panels are only rendered with `keepMounted` or `hiddenUntilFound`. With `hiddenUntilFound` the panel gets `hidden="until-found"`, so its text is in the HTML and reachable by find in page.

## The render prop on the server

`render` has three forms, and two of them render on the server.

| Form | Example | Server rendering |
| --- | --- | --- |
| Function | `render={(props, state) => <a {...props} />}` | yes |
| Tag name | `render="h2"` | yes |
| JSX element | `render={<a href="/jobs" />}` | browser only |

The element form creates a DOM node first and then spreads the part's props onto it. On the server there is no DOM node to spread onto, so the part falls back to its default element and the client would not match it during hydration. Use the function form in anything that renders on the server.

```tsx
<Menu.Trigger render={(props) => <MyButton size="md" {...props} />}>Open</Menu.Trigger>
```

## Nothing touches the browser during render

No component reads `window`, `document`, `navigator`, layout or `matchMedia` while it renders on the server. Measuring, positioning, focus and listeners run in effects, `onSettled` and event handlers, which only run in the browser, and the few reads during a client render sit behind `isServer`. Server rendering therefore needs no globals, shims or `isServer` checks on your side.

Keep the same rule in your own `render` functions and `class` or `style` functions. They run on the server too.

## Before hydration

Between the first paint and hydration the server HTML is static. Two things help it look right.

- State is in the markup. Data attributes such as `data-checked`, `data-active` or `data-disabled` and CSS variables are rendered on the server, so CSS that targets them applies on first paint.
- `<Tabs.Indicator>` renders a small inline script next to itself. It measures the active tab and sets the indicator's CSS variables before hydration, so the indicator does not jump. The client removes the script once hydration settled. Under a strict Content Security Policy give it a nonce with [CSPProvider](../utils/csp-provider.md).

Event handlers attach during hydration, so triggers and controls respond once the page hydrated.

## Ids

Generated ids come from Solid's `createUniqueId`, which produces the same value on the server and the client. Relations such as `aria-labelledby` and `aria-describedby` therefore match after hydration. Pass your own `id` where you need a stable one, for example for links or tests.

## Media queries

`useMediaQuery` from `@werkright/solid-base-ui/unstable-use-media-query` returns a server value during server rendering and during hydration, and switches to the live value afterwards. The server value is `defaultMatches` (default `false`), or the result of `ssrMatchMedia` when you pass one. `noSsr` reads the live value during hydration too, for values used only on the client.

## How this is tested

The end to end suite renders every component fixture on the server with `@solidjs/vite-plugin` in start mode and loads it in Chromium, Firefox and WebKit. Each test checks that the fixture was in the server HTML, then hydrates it and fails on any console error or warning in the browser (hydration mismatches included) and on any error or Solid diagnostic in the server log.

## Differences from Base UI

- The JSX element form of `render` is browser only. In Base UI, React clones the element on the server as well.
- Base UI renders some pre hydration scripts and inline `<style>` elements. Here the Tabs indicator script is the only inline script, and there are no inline style elements.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
