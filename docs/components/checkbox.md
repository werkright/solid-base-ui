# Checkbox

An easily stylable checkbox component.

## Example

```tsx
import type { JSX } from "@solidjs/web";
import { Checkbox } from "@werkright/solid-base-ui/checkbox";

export default function ExampleCheckbox() {
  return (
    <label class="checkbox-label">
      <Checkbox.Root defaultChecked class="checkbox">
        <Checkbox.Indicator class="checkbox-indicator">
          <CheckIcon />
        </Checkbox.Indicator>
      </Checkbox.Root>
      Enable notifications
    </label>
  );
}

function CheckIcon(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      style={{ display: "block" }}
      {...props}
    >
      <path d="m2.5 8.5 4 4 7-9" />
    </svg>
  );
}
```

```css
.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: light-dark(oklch(14.5% 0 0deg), white);
}

.checkbox {
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  padding: 0;
  margin: 0;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  border-radius: 0;
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(white, oklch(14.5% 0 0deg));
}

.checkbox[data-checked],
.checkbox[data-indeterminate] {
  background-color: light-dark(oklch(14.5% 0 0deg), white);
  color: light-dark(white, oklch(14.5% 0 0deg));
}

.checkbox:focus-visible {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: 2px;
}

.checkbox-indicator {
  display: flex;
}

.checkbox-indicator[data-unchecked] {
  display: none;
}
```

## Usage guidelines

- **Form controls must have an accessible name.** Use a `<label>` element or the [Field](./field.md) component. See [Labeling a checkbox](#labeling-a-checkbox).

## Anatomy

Import the component and assemble its parts.

```tsx
import { Checkbox } from "@werkright/solid-base-ui/checkbox";

<Checkbox.Root>
  <Checkbox.Indicator />
</Checkbox.Root>;
```

## Examples

### Labeling a checkbox

An enclosing `<label>` is the simplest labeling pattern.

```tsx
<label>
  <Checkbox.Root />
  Accept terms and conditions
</label>
```

### Rendering as a native button

`Checkbox.Root` renders a `<span>` by default, so it can sit inside an enclosing label. Prefer a native button when the label is a sibling that points at the checkbox with `for` and `id`.

```tsx
<div>
  <label for="notifications-checkbox">Enable notifications</label>
  <Checkbox.Root
    id="notifications-checkbox"
    nativeButton
    render={(props) => <button {...props} />}
  >
    <Checkbox.Indicator />
  </Checkbox.Root>
</div>
```

A native button can still have a wrapping label. Return the label from the `render` function, so the hidden input ends up outside it and the HTML stays valid.

```tsx
<Checkbox.Root
  nativeButton
  render={(props) => (
    <label>
      <button {...props} />
      Enable notifications
    </label>
  )}
/>
```

### Controlled

```tsx
import { createSignal } from "solid-js";

const [checked, setChecked] = createSignal(false);

<Checkbox.Root checked={checked()} onCheckedChange={(next) => setChecked(next)}>
  <Checkbox.Indicator />
</Checkbox.Root>;
```

### Form integration

Use [Field](./field.md) to handle label association and form integration.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";

<Form>
  <Field.Root name="stayLoggedIn">
    <Field.Label>
      <Checkbox.Root />
      Stay logged in for 7 days
    </Field.Label>
  </Field.Root>
</Form>;
```

## API reference

Every part also accepts the attributes of the element it renders. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Root

Represents the checkbox itself. Renders a `<span>` element with `role="checkbox"` and a hidden `<input type="checkbox">` beside it.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| name | `string` | | Identifies the field when a form is submitted. Inside a Field the field's `name` wins. |
| defaultChecked | `boolean` | `false` | Whether the checkbox is initially ticked. Use for an uncontrolled checkbox. |
| checked | `boolean` | | Whether the checkbox is ticked. Use for a controlled checkbox. |
| onCheckedChange | `(checked: boolean, eventDetails: Checkbox.Root.ChangeEventDetails) => void` | | Called when the checkbox is ticked or unticked. Calling `eventDetails.cancel()` keeps the current state. |
| indeterminate | `boolean` | `false` | Whether the checkbox is in a mixed state, neither ticked nor unticked. |
| value | `string` | `name` | The checkbox's value. Identifies it within a [Checkbox Group](./checkbox-group.md). A checked box submits this value with the form. |
| uncheckedValue | `string` | | The value submitted when the checkbox is unchecked. By default an unchecked checkbox submits nothing, like a native checkbox. |
| form | `string` | | The id of the form that owns the hidden input. Useful when the checkbox is rendered outside the form. |
| parent | `boolean` | `false` | Whether the checkbox controls the other checkboxes of its Checkbox Group. |
| disabled | `boolean` | `false` | Whether the component ignores user interaction. |
| readOnly | `boolean` | `false` | Whether the user is unable to tick or untick the checkbox. |
| required | `boolean` | `false` | Whether the user must tick the checkbox before submitting a form. |
| nativeButton | `boolean` | `false` | Whether the rendered element is a native `<button>`. Set to `true` when `render` returns one. |
| inputRef | `JSX.Ref<HTMLInputElement>` | | A ref to the hidden `<input>` element. |
| id | `string` | | The id of the hidden input, or of the button when `nativeButton` is set. |
| class | `string \| ((state: Checkbox.Root.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Checkbox.Root.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Checkbox.Root.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-checked | Present when the checkbox is checked. |
| data-unchecked | Present when the checkbox is not checked. |
| data-indeterminate | Present when the checkbox is indeterminate. |
| data-disabled | Present when the checkbox is disabled. |
| data-readonly | Present when the checkbox is read only. |
| data-required | Present when the checkbox is required. |
| data-parent | Present when the checkbox is a parent checkbox. |
| data-valid | Present when the checkbox is valid (inside Field.Root). |
| data-invalid | Present when the checkbox is invalid (inside Field.Root). |
| data-dirty | Present when the value has changed (inside Field.Root). |
| data-touched | Present when the checkbox has been touched (inside Field.Root). |
| data-filled | Present when the checkbox is checked (inside Field.Root). |
| data-focused | Present when the checkbox is focused (inside Field.Root). |

`data-checked` and `data-unchecked` are both absent while the checkbox is indeterminate.

```ts
type CheckboxRootState = {
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  indeterminate: boolean;
  touched: boolean;
  dirty: boolean;
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
};

type CheckboxRootChangeEventDetails = {
  reason: "none";
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  isCanceled: boolean;
  isPropagationAllowed: boolean;
};
```

### Indicator

Indicates whether the checkbox is ticked. Renders a `<span>` element. It is mounted while the checkbox is checked or indeterminate, and stays mounted until its exit animation ends.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| keepMounted | `boolean` | `false` | Whether the element stays in the DOM when the checkbox is not checked. |
| class | `string \| ((state: Checkbox.Indicator.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Checkbox.Indicator.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Checkbox.Indicator.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

The indicator carries the same data attributes as the root (without `data-parent`), plus these.

| Attribute | Description |
| :--- | :--- |
| data-starting-style | Present when the indicator begins animating in. |
| data-ending-style | Present when the indicator is animating out. |

```ts
type CheckboxIndicatorState = CheckboxRootState & {
  transitionStatus: "starting" | "ending" | undefined;
};
```

## Differences from Base UI

- `class` replaces `className`, and labels use `for` instead of `htmlFor`.
- `render` also accepts a tag name. The JSX element form (`render={<button />}`) only works in the browser, use the function form for server rendered parts.
- `inputRef` takes a Solid ref (a callback or a variable) instead of a React ref object.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
