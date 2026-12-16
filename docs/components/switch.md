# Switch

A control that indicates whether a setting is on or off.

## Usage guidelines

- **Form controls must have an accessible name.** Create it with a `<label>` element or the [Field](./field.md) component. See [Labeling a switch](#labeling-a-switch) and the forms handbook.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Switch } from "@werkright/solid-base-ui/switch";

<Switch.Root>
  <Switch.Thumb />
</Switch.Root>;
```

## Examples

### Hero

```tsx
import { Switch } from "@werkright/solid-base-ui/switch";

export default function ExampleSwitch() {
  return (
    <label class="Label">
      <Switch.Root defaultChecked class="Switch">
        <Switch.Thumb class="Thumb" />
      </Switch.Root>
      Notifications
    </label>
  );
}
```

```css
.Label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: oklch(14.5% 0 0deg);
}

.Switch {
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  border: 1px solid oklch(14.5% 0 0deg);
  padding: 0.125rem;
  width: 2.25rem;
  height: 1.25rem;
  background-color: white;
  transition: background-color 150ms ease;
}

.Switch[data-checked] {
  background-color: oklch(14.5% 0 0deg);
}

.Switch:focus-visible {
  outline: 2px solid oklch(14.5% 0 0deg);
  outline-offset: 2px;
}

.Thumb {
  width: 0.875rem;
  height: 0.875rem;
  background-color: oklch(14.5% 0 0deg);
  transition:
    translate 150ms ease,
    background-color 150ms ease;
}

.Thumb[data-checked] {
  translate: 1rem 0;
  background-color: white;
}
```

### Labeling a switch

An enclosing `<label>` is the simplest labeling pattern.

```tsx
<label>
  <Switch.Root />
  Notifications
</label>
```

### Rendering as a native button

By default, `<Switch.Root>` renders a `<span>` element to support enclosing labels. Prefer rendering the switch as a native button when you use sibling labels (`for` and `id`).

```tsx
<div>
  <label for="notifications-switch">Notifications</label>
  <Switch.Root
    id="notifications-switch"
    nativeButton
    render={(props) => <button {...props} />}
  >
    <Switch.Thumb />
  </Switch.Root>
</div>
```

A native button inside a wrapping label also works through the `render` function. The hidden input is then placed outside the label.

```tsx
<Switch.Root
  nativeButton
  render={(props) => (
    <label>
      <button {...props} />
      Notifications
    </label>
  )}
/>
```

### Controlled

```tsx
import { createSignal } from "solid-js";
import { Switch } from "@werkright/solid-base-ui/switch";

export default function ControlledSwitch() {
  const [checked, setChecked] = createSignal(false);
  return (
    <label>
      <Switch.Root checked={checked()} onCheckedChange={setChecked}>
        <Switch.Thumb />
      </Switch.Root>
      Notifications {checked() ? "on" : "off"}
    </label>
  );
}
```

### Form integration

Use [Field](./field.md) to handle label associations and form integration.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";

<Form>
  <Field.Root name="notifications">
    <Field.Label>
      <Switch.Root />
      Notifications
    </Field.Label>
  </Field.Root>
</Form>;
```

## API reference

### Root

Represents the switch itself. Renders a `<span>` element and a hidden `<input>` beside it.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| name | `string` | | Identifies the field when a form is submitted. |
| defaultChecked | `boolean` | `false` | Whether the switch is initially active. Use `checked` for a controlled switch. |
| checked | `boolean` | | Whether the switch is currently active. Use `defaultChecked` for an uncontrolled switch. |
| onCheckedChange | `(checked: boolean, details: Switch.Root.ChangeEventDetails) => void` | | Called when the switch is activated or deactivated. Call `details.cancel()` to keep the old state. |
| value | `string` | | The value submitted with the form when the switch is on. By default it submits `"on"`, like a native checkbox. |
| uncheckedValue | `string` | | The value submitted when the switch is off. By default an unchecked switch submits nothing. |
| form | `string` | | Identifies the form that owns the hidden input. |
| nativeButton | `boolean` | `false` | Set to `true` when `render` produces a native `<button>`. |
| disabled | `boolean` | `false` | Whether the component should ignore user interaction. |
| readOnly | `boolean` | `false` | Whether the user should be unable to toggle the switch. |
| required | `boolean` | `false` | Whether the switch must be on before submitting a form. |
| inputRef | `Ref<HTMLInputElement>` | | A ref to the hidden `<input>` element. |
| id | `string` | | The id of the hidden input. With `nativeButton` the id goes to the root element. |
| class | `string \| ((state: Switch.Root.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Switch.Root.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Switch.Root.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. Prefer the function form, it works with SSR. |

| Attribute | Description |
| :-- | :-- |
| data-checked | Present when the switch is checked. |
| data-unchecked | Present when the switch is not checked. |
| data-disabled | Present when the switch is disabled. |
| data-readonly | Present when the switch is readonly. |
| data-required | Present when the switch is required. |
| data-valid | Present when the switch is valid (inside Field.Root). |
| data-invalid | Present when the switch is invalid (inside Field.Root). |
| data-dirty | Present when the value has changed (inside Field.Root). |
| data-touched | Present when the switch has been touched (inside Field.Root). |
| data-filled | Present when the field is filled (inside Field.Root). |
| data-focused | Present when the switch is focused (inside Field.Root). |

```ts
type SwitchRootState = {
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

type SwitchRootChangeEventDetails = {
  reason: "none";
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  isCanceled: boolean;
  isPropagationAllowed: boolean;
};
```

### Thumb

The movable part of the switch that indicates whether it is on or off. Renders a `<span>` element.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| class | `string \| ((state: Switch.Thumb.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Switch.Thumb.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Switch.Thumb.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

The Thumb has the same data attributes and state as the Root.

## Differences from Base UI

- `render` also accepts a JSX element, but that form spreads props onto an existing node and only works in the browser. Use the function form for SSR.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
