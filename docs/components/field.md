# Field

A component that provides labeling and validation for form controls.

## Example

```tsx
import { Field } from "@werkright/solid-base-ui/field";

export default function ExampleField() {
  return (
    <Field.Root class="field">
      <Field.Label class="label">Name</Field.Label>
      <Field.Control required placeholder="Required" class="input" />

      <Field.Error class="error" match="valueMissing">
        Please enter your name
      </Field.Error>

      <Field.Description class="description">Visible on your profile</Field.Description>
    </Field.Root>
  );
}
```

```css
.field {
  display: flex;
  flex-direction: column;
  align-items: start;
  gap: 0.25rem;
  width: 100%;
  max-width: 16rem;
}

.label {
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
  width: 100%;
  height: 2rem;
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1.25rem;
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

.error {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: light-dark(oklch(50.5% 0.213 27.518deg), oklch(70.4% 0.191 22.216deg));
}

.description {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: light-dark(oklch(43.9% 0 0deg), oklch(70.8% 0 0deg));
}
```

## Anatomy

Import the component and assemble its parts.

```tsx
import { Field } from "@werkright/solid-base-ui/field";

<Field.Root>
  <Field.Label />
  <Field.Control />
  <Field.Description />
  <Field.Item />
  <Field.Error />
  <Field.Validity>{(state) => null}</Field.Validity>
</Field.Root>;
```

## Examples

### Custom validation

`validate` receives the value and the values of the whole form. Return an error message, an array of messages, or nothing when the value is valid. Promises are supported. With `validationMode="onChange"`, `validationDebounceTime` delays the call.

```tsx
<Field.Root
  name="username"
  validationMode="onChange"
  validationDebounceTime={300}
  validate={async (value) => {
    const response = await fetch(`/api/username-available?name=${value}`);
    return (await response.json()).available ? null : "This name is taken";
  }}
>
  <Field.Label>Username</Field.Label>
  <Field.Control />
  <Field.Error />
</Field.Root>
```

### Reading validity

`Field.Validity` calls its child function with the validity state. Read its fields inside JSX so they stay reactive.

```tsx
<Field.Root>
  <Field.Label>Email</Field.Label>
  <Field.Control type="email" required />
  <Field.Validity>
    {(state) => <p>{state.validity.typeMismatch ? "Check the address" : ""}</p>}
  </Field.Validity>
</Field.Root>
```

### Other controls

`Field.Control` renders a plain input, or a `<textarea>` or native `<select>` through `render`. Checkbox, Radio Group, Select, Combobox, Number Field, Slider, Switch and the other form controls of this package work inside `Field.Root` without it. `Field.Item` gives each checkbox or radio of a group its own label and description.

## API reference

Every part also accepts the attributes of the element it renders. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Root

Groups all parts of the field. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| name | `string` | | Identifies the field when a form is submitted. Takes precedence over `name` on `Field.Control`. |
| disabled | `boolean` | `false` | Whether the field ignores user interaction. Takes precedence over `disabled` on `Field.Control`. |
| invalid | `boolean` | | Whether the field is invalid. Useful when an external library controls the state. |
| dirty | `boolean` | | Whether the value changed from its initial value. Useful when an external library controls the state. |
| touched | `boolean` | | Whether the field has been touched. Useful when an external library controls the state. |
| validate | `(value: unknown, formValues: Form.Values) => string \| string[] \| null \| void \| Promise<string \| string[] \| null \| void>` | | Custom validation. Returns the error message or messages. Nothing, `null`, an empty string or an empty array means valid. Async validators do not block submission with `validationMode="onSubmit"`. |
| validationMode | `"onSubmit" \| "onBlur" \| "onChange"` | `"onSubmit"` | When the field validates. `onSubmit` validates on submit and then on every change. Takes precedence over `validationMode` on `Form`. |
| validationDebounceTime | `number` | `0` | Milliseconds to wait between `validate` calls with `validationMode="onChange"`. |
| actionsRef | `{ current: Field.Root.Actions \| null } \| ((actions: Field.Root.Actions) => void)` | | Receives imperative actions. `validate()` validates the field. |
| class | `string \| ((state: Field.Root.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Field.Root.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Field.Root.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

### Label

An accessible label that is automatically associated with the field control. Renders a `<label>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| nativeLabel | `boolean` | `true` | Whether `render` produces a native `<label>`. Set to `false` for other tags. A non native label focuses the control on click without forwarding the click, which suits button controls such as `Select.Trigger`. |

