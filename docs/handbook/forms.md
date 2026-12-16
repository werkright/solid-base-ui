# Forms

How to build forms with the form components.

The form controls build on the browser's [constraint validation API](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#the-constraint-validation-api). Form, Field and Fieldset add labels, descriptions, error messages, custom validation and server errors on top. Controls that are not native inputs (Select, Checkbox, Switch, Slider and others) render a hidden native input, so they take part in form submission and validation like any input.

```tsx
import { Button } from "@werkright/solid-base-ui/button";
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";

export default function ExampleForm() {
  return (
    <Form
      class="form"
      onFormSubmit={(values) => {
        console.log(values.url);
      }}
    >
      <Field.Root name="url" class="field">
        <Field.Label class="label">Homepage</Field.Label>
        <Field.Control type="url" required placeholder="https://example.com" class="input" />
        <Field.Error class="error" />
      </Field.Root>
      <Button type="submit" class="button">
        Submit
      </Button>
    </Form>
  );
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
  gap: 0.25rem;
}

.label {
  font-size: 0.875rem;
  font-weight: 500;
}

.input {
  height: 2.5rem;
  padding-inline: 0.875rem;
  border: 1px solid light-dark(oklch(87% 0 0deg), oklch(37.1% 0 0deg));
  font-size: 1rem;

  &[data-invalid] {
    border-color: light-dark(oklch(57.7% 0.245 27.325deg), oklch(70.4% 0.191 22.216deg));
  }
}

.error {
  font-size: 0.875rem;
  color: light-dark(oklch(57.7% 0.245 27.325deg), oklch(70.4% 0.191 22.216deg));
}
```

## Naming form controls

Every form control needs an accessible name, so assistive technology can announce it. Use the label strategy below for each control type.

### Input controls

Use `<Field.Label>` or a native `<label>` for these controls.

- Input
- NumberField
- OTPField
- Autocomplete
- Combobox (input outside the popup)
- Checkbox
- Radio
- Switch

Checkbox, Radio and Switch can also be labeled implicitly by placing them inside `<Field.Label>`.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Switch } from "@werkright/solid-base-ui/switch";

<Field.Root>
  <Field.Label>
    <Switch.Root />
    Developer mode
  </Field.Label>
  <Field.Description>Enables extra tools for web developers</Field.Description>
</Field.Root>;
```

### Trigger based controls

- Combobox with the input inside the popup uses `<Combobox.Label>`.
- Select uses `<Select.Label>`.
- Slider uses `<Slider.Label>`. A slider with several thumbs also needs an `aria-label` on each `<Slider.Thumb>` to tell them apart.

### Fallback

Without a visible label, put `aria-label` on the control itself.

### Describing the control

`<Field.Description>` becomes the control's accessible description automatically.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";
import { Select } from "@werkright/solid-base-ui/select";
import { Slider } from "@werkright/solid-base-ui/slider";

<Form>
  <Field.Root>
    <Select.Root>
      <Select.Label>Time zone</Select.Label>
      <Select.Trigger />
    </Select.Root>
    <Field.Description>Used for notifications and reminders</Field.Description>
  </Field.Root>

  <Field.Root>
    <Slider.Root defaultValue={50}>
      <Slider.Label>Zoom level</Slider.Label>
      <Field.Description>Adjust the size of the user interface</Field.Description>
      <Slider.Control>
        <Slider.Track>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
</Form>;
```

### Labeling control groups

Use `<Fieldset>` when one label applies to several controls, such as a range slider with two thumbs or a section with several inputs. Render the group component through the Fieldset's `render` prop. For checkbox and radio groups, keep the group label in `<Fieldset.Legend>` and wrap each option in `<Field.Item>`.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Fieldset } from "@werkright/solid-base-ui/fieldset";
import { Form } from "@werkright/solid-base-ui/form";
import { Radio } from "@werkright/solid-base-ui/radio";
import { RadioGroup } from "@werkright/solid-base-ui/radio-group";
import { Slider } from "@werkright/solid-base-ui/slider";

<Form>
  <Field.Root>
    <Fieldset.Root render={(props) => <Slider.Root {...props} />}>
      <Fieldset.Legend>Price range</Fieldset.Legend>
      <Slider.Control>
        <Slider.Track>
          <Slider.Thumb aria-label="Minimum price" />
          <Slider.Thumb aria-label="Maximum price" />
        </Slider.Track>
      </Slider.Control>
    </Fieldset.Root>
  </Field.Root>

  <Field.Root>
    <Fieldset.Root render={(props) => <RadioGroup {...props} />}>
      <Fieldset.Legend>Storage type</Fieldset.Legend>
      <Radio.Root value="ssd" />
      <Radio.Root value="hdd" />
    </Fieldset.Root>
  </Field.Root>
</Form>;
```

`<Field.Item>` around each checkbox or radio gives every option its own label and description.

```tsx
import { Checkbox } from "@werkright/solid-base-ui/checkbox";
import { CheckboxGroup } from "@werkright/solid-base-ui/checkbox-group";
import { Field } from "@werkright/solid-base-ui/field";
import { Fieldset } from "@werkright/solid-base-ui/fieldset";

<Field.Root>
  <Fieldset.Root render={(props) => <CheckboxGroup {...props} />}>
    <Fieldset.Legend>Backup schedule</Fieldset.Legend>
    <Field.Item>
      <Checkbox.Root value="daily" />
      <Field.Label>Daily</Field.Label>
      <Field.Description>Daily at 00:00</Field.Description>
    </Field.Item>
    <Field.Item>
      <Checkbox.Root value="monthly" />
      <Field.Label>Monthly</Field.Label>
      <Field.Description>On the 5th of every month at 23:59</Field.Description>
    </Field.Item>
  </Fieldset.Root>
