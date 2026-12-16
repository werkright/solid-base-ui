# Button

A button component that can be rendered as another tag or focusable when disabled.

## Example

```tsx
import { Button } from "@werkright/solid-base-ui/button";

export default function ExampleButton() {
  return <Button class="button">Submit</Button>;
}
```

```css
.button {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  height: 2rem;
  padding: 0 0.75rem;
  margin: 0;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  border-radius: 0;
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1;
  white-space: nowrap;
  color: light-dark(oklch(14.5% 0 0deg), white);
  user-select: none;
}

@media (hover: hover) {
  .button:hover:not([data-disabled]) {
    background-color: light-dark(oklch(97% 0 0deg), oklch(26.9% 0 0deg));
  }
}

.button:active:not([data-disabled]) {
  background-color: light-dark(oklch(92.2% 0 0deg), oklch(37.1% 0 0deg));
}

.button[data-disabled] {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
  border-color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.button:focus-visible {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}
```

## Usage guidelines

- **Submit buttons.** Unlike the native button element, Button defaults to `type="button"`. Pass `type="submit"` for it to submit a form.
- **Links.** Button enforces button semantics (`role="button"`, keyboard interaction, disabled state). Do not use it for links. See [Rendering links as buttons](#rendering-links-as-buttons).

## Anatomy

Import the component.

```tsx
import { Button } from "@werkright/solid-base-ui/button";

<Button />;
```

## Examples

### Rendering as another tag

The button stays keyboard accessible when it renders another tag, such as a `<div>`. Pass `nativeButton={false}` so it gets `role="button"`, a `tabindex` and activation with Enter and Space.

```tsx
<Button render={(props) => <div {...props} />} nativeButton={false}>
  Button that can contain complex children
</Button>
```

### Rendering links as buttons

`nativeButton={false}` signals that the rendered tag is not a `<button>`, but it must still be a tag that can take button semantics. Links (`<a>`) have their own semantics and should not be rendered as buttons through `render`. If a link needs to look like a button, style the `<a>` element directly.

### Loading states

For buttons that enter a loading state after activation, pass `focusableWhenDisabled` so focus stays on the button while it is disabled. Some browser and screen reader combinations do not announce changes to a focused button's text reliably. Use `aria-labelledby` to make the changing text the button's accessible name.

```tsx
import { createSignal } from "solid-js";
import { Button } from "@werkright/solid-base-ui/button";

export default function ExampleButton() {
  const [loading, setLoading] = createSignal(false);
  const labelId = "submit-button-label";

  return (
    <Button
      class="button"
      disabled={loading()}
      focusableWhenDisabled
      aria-labelledby={labelId}
      onClick={() => {
        setLoading(true);
        setTimeout(() => setLoading(false), 4000);
      }}
    >
      <span id={labelId}>{loading() ? "Submitting" : "Submit"}</span>
    </Button>
  );
}
```

## API reference

Button also accepts the attributes of the `<button>` element. `class` and `style` take a value or a function of the state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

Renders a `<button>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| disabled | `boolean` | `false` | Whether the button ignores user interaction. |
| focusableWhenDisabled | `boolean` | `false` | Whether the button stays focusable when disabled. It then gets `aria-disabled="true"` instead of the native `disabled` attribute. |
| nativeButton | `boolean` | `true` | Whether `render` produces a native `<button>`. Set to `false` for other tags such as `<div>`. |
| type | `"button" \| "submit" \| "reset"` | `"button"` | The native button type. Ignored when `nativeButton` is `false`. |
| class | `string \| ((state: Button.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Button.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Button.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

While the button is disabled, `onClick`, `onMouseDown`, `onPointerDown`, `onKeyDown` and `onKeyUp` are not called.

### State

```ts
type ButtonState = {
  /** Whether the button ignores user interaction. */
  disabled: boolean;
};
```

### Data attributes

| Attribute | Description |
| :--- | :--- |
| data-disabled | Present when the button is disabled. |

## Differences from Base UI

- `class` replaces `className`.
- `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- Event handlers receive native DOM events. Solid has no synthetic events.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
