# useMediaQuery (unstable)

Whether a CSS media query matches, as a reactive accessor that is safe to server render.

The module name carries `unstable` like in Base UI. Its API may change in a minor release.

```tsx
import { useMediaQuery } from "@werkright/solid-base-ui/unstable-use-media-query";

export default function Layout() {
  const wide = useMediaQuery("(min-width: 800px)");
  return <p>{wide() ? "Wide layout" : "Narrow layout"}</p>;
}
```

The accessor follows the query list's `change` events. The query can be a string or an accessor of one, and a leading `@media` is stripped.

## Server rendering and hydration

On the server, and during hydration, the accessor returns the server value, so the hydrated markup matches the server HTML. Once hydration settled it switches to the live value. The server value is `defaultMatches` (default `false`), or the result of `ssrMatchMedia` when given. With `noSsr` the live value is read during hydration too, which suits values only used on the client.

## API reference

```ts
useMediaQuery(query: string | (() => string), options?: useMediaQuery.Options): () => boolean
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultMatches` | `boolean` | `false` | The value on the server and during hydration without `ssrMatchMedia`. |
| `matchMedia` | `typeof window.matchMedia` | | Your own `matchMedia`, such as an iframe's. |
| `noSsr` | `boolean` | `false` | Reads the live value during hydration too. |
| `ssrMatchMedia` | `(query: string) => { matches: boolean }` | | The `matchMedia` used on the server. |

## Differences from Base UI

- Returns an accessor, `() => boolean`, instead of a boolean. Call it in JSX, a memo or an effect.
- The query may be an accessor, so it can change over time.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
