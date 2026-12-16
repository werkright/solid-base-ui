# Radio

A radio button that is part of a [Radio Group](./radio-group.md).

## Usage guidelines

- **Use radios inside a `RadioGroup`.** The group holds the selected value, the name and the keyboard navigation. Examples and labeling patterns are on the [Radio Group](./radio-group.md) page.

## Anatomy

```tsx
import { Radio } from "@werkright/solid-base-ui/radio";
import { RadioGroup } from "@werkright/solid-base-ui/radio-group";

<RadioGroup>
  <Radio.Root value="a">
    <Radio.Indicator />
  </Radio.Root>
</RadioGroup>;
```

## Examples

### Animated indicator

The indicator unmounts when the radio is not checked. It sets `data-starting-style` and `data-ending-style` while it animates, so a CSS transition can run on both sides.

```tsx
<label class="Item">
  <Radio.Root value="gala-apple" class="Radio">
    <Radio.Indicator class="Indicator" />
  </Radio.Root>
  Gala
</label>
```

```css
.Indicator {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 100%;
  background-color: currentcolor;
  transition: scale 150ms ease;
}

.Indicator[data-starting-style],
.Indicator[data-ending-style] {
  scale: 0;
}
```

## API reference

### Root

Represents the radio button itself. Renders a `<span>` element with `role="radio"` and a hidden `<input type="radio">` beside it.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| value (required) | `Value` | | The unique identifying value of the radio in a group. |
| nativeButton | `boolean` | `false` | Set to `true` when `render` produces a native `<button>`. |
| disabled | `boolean` | | Whether the component should ignore user interaction. |
| readOnly | `boolean` | | Whether the user should be unable to select the radio. |
| required | `boolean` | | Whether the user must choose a value before submitting a form. |
| inputRef | `Ref<HTMLInputElement>` | | A ref to the hidden input element. |
| id | `string` | | The id of the hidden input. With `nativeButton` the id goes to the root element. |
| class | `string \| ((state: Radio.Root.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Radio.Root.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Radio.Root.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. Prefer the function form, it works with SSR. |

`disabled`, `readOnly` and `required` are also inherited from the group.

| Attribute | Description |
| :-- | :-- |
| data-checked | Present when the radio is checked. |
| data-unchecked | Present when the radio is not checked. |
| data-disabled | Present when the radio is disabled. |
| data-readonly | Present when the radio is read only. |
| data-required | Present when the radio is required. |
| data-valid | Present when the radio is valid (inside Field.Root). |
| data-invalid | Present when the radio is invalid (inside Field.Root). |
| data-dirty | Present when the value has changed (inside Field.Root). |
| data-touched | Present when the radio has been touched (inside Field.Root). |
| data-filled | Present when the field is filled (inside Field.Root). |
| data-focused | Present when the radio is focused (inside Field.Root). |

```ts
type RadioRootState = {
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  touched: boolean;
  dirty: boolean;
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
};
```

### Indicator

Indicates whether the radio button is selected. Renders a `<span>` element.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| keepMounted | `boolean` | `false` | Whether to keep the element in the DOM when the radio is not checked. |
| class | `string \| ((state: Radio.Indicator.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Radio.Indicator.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Radio.Indicator.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

The Indicator has the data attributes of the Root plus these.

| Attribute | Description |
| :-- | :-- |
| data-starting-style | Present when the indicator begins animating in. |
| data-ending-style | Present when the indicator is animating out. |

```ts
type RadioIndicatorState = RadioRootState & {
  transitionStatus: "starting" | "ending" | undefined;
};
```

## Differences from Base UI

- `render` also accepts a JSX element, but that form only works in the browser. Use the function form for SSR.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
