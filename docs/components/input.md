# Input

A native input element that automatically works with [Field](./field.md).

## Example

```tsx
import { Input } from "@werkright/solid-base-ui/input";

export default function ExampleInput() {
  return (
    <label class="label">
      Name
      <Input placeholder="e.g. Colm Tuite" class="input" />
    </label>
  );
}
```

```css
.label {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
  color: light-dark(oklch(14.5% 0 0deg), white);
}

.input {
  box-sizing: border-box;
  padding: 0 0.5rem;
  margin: 0;
  border-radius: 0;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  width: 10rem;
  height: 2rem;
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 400;
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
}

@media (any-pointer: coarse) {
  .input {
    font-size: 1rem;
    line-height: 1.5rem;
  }
}

.input::placeholder {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.input:focus {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}
```

## Usage guidelines

- **Form controls must have an accessible name.** Use a `<label>` element or the [Field](./field.md) component.

## Anatomy

Import the component and use it as a single part.

```tsx
import { Input } from "@werkright/solid-base-ui/input";

<Input />;
```

## Examples

### Controlled

Pass `value` and update it from `onValueChange`.

```tsx
import { createSignal } from "solid-js";
import { Input } from "@werkright/solid-base-ui/input";

export default function ControlledInput() {
  const [name, setName] = createSignal("");

  return (
    <label class="label">
      Name
      <Input class="input" value={name()} onValueChange={(value) => setName(value)} />
    </label>
  );
}
```

## API reference

Input also accepts the attributes of the `<input>` element. `class` and `style` take a value or a function of the state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

Renders an `<input>` element. Input is `Field.Control` under another name, so both share props, state and types. When controlled, the input keeps showing `value` if `onValueChange` does not update it.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| defaultValue | `string \| number \| string[]` | | The initial value. Use when uncontrolled. |
| value | `string \| number \| string[]` | | The value. Use when controlled. |
| onValueChange | `(value: string, eventDetails: Input.ChangeEventDetails) => void` | | Called when the value changes. |
| class | `string \| ((state: Input.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Input.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Input.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

### State

```ts
type InputState = {
  /** Whether the input ignores user interaction. */
  disabled: boolean;
  /** Whether the field has been touched. */
  touched: boolean;
  /** Whether the value changed from its initial value. */
  dirty: boolean;
  /** Whether the field is valid, `null` before validation. */
  valid: boolean | null;
  /** Whether the field has a value. */
  filled: boolean;
  /** Whether the input is focused. */
  focused: boolean;
};
```

### Change event details

```ts
type InputChangeEventDetails = {
  reason: "none";
  /** The native event. */
  event: Event;
  /** The element that triggered the event, if any. */
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  readonly isCanceled: boolean;
  readonly isPropagationAllowed: boolean;
};
```

### Data attributes

All attributes except `data-disabled` only appear when the input is inside `Field.Root`.

| Attribute | Description |
| :--- | :--- |
| data-disabled | Present when the input is disabled. |
| data-valid | Present when the input is valid. |
| data-invalid | Present when the input is invalid. |
| data-dirty | Present when the value has changed. |
| data-touched | Present when the input has been touched. |
| data-filled | Present when the input has a value. |
| data-focused | Present when the input is focused. |

## Differences from Base UI

- `class` replaces `className`.
- `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- Event handlers receive native DOM events. Solid has no synthetic events.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
