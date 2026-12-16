# Form

A native form element with consolidated error handling.

## Example

```tsx
import { createSignal } from "solid-js";
import { Button } from "@werkright/solid-base-ui/button";
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";

export default function ExampleForm() {
  const [errors, setErrors] = createSignal({});
  const [loading, setLoading] = createSignal(false);

  return (
    <Form
      class="form"
      errors={errors()}
      onSubmit={async (event) => {
        event.preventDefault();
        if (!(event.currentTarget instanceof HTMLFormElement)) return;
        const value = String(new FormData(event.currentTarget).get("url") ?? "");

        setLoading(true);
        const response = await submitForm(value);
        setErrors({ url: response.error });
        setLoading(false);
      }}
    >
      <Field.Root name="url" class="field">
        <Field.Label class="label">Homepage</Field.Label>
        <Field.Control
          type="url"
          required
          defaultValue="https://example.com"
          placeholder="https://example.com"
          pattern="https?://.*"
          class="input"
        />
        <Field.Error class="error" />
      </Field.Root>
      <Button type="submit" disabled={loading()} focusableWhenDisabled class="button">
        Submit
      </Button>
    </Form>
  );
}

async function submitForm(value: string) {
  // Mimics a server response.
  await new Promise((resolve) => setTimeout(resolve, 1000));

  try {
    const url = new URL(value);
    if (url.hostname.endsWith("example.com")) {
      return { error: "The example domain is not allowed" };
    }
  } catch {
    return { error: "This is not a valid URL" };
  }

  return { error: undefined };
}
```

```css
.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 16rem;
}

.field {
  display: flex;
  flex-direction: column;
  align-items: start;
  gap: 0.25rem;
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

.input:focus {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}

.error {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: light-dark(oklch(50.5% 0.213 27.518deg), oklch(70.4% 0.191 22.216deg));
}

.button {
  box-sizing: border-box;
  height: 2rem;
  padding: 0 0.75rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  font-family: inherit;
  font-size: 0.875rem;
  color: light-dark(oklch(14.5% 0 0deg), white);
}

.button[data-disabled] {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
  border-color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}
```

## Anatomy

Form is composed together with [Field](./field.md). Import the components and place them together.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";

<Form>
  <Field.Root>
    <Field.Label />
    <Field.Control />
    <Field.Error />
  </Field.Root>
</Form>;
```

## Examples

### Submit form values as a JavaScript object

Use `onFormSubmit` instead of the native `onSubmit` to receive the form values as a plain object, keyed by each field's `name`. This helps when the values need to be transformed before submission or sent to a third party API. When `onFormSubmit` is set, `preventDefault` is called on the native submit event.

```tsx
<Form
  onFormSubmit={async (values) => {
    const payload = {
      product_id: values.id,
      order_quantity: values.quantity,
    };

    await fetch("https://api.example.com", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }}
/>
```

Submission stops before `onSubmit` and `onFormSubmit` run when a field is invalid. The first invalid control receives focus.

### Using with Zod

Parse the values with `schema.safeParse()` and pass `z.flattenError(result.error).fieldErrors` to `errors`. Its keys match each field's `name`.

```tsx
import { createSignal } from "solid-js";
import { z } from "zod";
import { Button } from "@werkright/solid-base-ui/button";
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  age: z.coerce.number("Age must be a number").positive("Age must be a positive number"),
});

async function submitForm(values: Form.Values) {
  const result = schema.safeParse(values);
  if (!result.success) return { errors: z.flattenError(result.error).fieldErrors };
  return { errors: {} };
}

export default function ZodForm() {
  const [errors, setErrors] = createSignal({});

  return (
    <Form
      class="form"
      errors={errors()}
      onFormSubmit={async (values) => {
        const response = await submitForm(values);
        setErrors(response.errors);
      }}
    >
      <Field.Root name="name" class="field">
        <Field.Label class="label">Name</Field.Label>
        <Field.Control placeholder="Enter name" class="input" />
        <Field.Error class="error" />
      </Field.Root>
      <Field.Root name="age" class="field">
        <Field.Label class="label">Age</Field.Label>
        <Field.Control placeholder="Enter age" class="input" />
        <Field.Error class="error" />
      </Field.Root>
      <Button type="submit" class="button">
        Submit
      </Button>
    </Form>
  );
}
```

### Validating from outside

`actionsRef` receives a `validate` function. Call it without arguments to validate every field, or with a field name to validate one field.

```tsx
let actions: Form.Actions | undefined;

<Form actionsRef={(value) => (actions = value)}>{/* fields */}</Form>;

actions?.validate("email");
```

## API reference

Form also accepts the attributes of the `<form>` element. `class` and `style` take a value or a function of the state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

Renders a `<form>` element with `novalidate`, so the browser's own error bubbles never show.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| errors | `Record<string, string \| string[]>` | | Errors returned from outside, typically by a server after submission. Keys match the `name` of each `Field.Root`. A field's error clears when its value changes. |
| onFormSubmit | `(values: Form.Values, eventDetails: Form.SubmitEventDetails) => void` | | Called on submit with the values of all enabled named fields. Calls `preventDefault()` on the native event. |
| onSubmit | `(event: SubmitEvent) => void` | | The native submit handler. Only called when every field is valid. |
| validationMode | `Form.ValidationMode` | `"onSubmit"` | When fields validate. `onSubmit` validates on submit and then again on every change. `onBlur` validates when a control loses focus. `onChange` validates on every change. The `validationMode` of `Field.Root` takes precedence. |
| actionsRef | `{ current: Form.Actions \| null } \| ((actions: Form.Actions) => void)` | | Receives imperative actions. `validate(fieldName?)` validates all fields or the named one. |
| class | `string \| ((state: Form.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Form.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Form.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

### Types

```ts
type FormState = {};
type FormActions = { validate: (fieldName?: string) => void };
type FormValidationMode = "onSubmit" | "onBlur" | "onChange";
type FormValues = Record<string, unknown>;
type FormSubmitEventDetails = {
  reason: "none";
  /** The native submit event. */
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  readonly isCanceled: boolean;
  readonly isPropagationAllowed: boolean;
};
```

## Differences from Base UI

- `class` replaces `className`.
- `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- `actionsRef` also accepts a callback, the usual way to receive a value from a component in Solid.
- `onSubmit` receives the native `SubmitEvent`.
- `Form.Values` is `Record<string, unknown>` instead of `Record<string, any>`, so read values are narrowed before use.
- `Form.SubmitEventDetails` carries the same fields as other change event details (`trigger`, `cancel`, `allowPropagation` and the flags). Base UI only has `reason` and `event`.
- Base UI's React Server Function example with `useActionState` is not ported. Submit through `onSubmit` or `onFormSubmit` and set `errors` from the response.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
