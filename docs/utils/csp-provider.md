# CSP Provider

Configures Content Security Policy behavior for inline tags rendered by the components.

## Anatomy

Import the component and wrap it around your app.

```tsx
import { CSPProvider } from "@werkright/solid-base-ui/csp-provider";

<CSPProvider nonce="...">{/* your app or a group of components */}</CSPProvider>;
```

A few components render inline `<script>` tags, for behavior that has to run before hydration. Under a strict Content Security Policy those tags are blocked unless they carry a matching [nonce](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/nonce). `CSPProvider` sets the nonce for every component inside it.

The only inline script today is the one in Tabs. `<Tabs.Indicator>` renders a small script next to itself in the server HTML. It measures the active tab and sets the indicator's CSS variables before hydration, so the indicator is in place on first paint. The client drops the script once hydration settled.

## Supplying a nonce

If your CSP blocks inline scripts, configure your server to

1. generate a random nonce per request,
2. include it in the CSP header (`script-src`, and `style-src-elem` if you use it),
3. pass the same nonce to `CSPProvider` while rendering.

```ts
const nonce = crypto.randomUUID();

const csp = [
  `default-src 'self'`,
  `script-src 'self' 'nonce-${nonce}'`,
  `style-src-elem 'self' 'nonce-${nonce}'`,
].join("; ");
```

Then pass it down.

```tsx
import { CSPProvider } from "@werkright/solid-base-ui/csp-provider";

function App(props: { nonce: string }) {
  return <CSPProvider nonce={props.nonce}>{/* ... */}</CSPProvider>;
}
```

Every inline `<script>` the components render then carries the nonce.

## Inline style elements

No component renders a `<style>` element. Scroll Area hides the native scrollbar of its viewport, and Select hides it on its list in the aligned mode, with an inline `scrollbar-width: none` style attribute. `scrollbar-width` is supported by every browser in the [support floor](../handbook/browser-support.md), so the `::-webkit-scrollbar` rule that needs a `<style>` element in Base UI is not needed.

`disableStyleElements` is accepted for compatibility with Base UI and has no effect.

## Inline style attributes

`CSPProvider` covers inline `<script>` elements. It does not cover inline style attributes such as `<div style="...">`. The CSP directive `style-src-attr` governs style attributes in HTML parsed from the server. It does not affect styles that client side JavaScript sets later.

In CSP, `style-src` applies to both `<style>` elements and `style=""` attributes. To control only `<style>` elements, use `style-src-elem`.

Several parts render style attributes on the server, for CSS variables, positioning and the scrollbar rule above. If your CSP blocks inline style attributes, you have these options.

1. Allow them with `'unsafe-inline'` in `style-src-attr`, or use `style-src-elem` instead of `style-src`. Style attributes carry less risk than style elements, but this may not be acceptable in high security environments.
2. Render the affected components on the client only, so the initial HTML has no inline styles.
3. Unset inline styles and set them in your CSS instead, such as `<ScrollArea.Viewport style={{ "scrollbar-width": undefined }}>`. Check each upgrade for new inline styles.

## API reference

### CSPProvider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `nonce` | `string` | | The nonce applied to inline `<script>` (and `<style>`) tags. |
| `disableStyleElements` | `boolean` | `false` | Whether inline `<style>` elements should not be rendered. Has no effect, since none are rendered. |
| `children` | `JSX.Element` | | |

`CSPProvider.Props` and `CSPProvider.State` are exported on the namespace.

## Differences from Base UI

- No component renders an inline `<style>` element, so `disableStyleElements` changes nothing. Base UI injects one for Scroll Area and Select to hide WebKit scrollbars.
- The Tabs indicator script is the only inline script.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
