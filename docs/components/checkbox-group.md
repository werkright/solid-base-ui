# Checkbox Group

Provides shared state to a series of checkboxes.

## Example

```tsx
import type { JSX } from "@solidjs/web";
import { createUniqueId } from "solid-js";
import { Checkbox } from "@werkright/solid-base-ui/checkbox";
import { CheckboxGroup } from "@werkright/solid-base-ui/checkbox-group";

const apples = [
  { value: "fuji-apple", label: "Fuji" },
  { value: "gala-apple", label: "Gala" },
  { value: "granny-smith-apple", label: "Granny Smith" },
];

export default function ExampleCheckboxGroup() {
  const id = createUniqueId();
  return (
    <CheckboxGroup
      aria-labelledby={id}
      defaultValue={["fuji-apple"]}
      class="checkbox-group"
    >
      <div class="checkbox-group-caption" id={id}>
        Apples
      </div>
      {apples.map((apple) => (
        <label class="checkbox-group-item">
          <Checkbox.Root name="apple" value={apple.value} class="checkbox">
            <Checkbox.Indicator class="checkbox-indicator">
              <CheckIcon />
            </Checkbox.Indicator>
          </Checkbox.Root>
          {apple.label}
        </label>
      ))}
    </CheckboxGroup>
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
.checkbox-group {
  display: flex;
  flex-direction: column;
  align-items: start;
  gap: 0.25rem;
  color: light-dark(oklch(14.5% 0 0deg), white);
}

.checkbox-group-caption {
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
}

.checkbox-group-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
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

- **Form controls must have an accessible name.** Use `<label>` elements, or the [Field](./field.md) and [Fieldset](./fieldset.md) components. See [Labeling a checkbox group](#labeling-a-checkbox-group).

## Anatomy

Checkbox Group is composed with [Checkbox](./checkbox.md). Import both and place them together.

```tsx
import { Checkbox } from "@werkright/solid-base-ui/checkbox";
import { CheckboxGroup } from "@werkright/solid-base-ui/checkbox-group";

<CheckboxGroup>
  <Checkbox.Root />
</CheckboxGroup>;
```

## Examples

### Labeling a checkbox group

Label the group with `aria-labelledby` pointing at a sibling element.

```tsx
<div id="protocols-label">Allowed network protocols</div>
<CheckboxGroup aria-labelledby="protocols-label">{/* ... */}</CheckboxGroup>
```

An enclosing `<label>` is the simplest labeling pattern for each checkbox.

```tsx
<label>
  <Checkbox.Root value="http" />
  HTTP
</label>
```

### Rendering as a native button

`Checkbox.Root` renders a `<span>` by default, so it can sit inside an enclosing label. Prefer a native button when each label is a sibling that points at its checkbox with `for` and `id`.

```tsx
<div id="protocols-label">Allowed network protocols</div>
<CheckboxGroup aria-labelledby="protocols-label">
  <div>
    <label for="protocol-http">HTTP</label>
    <Checkbox.Root
      id="protocol-http"
      value="http"
      nativeButton
      render={(props) => <button {...props} />}
    >
      <Checkbox.Indicator />
    </Checkbox.Root>
  </div>
</CheckboxGroup>
```

A native button can still have a wrapping label. Return the label from the `render` function, so the hidden input ends up outside it.

```tsx
<CheckboxGroup aria-labelledby="protocols-label">
  <Checkbox.Root
    value="http"
    nativeButton
    render={(props) => (
      <label>
        <button {...props} />
        HTTP
      </label>
    )}
  />
</CheckboxGroup>
```

### Form integration

Use [Field](./field.md) and [Fieldset](./fieldset.md) for group labeling and form integration. The fieldset renders the group through its `render` function.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Fieldset } from "@werkright/solid-base-ui/fieldset";
import { Form } from "@werkright/solid-base-ui/form";

<Form>
  <Field.Root name="allowedNetworkProtocols">
    <Fieldset.Root render={(props) => <CheckboxGroup {...props} />}>
      <Fieldset.Legend>Allowed network protocols</Fieldset.Legend>
      <Field.Item>
        <Field.Label>
          <Checkbox.Root value="http" />
          HTTP
        </Field.Label>
      </Field.Item>
      <Field.Item>
        <Field.Label>
          <Checkbox.Root value="https" />
          HTTPS
        </Field.Label>
      </Field.Item>
      <Field.Item>
        <Field.Label>
          <Checkbox.Root value="ssh" />
          SSH
        </Field.Label>
      </Field.Item>
    </Fieldset.Root>
  </Field.Root>
</Form>;
```

### Parent checkbox

