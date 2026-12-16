# OTP Field

A one time password input composed of individual character slots.

## Usage guidelines

- **Form controls must have an accessible name.** Use a `<label>` element or the [Field](./field.md) component. See [Labeling an OTP field](#labeling-an-otp-field) and the [forms guide](../handbook/forms.md).

## Anatomy

Import the component and assemble its parts.

```tsx
import { OTPField } from "@werkright/solid-base-ui/otp-field";

<OTPField.Root length={6}>
  <OTPField.Input />
  <OTPField.Separator />
</OTPField.Root>;
```

## Examples

### Hero

Six numeric slots with a native label and a description.

```tsx
import { Repeat } from "solid-js";
import { OTPField } from "@werkright/solid-base-ui/otp-field";
import "./otp-field.css";

const OTP_LENGTH = 6;

export default function ExampleOTPField() {
  const id = "verification-code";
  const descriptionId = `${id}-description`;

  return (
    <div class="Field">
      <label for={id} class="Label">
        Verification code
      </label>
      <OTPField.Root
        id={id}
        length={OTP_LENGTH}
        aria-describedby={descriptionId}
        class="Root"
      >
        <Repeat count={OTP_LENGTH}>
          {(index) => (
            <OTPField.Input
              class="Input"
              aria-label={
                index === 0
                  ? undefined
                  : `Character ${index + 1} of ${OTP_LENGTH}`
              }
            />
          )}
        </Repeat>
      </OTPField.Root>
      <p id={descriptionId} class="Description">
        Enter the 6 character code we sent to your device.
      </p>
    </div>
  );
}
```

```css
.Field {
  display: flex;
  flex-direction: column;
  align-items: start;
  gap: 0.25rem;
  width: 100%;
  max-width: 20rem;
}

.Label {
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
  color: oklch(14.5% 0 0deg);
}

.Root {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
}

.Input {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 1px solid oklch(14.5% 0 0deg);
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0;
  font-family: inherit;
  font-size: 1rem;
  text-align: center;
  background-color: white;
  color: oklch(14.5% 0 0deg);

  &:focus {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: -1px;
  }
}

.Description {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: oklch(43.9% 0 0deg);
}
```

The following examples reuse this CSS.

### Labeling an OTP field

Pass an `id` to `<OTPField.Root>` and use a native `<label>` with a matching `for`. The first input takes the field label and ignores its own `aria-label`. Give the remaining inputs an `aria-label` so assistive technology announces which slot is focused. Add `aria-describedby` when supporting text should be announced with the field.

```tsx
<div>
  <label for="verification-code">Verification code</label>
  <OTPField.Root
    id="verification-code"
    length={6}
    aria-describedby="verification-code-description"
  >
    <OTPField.Input />
    <OTPField.Input aria-label="Character 2 of 6" />
    <OTPField.Input aria-label="Character 3 of 6" />
    <OTPField.Input aria-label="Character 4 of 6" />
    <OTPField.Input aria-label="Character 5 of 6" />
    <OTPField.Input aria-label="Character 6 of 6" />
  </OTPField.Root>
  <p id="verification-code-description">
    Enter the 6 character code we sent to your device.
  </p>
</div>
```

### Form integration

Use [Field](./field.md) to handle label associations and form integration.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";
import { OTPField } from "@werkright/solid-base-ui/otp-field";

<Form>
  <Field.Root name="verificationCode">
    <Field.Label>Verification code</Field.Label>
    <Field.Description>
      Enter the 6 character code we sent to your device.
    </Field.Description>
    <OTPField.Root length={6}>
      <OTPField.Input />
      <OTPField.Input aria-label="Character 2 of 6" />
      <OTPField.Input aria-label="Character 3 of 6" />
      <OTPField.Input aria-label="Character 4 of 6" />
      <OTPField.Input aria-label="Character 5 of 6" />
      <OTPField.Input aria-label="Character 6 of 6" />
    </OTPField.Root>
  </Field.Root>
</Form>;
```

Pass `autoSubmit` to submit the owning form when all slots are filled. Use `onValueComplete` to react to completion without submitting.

### Alphanumeric verification codes

Use `validationType="alphanumeric"` for recovery, backup or invite codes that mix letters and numbers.

```tsx
<OTPField.Root
  id="recovery-code"
  length={6}
  validationType="alphanumeric"
  class="Root"
>
  <Repeat count={6}>
    {(index) => (
      <OTPField.Input
        class="Input"
        aria-label={index === 0 ? undefined : `Character ${index + 1} of 6`}
      />
    )}
  </Repeat>
</OTPField.Root>
```

### Grouped layouts

Wrap subsets of inputs in your own elements and use `<OTPField.Separator>` to present the code in chunks such as `123 456`.

```tsx
<OTPField.Root id="grouped-code" length={6} class="Root">
  <div class="Group">
    <Repeat count={3}>
      {(index) => (
        <OTPField.Input
          class="Input"
          aria-label={index === 0 ? undefined : `Character ${index + 1} of 6`}
        />
      )}
    </Repeat>
  </div>
  <OTPField.Separator class="Separator" />
  <div class="Group">
    <Repeat count={3}>
      {(index) => (
        <OTPField.Input class="Input" aria-label={`Character ${index + 4} of 6`} />
      )}
    </Repeat>
  </div>
</OTPField.Root>
```

```css
.Group {
  display: flex;
  gap: 0.5rem;
}

.Separator {
  width: 1rem;
  height: 1px;
  background-color: currentColor;
  color: oklch(14.5% 0 0deg);
}
```

### Placeholder hints

`<OTPField.Input>` is a real input, so the native `placeholder` attribute and CSS work as usual. This example hides the hint in the focused slot.

```tsx
<OTPField.Root id="placeholder-code" length={6} class="Root">
  <Repeat count={6}>
    {(index) => (
      <OTPField.Input
        class="Input"
        placeholder="*"
        aria-label={index === 0 ? undefined : `Character ${index + 1} of 6`}
      />
    )}
  </Repeat>
</OTPField.Root>
```

```css
.Input::placeholder {
  color: oklch(43.9% 0 0deg);
}

.Input:focus::placeholder {
  color: transparent;
}
```

### Custom normalization

Use `normalizeValue` to normalize accepted values before the state updates, for example to convert codes to uppercase. It runs after `validationType` filtering, and its result is filtered against `validationType` again. Use `validationType="none"` when the normalizer should provide the full rule. Pair custom rules with `inputMode` for keyboard hints and `onValueInvalid` for rejected characters.

```tsx
import { Repeat, createSignal } from "solid-js";
import { OTPField } from "@werkright/solid-base-ui/otp-field";

export default function RecoveryCode() {
  const [invalid, setInvalid] = createSignal(false);
  const [status, setStatus] = createSignal("");
  let timer: ReturnType<typeof setTimeout> | undefined;

  return (
    <div class="Field">
      <label for="recovery" class="Label">
        Recovery code
      </label>
      <OTPField.Root
        id="recovery"
        length={6}
        validationType="alphanumeric"
        normalizeValue={(value) => value.toUpperCase()}
        onValueChange={() => setStatus("")}
        onValueInvalid={(value) => {
          setStatus(`Unsupported characters were ignored from ${value}.`);
          setInvalid(true);
          clearTimeout(timer);
          timer = setTimeout(() => setInvalid(false), 400);
        }}
        aria-describedby="recovery-description"
        class="Root"
      >
        <Repeat count={6}>
          {(index) => (
            <OTPField.Input
              class={["Input", { InputInvalid: invalid() }]}
              aria-label={index === 0 ? undefined : `Character ${index + 1} of 6`}
            />
          )}
        </Repeat>
      </OTPField.Root>
      <p id="recovery-description" class="Description">
        Letters and digits only. Letters are converted to uppercase.
      </p>
      <span aria-live="polite" class="ScreenReaderOnly">
        {status()}
      </span>
    </div>
  );
}
```

```css
.InputInvalid:focus {
  border-color: oklch(50.5% 0.213 27.518deg);
  outline: 2px solid oklch(50.5% 0.213 27.518deg);
  outline-offset: -1px;
  animation: otp-field-shake 180ms ease-in-out;
}

.ScreenReaderOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@keyframes otp-field-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-4px);
  }
  75% {
    transform: translateX(4px);
  }
}
```

### Masked entry

Use `mask` to obscure the code while it is typed. The slots then render as `type="password"`.

```tsx
<OTPField.Root id="access-code" length={6} mask class="Root">
  <Repeat count={6}>
    {(index) => (
      <OTPField.Input
        class="Input"
        aria-label={index === 0 ? undefined : `Character ${index + 1} of 6`}
      />
    )}
  </Repeat>
