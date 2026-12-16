# Radio Group

Provides shared state to a series of radio buttons.

## Usage guidelines

- **Form controls must have an accessible name.** Create it with `<label>` elements, or with the [Field](./field.md) and [Fieldset](./fieldset.md) components. See [Labeling a radio group](#labeling-a-radio-group) and the forms handbook.

## Anatomy

Import the components and assemble their parts. The radio parts are documented on the [Radio](./radio.md) page.

```tsx
import { Radio } from "@werkright/solid-base-ui/radio";
import { RadioGroup } from "@werkright/solid-base-ui/radio-group";

<RadioGroup>
  <Radio.Root>
    <Radio.Indicator />
  </Radio.Root>
</RadioGroup>;
```

## Examples

### Hero

```tsx
import { createUniqueId } from "solid-js";
import { Radio } from "@werkright/solid-base-ui/radio";
import { RadioGroup } from "@werkright/solid-base-ui/radio-group";

export default function ExampleRadioGroup() {
  const id = createUniqueId();
  return (
    <RadioGroup aria-labelledby={id} defaultValue="fuji-apple" class="RadioGroup">
      <div class="Caption" id={id}>
        Best apple
      </div>

      <label class="Item">
        <Radio.Root value="fuji-apple" class="Radio">
          <Radio.Indicator class="Indicator" />
        </Radio.Root>
        Fuji
      </label>

      <label class="Item">
        <Radio.Root value="gala-apple" class="Radio">
          <Radio.Indicator class="Indicator" />
        </Radio.Root>
        Gala
      </label>

      <label class="Item">
        <Radio.Root value="granny-smith-apple" class="Radio">
          <Radio.Indicator class="Indicator" />
        </Radio.Root>
        Granny Smith
      </label>
    </RadioGroup>
  );
}
```

```css
.RadioGroup {
  display: flex;
  flex-direction: column;
  align-items: start;
  gap: 0.25rem;
  color: oklch(14.5% 0 0deg);
}

.Caption {
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
}

.Item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.Radio {
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  width: 1rem;
  height: 1rem;
  align-items: center;
  justify-content: center;
  border: 1px solid oklch(14.5% 0 0deg);
  border-radius: 100%;
  background-color: white;
  color: white;
  padding: 0;
  margin: 0;
}

.Radio[data-checked] {
  background-color: oklch(14.5% 0 0deg);
  color: white;
}

.Radio:focus-visible {
  outline: 2px solid oklch(14.5% 0 0deg);
  outline-offset: 2px;
}

.Indicator {
  display: flex;
  align-items: center;
  justify-content: center;
}

.Indicator[data-unchecked] {
  display: none;
}

.Indicator::before {
  content: "";
  border-radius: 100%;
  width: 0.5rem;
  height: 0.5rem;
  background-color: currentcolor;
}
```

### Labeling a radio group

Label the group with `aria-labelledby` and a sibling label element.

```tsx
<div id="storage-type-label">Storage type</div>
<RadioGroup aria-labelledby="storage-type-label">{/* radios */}</RadioGroup>
```

An enclosing `<label>` is the simplest labeling pattern for each radio.

```tsx
<label>
  <Radio.Root value="ssd" />
  SSD
</label>
```

### Rendering as a native button

By default, `<Radio.Root>` renders a `<span>` element to support enclosing labels. Prefer rendering each radio as a native button when you use sibling labels (`for` and `id`).

```tsx
<div id="storage-type">Storage type</div>
<RadioGroup defaultValue="ssd" aria-labelledby="storage-type">
  <div>
    <label for="storage-type-ssd">SSD</label>
    <Radio.Root
      value="ssd"
      id="storage-type-ssd"
      nativeButton
      render={(props) => <button {...props} />}
    >
      <Radio.Indicator />
    </Radio.Root>
  </div>
</RadioGroup>
```

A native button inside a wrapping label also works through the `render` function. The hidden input is then placed outside the label.

```tsx
<RadioGroup defaultValue="ssd" aria-labelledby="storage-type">
  <Radio.Root
    value="ssd"
    nativeButton
    render={(props) => (
      <label>
        <button {...props} />
        SSD
      </label>
    )}
  />
</RadioGroup>
```

### Controlled

```tsx
import { createSignal } from "solid-js";

const [storage, setStorage] = createSignal("ssd");

<RadioGroup value={storage()} onValueChange={(value) => setStorage(String(value))}>
  <label>
    <Radio.Root value="ssd" />
    SSD
  </label>
  <label>
    <Radio.Root value="hdd" />
    HDD
  </label>
</RadioGroup>;
```

### Form integration

Use [Field](./field.md) and [Fieldset](./fieldset.md) for group labeling and form integration.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Fieldset } from "@werkright/solid-base-ui/fieldset";
import { Form } from "@werkright/solid-base-ui/form";

