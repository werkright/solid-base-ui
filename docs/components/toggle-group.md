# Toggle Group

Provides a shared state to a series of toggle buttons.

## Anatomy

Import the components and place [Toggle](./toggle.md) buttons inside the group.

```tsx
import { Toggle } from "@werkright/solid-base-ui/toggle";
import { ToggleGroup } from "@werkright/solid-base-ui/toggle-group";

<ToggleGroup>
  <Toggle value="a" />
</ToggleGroup>;
```

## Examples

### Hero

```tsx
import { Toggle } from "@werkright/solid-base-ui/toggle";
import { ToggleGroup } from "@werkright/solid-base-ui/toggle-group";

export default function ExampleToggleGroup() {
  return (
    <ToggleGroup aria-label="Text alignment" defaultValue={["left"]} class="Panel">
      <Toggle aria-label="Align left" value="left" class="Button">
        <AlignIcon d="M2.5 4.5h11m-11 7h9M2.5 8h5" />
      </Toggle>
      <Toggle aria-label="Align center" value="center" class="Button">
        <AlignIcon d="M2.5 4.5h11m-10 7h9M5.5 8h5" />
      </Toggle>
      <Toggle aria-label="Align right" value="right" class="Button">
        <AlignIcon d="M2.5 4.5h11m-9 7h9M8.5 8h5" />
      </Toggle>
    </ToggleGroup>
  );
}

function AlignIcon(props: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      style={{ display: "block" }}
      aria-hidden="true"
    >
      <path stroke-linecap="square" stroke-linejoin="round" d={props.d} />
    </svg>
  );
}
```

```css
.Panel {
  display: flex;
  gap: 1px;
  padding: 1px;
  border: 1px solid oklch(14.5% 0 0deg);
}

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

.Button:active:not([data-disabled], [data-pressed]) {
  background-color: oklch(92.2% 0 0deg);
}

.Button[data-pressed],
.Button[data-pressed]:hover {
  background-color: oklch(14.5% 0 0deg);
  color: white;
}

.Button:focus-visible {
  outline: 2px solid oklch(14.5% 0 0deg);
  outline-offset: 1px;
  position: relative;
  z-index: 1;
}
```

### Multiple

Add the `multiple` prop to allow pressing more than one toggle at a time. The styles are the same as in the hero example.

```tsx
<ToggleGroup
  multiple
  defaultValue={["bold", "italic"]}
  aria-label="Text formatting options"
  class="Panel"
>
  <Toggle aria-label="Bold" value="bold" class="Button">
    <b>B</b>
  </Toggle>
  <Toggle aria-label="Italic" value="italic" class="Button">
    <i>I</i>
  </Toggle>
  <Toggle aria-label="Underline" value="underline" class="Button">
    <u>U</u>
  </Toggle>
</ToggleGroup>
```

### Controlled

```tsx
import { createSignal } from "solid-js";

const [align, setAlign] = createSignal<string[]>(["left"]);

<ToggleGroup value={align()} onValueChange={setAlign} aria-label="Text alignment">
  <Toggle value="left">Left</Toggle>
  <Toggle value="right">Right</Toggle>
</ToggleGroup>;
```

## Keyboard

The group is one tab stop. Arrow keys move focus between the toggles along the orientation (mirrored in a right to left context), Home and End jump to the first and last. Inside a [Toolbar](./toolbar.md) the toggles join the toolbar's focus group instead.

## API reference

### ToggleGroup

Provides a shared state to a series of toggle buttons. Renders a `<div>` element with `role="group"`.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| defaultValue | `readonly string[]` | | The values of the initially pressed toggles. Use `value` for a controlled group. |
| value | `readonly string[]` | | The values of the currently pressed toggles. Use `defaultValue` for an uncontrolled group. |
| onValueChange | `(groupValue: string[], details: ToggleGroup.ChangeEventDetails) => void` | | Called when the pressed toggles change. Call `details.cancel()` to keep the old value. |
| loopFocus | `boolean` | `true` | Whether arrow key focus wraps around at the ends. |
| multiple | `boolean` | `false` | When `false` only one toggle can be pressed. When `true` several can be pressed. |
| disabled | `boolean` | `false` | Whether the group should ignore user interaction. |
| orientation | `"horizontal" \| "vertical"` | `"horizontal"` | The arrow keys that move focus. |
| class | `string \| ((state: ToggleGroup.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: ToggleGroup.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: ToggleGroup.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. Prefer the function form, it works with SSR. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | `"horizontal"` or `"vertical"`. |
| data-disabled | Present when the group is disabled. |
| data-multiple | Present when the group allows several pressed toggles. |

```ts
type ToggleGroupState = {
  disabled: boolean;
  multiple: boolean;
  orientation: "horizontal" | "vertical";
};

type ToggleGroupChangeEventDetails = {
  reason: "none";
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  isCanceled: boolean;
  isPropagationAllowed: boolean;
};
```

## Differences from Base UI

- `render` also accepts a JSX element, but that form only works in the browser. Use the function form for SSR.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