</OTPField.Root>
```

## API reference

### Root

Groups all OTP field parts and manages their state. Renders a `<div>` element with `role="group"`, followed by a visually hidden `<input>` that carries the value, `pattern`, `minlength` and `maxlength` for form submission and validation.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| length (required) | `number` | | The number of slots. Used to clamp values, detect completion and build validation markup before the slots mount. |
| name | `string` | | Identifies the field when a form is submitted. |
| defaultValue | `string` | | The uncontrolled initial value. |
| value | `string` | | The controlled value. |
| onValueChange | `(value: string, eventDetails: OTPField.Root.ChangeEventDetails) => void` | | Called when the value changes. Reasons are `"input-change"` (typing or autofill), `"input-clear"`, `"input-paste"` and `"keyboard"`. Call `eventDetails.cancel()` to reject the change. |
| onValueComplete | `(value: string, eventDetails: OTPField.Root.CompleteEventDetails) => void` | | Called when the value becomes complete, or when a complete value is pasted into a complete field. Runs after `onValueChange` and right before an `autoSubmit` submission. |
| onValueInvalid | `(value: string, eventDetails: OTPField.Root.InvalidEventDetails) => void` | | Called when entered text contains characters rejected by validation or normalization. `value` is the attempted text before normalization. |
| autoComplete | `string` | `"one-time-code"` | The autocomplete attribute of the first slot and the hidden input. |
| autoSubmit | `boolean` | `false` | Whether to submit the owning form when the value becomes complete. |
| form | `string` | | The id of the form that owns the inputs, when the field is outside it. |
| inputMode | `"none" \| "text" \| "tel" \| "url" \| "email" \| "numeric" \| "decimal" \| "search"` | | Virtual keyboard hint for the slots and the hidden input. Defaults to `"numeric"` for numeric validation and `"text"` for alpha and alphanumeric. |
| mask | `boolean` | `false` | Whether the slots mask entered characters. Pass `type` to individual inputs for a custom type. |
| normalizeValue | `(value: string) => string` | | Normalizes the value after whitespace and `validationType` filtering. The result is filtered again and clamped to `length`. Keep it idempotent, it may run several times for one edit. |
| validationType | `"numeric" \| "alpha" \| "alphanumeric" \| "none"` | `"numeric"` | The validation applied to the value. |
| disabled | `boolean` | `false` | Whether the component ignores user interaction. |
| readOnly | `boolean` | `false` | Whether the user is unable to change the value. |
| required | `boolean` | `false` | Whether a value is required before submitting a form. |
| id | `string` | | The id of the first input. Later inputs derive theirs from it (`{id}-2`, `{id}-3` and so on). |
| class | `string \| ((state: OTPField.Root.State) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state: OTPField.Root.State) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state: OTPField.Root.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. Prefer the function form. |

