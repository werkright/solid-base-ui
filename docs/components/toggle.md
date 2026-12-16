# Toggle

A two state button that can be on or off.

## Anatomy

Import the component and use it as a single part.

```tsx
import { Toggle } from "@werkright/solid-base-ui/toggle";

<Toggle />;
```

## Examples

### Hero

The `render` function receives the state, so the icon can follow the pressed state. Read `state.pressed` inside the JSX so it stays reactive.

```tsx
import { Toggle } from "@werkright/solid-base-ui/toggle";

export default function ExampleToggle() {
  return (
    <div class="Panel">
      <Toggle
        aria-label="Favorite"
        class="Button"
        render={(props, state) => (
          <button type="button" {...props}>
            {state.pressed ? <HeartIcon filled /> : <HeartIcon />}
          </button>
        )}
      />
    </div>
  );
}

function HeartIcon(props: { filled?: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill={props.filled ? "currentColor" : "none"}
      stroke="currentColor"
      stroke-width="2"
      style={{ display: "block" }}
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}
```

```css
.Button {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  margin: 0;
  border: none;
  border-radius: 0;
  background-color: transparent;
  color: oklch(14.5% 0 0deg);
  user-select: none;
}

@media (hover: hover) {
  .Button:hover:not([data-disabled]) {
    background-color: oklch(97% 0 0deg);
  }
}

.Button:active:not([data-disabled]) {
  background-color: oklch(92.2% 0 0deg);
}

.Button:focus-visible {
  outline: 2px solid oklch(14.5% 0 0deg);
  outline-offset: -1px;
}
```

### Controlled

```tsx
import { createSignal } from "solid-js";

const [bold, setBold] = createSignal(false);

<Toggle aria-label="Bold" pressed={bold()} onPressedChange={setBold}>
  B
</Toggle>;
```

## API reference

### Toggle

A two state button that can be on or off. Renders a `<button>` element with `aria-pressed`.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| value | `string` | | A unique string that identifies the toggle inside a [toggle group](./toggle-group.md). |
| defaultPressed | `boolean` | `false` | Whether the toggle is initially pressed. Use `pressed` for a controlled toggle. |
| pressed | `boolean` | | Whether the toggle is currently pressed. Use `defaultPressed` for an uncontrolled toggle. |
| onPressedChange | `(pressed: boolean, details: Toggle.ChangeEventDetails) => void` | | Called when the pressed state changes. Call `details.cancel()` to keep the old state. |
| nativeButton | `boolean` | `true` | Set to `false` when `render` produces an element that is not a `<button>`. |
| disabled | `boolean` | `false` | Whether the component should ignore user interaction. |
| class | `string \| ((state: Toggle.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Toggle.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Toggle.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. Prefer the function form, it works with SSR. |

| Attribute | Description |
| :-- | :-- |
| data-pressed | Present when the toggle is pressed. |
| data-disabled | Present when the toggle is disabled. |

```ts
type ToggleState = {
  pressed: boolean;
  disabled: boolean;
};

type ToggleChangeEventDetails = {
  reason: "none";
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  isCanceled: boolean;
  isPropagationAllowed: boolean;
};
```

Inside a toggle group, the pressed state comes from the group's value and `pressed` and `defaultPressed` are ignored.

## Differences from Base UI

- A toggle without `value` inside a group gets a generated value (`toggle-...`). Give every toggle in a group an explicit `value`.
- `render` also accepts a JSX element, but that form only works in the browser. Use the function form for SSR.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