<Form>
  <Field.Root name="storageType">
    <Fieldset.Root render={(props) => <RadioGroup {...props} />}>
      <Fieldset.Legend>Storage type</Fieldset.Legend>
      <Field.Item>
        <Field.Label>
          <Radio.Root value="ssd" />
          SSD
        </Field.Label>
      </Field.Item>
      <Field.Item>
        <Field.Label>
          <Radio.Root value="hdd" />
          HDD
        </Field.Label>
      </Field.Item>
    </Fieldset.Root>
  </Field.Root>
</Form>;
```

## Keyboard

Arrow keys move focus to the next or previous enabled radio and select it (unless the group is read only). Left and Right are mirrored in a right to left context. Only the checked radio, or the first enabled one, is in the tab order.

## API reference

### RadioGroup

Provides shared state to a series of radio buttons. Renders a `<div>` element with `role="radiogroup"`.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| name | `string` | | Identifies the field when a form is submitted. |
| defaultValue | `Value` | | The value of the radio that is initially selected. Use `value` for a controlled group. |
| value | `Value` | | The value of the radio that is currently selected. Use `defaultValue` for an uncontrolled group. |
| onValueChange | `(value: unknown, details: RadioGroup.ChangeEventDetails) => void` | | Called when the value changes. Call `details.cancel()` to keep the old value. |
| form | `string` | | Identifies the form that owns the radio inputs. |
| disabled | `boolean` | `false` | Whether the component should ignore user interaction. |
| readOnly | `boolean` | `false` | Whether the user should be unable to select a different radio. |
| required | `boolean` | `false` | Whether a radio must be selected before submitting a form. |
| inputRef | `Ref<HTMLInputElement>` | | A ref to the hidden input of the radio in the tab order. |
| class | `string \| ((state: RadioGroup.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: RadioGroup.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: RadioGroup.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. Prefer the function form, it works with SSR. |

| Attribute | Description |
| :-- | :-- |
| data-disabled | Present when the radio group is disabled. |
| data-readonly | Present when the radio group is read only. |
| data-required | Present when the radio group is required. |
| data-valid | Present when the group is valid (inside Field.Root). |
| data-invalid | Present when the group is invalid (inside Field.Root). |
| data-dirty | Present when the value has changed (inside Field.Root). |
| data-touched | Present when the group has been touched (inside Field.Root). |
| data-filled | Present when a value is selected (inside Field.Root). |
| data-focused | Present when a radio is focused (inside Field.Root). |

```ts
type RadioGroupState = {
  readOnly: boolean;
  required: boolean;
  disabled: boolean;
  touched: boolean;
  dirty: boolean;
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
};

type RadioGroupChangeEventDetails = {
  reason: "none";
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  isCanceled: boolean;
  isPropagationAllowed: boolean;
};
```

For `Radio.Root` and `Radio.Indicator` see [Radio](./radio.md).

## Differences from Base UI

- `onValueChange` receives the value as `unknown`, so a handler typed with your own value type is accepted. Narrow it in the handler.
- Besides `data-disabled`, the group also renders `data-readonly`, `data-required` and the Field state attributes.
- `inputRef` points at the hidden input of the radio in the tab order (the checked one, else the first enabled one).
- `render` also accepts a JSX element, but that form only works in the browser. Use the function form for SSR.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
