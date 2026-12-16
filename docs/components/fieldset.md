# Fieldset

A native fieldset element with an easily stylable legend.

## Example

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Fieldset } from "@werkright/solid-base-ui/fieldset";

export default function ExampleFieldset() {
  return (
    <Fieldset.Root class="fieldset">
      <Fieldset.Legend class="legend">Billing details</Fieldset.Legend>

      <Field.Root class="field">
        <Field.Label class="label">Company</Field.Label>
        <Field.Control placeholder="Enter company name" class="input" />
      </Field.Root>

      <Field.Root class="field">
        <Field.Label class="label">Tax ID</Field.Label>
        <Field.Control placeholder="Enter fiscal number" class="input" />
      </Field.Root>
    </Fieldset.Root>
  );
}
```

```css
.fieldset {
  border: 0;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 16rem;
}

.legend {
  border-bottom: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  font-weight: 700;
  font-size: 1rem;
  line-height: 1.5rem;
  color: light-dark(oklch(14.5% 0 0deg), white);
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

.input::placeholder {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.input:focus {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}
```

## Anatomy

Import the component and assemble its parts.

```tsx
import { Fieldset } from "@werkright/solid-base-ui/fieldset";

<Fieldset.Root>
  <Fieldset.Legend />
</Fieldset.Root>;
```

## API reference

Every part also accepts the attributes of the element it renders. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Root

Groups a shared legend with related controls. Renders a `<fieldset>` element. Its `aria-labelledby` points at the first legend.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| disabled | `boolean` | `false` | Whether the fieldset and every field inside it ignore user interaction. A disabled parent fieldset also disables nested ones. |
| class | `string \| ((state: Fieldset.Root.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Fieldset.Root.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Fieldset.Root.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-disabled | Present when the fieldset is disabled. |

### Legend

An accessible label that is automatically associated with the fieldset. Renders a `<div>` element. Accepts `class`, `style` and `render`.

| Attribute | Description |
| :--- | :--- |
| data-disabled | Present when the fieldset is disabled. |

### State

Root and Legend share the same state.

```ts
type FieldsetState = {
  /** Whether the fieldset ignores user interaction. */
  disabled: boolean;
};
```

## Differences from Base UI

- `class` replaces `className`.
- `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