```ts
type OTPFieldRootState = {
  complete: boolean;
  disabled: boolean;
  length: number;
  readOnly: boolean;
  required: boolean;
  value: string;
  touched: boolean;
  dirty: boolean;
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
};
```

Complete and invalid event details have the reason `"input-change"` or `"input-paste"`.

| Attribute | Description |
| :--- | :--- |
| data-disabled | Present when the OTP field is disabled. |
| data-readonly | Present when the OTP field is read only. |
| data-required | Present when the OTP field is required. |
| data-valid | Present when the field is valid (inside `Field.Root`). |
| data-invalid | Present when the field is invalid (inside `Field.Root`). |
| data-dirty | Present when the value changed from its initial value (inside `Field.Root`). |
| data-touched | Present when the field has been touched (inside `Field.Root`). |
| data-complete | Present when all slots are filled. |
| data-filled | Present when the field contains at least one character. |
| data-focused | Present when one of the inputs is focused. |

### Input

An individual character slot. Renders an `<input>` element. Only the active slot is in the tab order. Arrow keys, Home and End move between slots (mirrored in right to left layouts), Backspace and Delete remove characters, and pasting fills the following slots.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| aria-label | `string` | | Label of this slot. Ignored on the first slot, which takes the field label. |
| class | `string \| ((state: OTPField.Input.State) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state: OTPField.Input.State) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state: OTPField.Input.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

```ts
type OTPFieldInputState = OTPFieldRootState & {
  /** The slot index. */
  index: number;
  /** The character in this slot. */
  value: string;
  /** Whether this slot contains a character. */
  filled: boolean;
};
```

Data attributes are the same as on Root, except `data-filled`, which is present when this slot contains a character.

### Separator

A separator between groups of slots, accessible to screen readers. This is the [Separator](./separator.md) component. Renders a `<div>` element with `role="separator"`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| orientation | `"horizontal" \| "vertical"` | `"horizontal"` | The orientation of the separator. |
| class | `string \| ((state: Separator.State) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state: Separator.State) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state: Separator.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

| Attribute | Type | Description |
| :--- | :--- | :--- |
| data-orientation | `"horizontal" \| "vertical"` | The orientation of the separator. |

## Differences from Base UI

- `render` takes a function `(props, state) => JSX.Element`, a tag name, or a JSX element. The element form only works in the browser, so use the function form with SSR.
- The first slot ignores `aria-label` silently. Base UI also prints a development warning.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