A checkbox can control the other checkboxes of a group.

1. Make the `CheckboxGroup` controlled.
2. Pass the values of all child checkboxes to its `allValues` prop.
3. Add the `parent` prop to the controlling `Checkbox.Root`.

The group makes the parent checkbox indeterminate when some, but not all, child checkboxes are checked. Clicking the parent cycles through all checked, none checked and the last mixed selection. Disabled children keep their state.

`CheckIcon` is the icon from the first example.

```tsx
import type { JSX } from "@solidjs/web";
import { createSignal, createUniqueId } from "solid-js";
import { Checkbox } from "@werkright/solid-base-ui/checkbox";
import { CheckboxGroup } from "@werkright/solid-base-ui/checkbox-group";

const apples = ["fuji-apple", "gala-apple", "granny-smith-apple"];

export default function ExampleParentCheckbox() {
  const id = createUniqueId();
  const [value, setValue] = createSignal<string[]>([]);

  return (
    <CheckboxGroup
      aria-labelledby={id}
      value={value()}
      onValueChange={(next) => setValue(next)}
      allValues={apples}
      class="checkbox-group"
      style={{ "margin-left": "1rem" }}
    >
      <label class="checkbox-group-item" id={id} style={{ "margin-left": "-1rem" }}>
        <Checkbox.Root class="checkbox" parent>
          <Checkbox.Indicator
            class="checkbox-indicator"
            render={(props, state) => (
              <span {...props}>
                {state.indeterminate ? <HorizontalRuleIcon /> : <CheckIcon />}
              </span>
            )}
          />
        </Checkbox.Root>
        Apples
      </label>
      <label class="checkbox-group-item">
        <Checkbox.Root value="fuji-apple" class="checkbox">
          <Checkbox.Indicator class="checkbox-indicator">
            <CheckIcon />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Fuji
      </label>
      <label class="checkbox-group-item">
        <Checkbox.Root value="gala-apple" class="checkbox">
          <Checkbox.Indicator class="checkbox-indicator">
            <CheckIcon />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Gala
      </label>
      <label class="checkbox-group-item">
        <Checkbox.Root value="granny-smith-apple" class="checkbox">
          <Checkbox.Indicator class="checkbox-indicator">
            <CheckIcon />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Granny Smith
      </label>
    </CheckboxGroup>
  );
}

function HorizontalRuleIcon(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke-width="1"
      style={{ display: "block" }}
      {...props}
    >
      <line
        x1="3"
        y1="12"
        x2="21"
        y2="12"
        stroke="currentColor"
        vector-effect="non-scaling-stroke"
      />
    </svg>
  );
}
```

The parent checkbox gets `aria-controls` with the ids of its child checkboxes.

## API reference

`CheckboxGroup` is a single component. It renders a `<div>` element with `role="group"` and also accepts the attributes of that element. `class` and `style` take a value or a function of the state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| defaultValue | `string[]` | `[]` | Values of the checkboxes that are initially ticked. Use for an uncontrolled group. |
| value | `string[]` | | Values of the checkboxes that are ticked. Use for a controlled group. |
| onValueChange | `(value: string[], eventDetails: CheckboxGroup.ChangeEventDetails) => void` | | Called when a checkbox in the group is ticked or unticked, with the new value. Calling `eventDetails.cancel()` keeps the current value. |
| allValues | `string[]` | | Values of all checkboxes in the group. Needed for a parent checkbox. |
| disabled | `boolean` | `false` | Whether the group and all its checkboxes ignore user interaction. |
| class | `string \| ((state: CheckboxGroup.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: CheckboxGroup.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: CheckboxGroup.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-disabled | Present when the group is disabled. |
| data-valid | Present when the group is valid (inside Field.Root). |
| data-invalid | Present when the group is invalid (inside Field.Root). |
| data-dirty | Present when the value has changed (inside Field.Root). |
| data-touched | Present when the group has been touched (inside Field.Root). |
| data-filled | Present when a checkbox is ticked (inside Field.Root). |
| data-focused | Present when a checkbox is focused (inside Field.Root). |

Inside a Field the group is labelled by the field label and described by its description and error, unless you pass your own `aria-labelledby` or `aria-describedby`.

```ts
type CheckboxGroupState = {
  disabled: boolean;
  touched: boolean;
  dirty: boolean;
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
};

type CheckboxGroupChangeEventDetails = {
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

- `class` replaces `className`, and labels use `for` instead of `htmlFor`.
- `render` also accepts a tag name. The JSX element form (`render={<CheckboxGroup />}`) only works in the browser, use the function form for server rendered parts.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