### Control

The form control to label and validate. Renders an `<input>` element. The same component is exported as [Input](./input.md). For a multi line or native select control, pass `render={(props) => <textarea {...props} />}` or `render={(props) => <select {...props} />}`. Value tracking and validation work the same way.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| defaultValue | `string \| number \| string[]` | | The initial value. Use when uncontrolled. |
| value | `string \| number \| string[]` | | The value. Use when controlled. |
| onValueChange | `(value: string, eventDetails: Field.Control.ChangeEventDetails) => void` | | Called when the value changes. |

### Description

A paragraph with additional information about the field. Renders a `<p>` element. Its `id` is added to the control's `aria-describedby`. Accepts `class`, `style` and `render`.

### Item

Groups one checkbox or radio of a group with its own label and description. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| disabled | `boolean` | `false` | Whether the wrapped control ignores user interaction. `disabled` on `Field.Root` takes precedence. |

### Error

An error message shown when the control fails validation. Renders a `<div>` element only while there is an error. Without children it shows the validation message, or a `<ul>` when there are several. Errors from `Form`'s `errors` prop are shown first.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| match | `boolean \| "valid" \| "badInput" \| "customError" \| "patternMismatch" \| "rangeOverflow" \| "rangeUnderflow" \| "stepMismatch" \| "tooLong" \| "tooShort" \| "typeMismatch" \| "valueMissing"` | | Shows the message only for this [ValidityState](https://developer.mozilla.org/en-US/docs/Web/API/ValidityState) flag. `true` always shows it, which lets an external library control visibility. |

### Validity

Shows custom content based on the field's validity. Renders no element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| children (required) | `(state: Field.Validity.State) => JSX.Element` | | Receives the validity state. |

### State

Root, Label, Control, Description and Item share this state. Error adds `transitionStatus`.

```ts
type FieldState = {
  /** Whether the field ignores user interaction. */
  disabled: boolean;
  /** Whether the field has been touched. */
  touched: boolean;
  /** Whether the value changed from its initial value. */
  dirty: boolean;
  /** Whether the field is valid, `null` before validation. */
  valid: boolean | null;
  /** Whether the field has a value. */
  filled: boolean;
  /** Whether the control is focused. */
  focused: boolean;
};

type FieldErrorState = FieldState & {
  transitionStatus: "starting" | "ending" | undefined;
};

type FieldValidityState = {
  validity: {
    badInput: boolean;
    customError: boolean;
    patternMismatch: boolean;
    rangeOverflow: boolean;
    rangeUnderflow: boolean;
    stepMismatch: boolean;
    tooLong: boolean;
    tooShort: boolean;
    typeMismatch: boolean;
    valueMissing: boolean;
    valid: boolean | null;
  };
  error: string;
  errors: string[];
  value: unknown;
  initialValue: unknown;
  transitionStatus: "starting" | "ending" | undefined;
};

type FieldRootActions = { validate: () => void };
```

### Data attributes

Root, Label, Control, Description, Item and Error render these attributes.

| Attribute | Description |
| :--- | :--- |
| data-disabled | Present when the field is disabled. |
| data-valid | Present when the field is valid. |
| data-invalid | Present when the field is invalid. |
| data-dirty | Present when the value has changed. |
| data-touched | Present when the field has been touched. |
| data-filled | Present when the field has a value. |
| data-focused | Present when the control is focused. |

Error also renders these.

| Attribute | Description |
| :--- | :--- |
| data-starting-style | Present when the error message begins animating in. |
| data-ending-style | Present when the error message is animating out. |

## Differences from Base UI

- `class` replaces `className`.
- `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- `actionsRef` also accepts a callback, the usual way to receive a value from a component in Solid.
- `Field.Validity` passes a state object whose fields are getters. Read them inside JSX or a memo, not at the top of the child function, or they stop updating.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