</Field.Root>;
```

## Building form fields

Pass `name` to `<Field.Root>` to include the wrapped control's value when the form is submitted.

```tsx
<Form>
  <Field.Root name="country">
    <Field.Label>Country of residence</Field.Label>
    <Combobox.Root />
  </Field.Root>
</Form>
```

## Submitting data

Take over submission with the native `onSubmit`, or with `onFormSubmit`.

```tsx
<Form
  onSubmit={async (event) => {
    event.preventDefault();
    if (!(event.currentTarget instanceof HTMLFormElement)) return;
    const formData = new FormData(event.currentTarget);
    await fetch("https://api.example.com", { method: "POST", body: formData });
  }}
/>
```

`onFormSubmit` receives the field values as an object, with `eventDetails` as the second argument. It calls `preventDefault()` on the submit event for you.

```tsx
<Form
  onFormSubmit={async (values) => {
    const payload = {
      product_id: values.id,
      order_quantity: values.quantity,
    };
    await fetch("https://api.example.com", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }}
/>
```

Values are typed `unknown`. Check or convert them before use.

## Constraint validation

The form components support the native validation attributes.

- `required` marks a required field.
- `minLength` and `maxLength` set a valid length for text fields.
- `pattern` sets a regular expression the value must match.
- `step` sets the increment a numeric value must be a multiple of.

```tsx
<Field.Root name="website">
  <Field.Control type="url" required pattern="https?://.*" />
  <Field.Error />
</Field.Root>
```

Controls that are not native inputs use a hidden input for submission and validation. Give the field a `name`, and wrap the control in a relatively positioned element, so the browser's validation bubble points at the right place.

```tsx
<Field.Root name="apple">
  <Select.Root>
    <Select.Label>Apple</Select.Label>
    <div class="relative">
      <Select.Trigger />
    </div>
  </Select.Root>
</Field.Root>
```

## Custom validation

Pass a synchronous or asynchronous function to `validate`. It runs after the native checks passed. Return an error message (or an array of them) when the value is invalid, and `null` when it is valid.

`validationMode` sets when validation runs.

- `onSubmit` (default) validates every field when the `<Form>` is submitted. After that, invalid fields validate again whenever their value changes.
- `onBlur` validates a field when focus leaves it.
- `onChange` validates a field on every change, such as each key press in a text field.

`validationDebounceTime` debounces the function, which helps with requests or with `onChange` validation of text fields.

```tsx
<Field.Root
  name="username"
  validationMode="onChange"
  validationDebounceTime={300}
  validate={async (value) => {
    if (value === "admin") return "Reserved for system use.";
    const response = await fetch(`/api/usernames/${String(value)}`);
    if (!response.ok) return `${String(value)} is unavailable.`;
    return null;
  }}
>
  <Field.Control required minLength={3} />
  <Field.Error />
</Field.Root>
```

## Server side validation

Pass errors from server side validation to the `errors` prop of `<Form>`. It is an object with field names as keys and an error string or array of strings as values. When a field's value changes, its entry in `errors` is cleared. After a submit, the first field marked by new errors is focused.

```tsx
import { createSignal } from "solid-js";
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";

async function submitToServer(data: FormData) {
  return { errors: { promoCode: "This promo code has expired" } };
}

export default function PromoForm() {
  const [errors, setErrors] = createSignal<Record<string, string>>({});

  return (
    <Form
      errors={errors()}
      onSubmit={async (event) => {
        event.preventDefault();
        if (!(event.currentTarget instanceof HTMLFormElement)) return;
        const response = await submitToServer(new FormData(event.currentTarget));
        setErrors(response.errors);
      }}
    >
      <Field.Root name="promoCode">
        <Field.Control />
        <Field.Error />
      </Field.Root>
    </Form>
  );
}
```

With `@solidjs/router`, return the errors from an `action()` and pass `useSubmission(action).result?.errors` to `errors` in the same way.

## Displaying errors

`<Field.Error>` without children shows the browser's validation message when the field is invalid. The `match` prop picks the validity state a message is for, which also lets your app handle translations.

```tsx
<Field.Error match="valueMissing">You must create a username</Field.Error>
```

`match={true}` always shows the error, whatever the validity, which suits errors you track yourself. `match={false}` (or no `match`) shows it whenever the field is invalid.

## Third party form libraries

The Base UI page shows React Hook Form and TanStack Form for React. For Solid, [TanStack Form](https://tanstack.com/form) and [Modular Forms](https://modularforms.dev) exist. Integrate them the same way. Pass `name`, `invalid`, `touched` and `dirty` to `<Field.Root>`, the value and `onValueChange` to `<Field.Control>` (or the control's own value props), and the library's error to `<Field.Error match={Boolean(error)}>`, which shows the message while that is true. Check that the library version you pick supports Solid 2.

## Differences from Base UI

- The React Hook Form and TanStack Form for React sections are not ported. Their hooks do not apply to Solid.
- `<Fieldset.Root>` is composed with the function form `render={(props) => <RadioGroup {...props} />}` so it renders on the server. Base UI uses the element form.
- React's `useActionState` example becomes a signal, or a router `action()` with `useSubmission`.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
