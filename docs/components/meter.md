# Meter

A graphical display of a numeric value within a range.

## Example

```tsx
import { Meter } from "@werkright/solid-base-ui/meter";

export default function ExampleMeter() {
  return (
    <Meter.Root class="meter" value={24}>
      <Meter.Label class="meter-label">Storage Used</Meter.Label>
      <Meter.Value class="meter-value" />
      <Meter.Track class="meter-track">
        <Meter.Indicator class="meter-indicator" />
      </Meter.Track>
    </Meter.Root>
  );
}
```

```css
.meter {
  display: grid;
  grid-template-columns: 1fr 1fr;
  row-gap: 0.5rem;
  width: 15rem;
  max-width: 100%;
}

.meter-label,
.meter-value {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: light-dark(oklch(14.5% 0 0deg), white);
}

.meter-value {
  text-align: right;
}

.meter-track {
  grid-column: 1 / 3;
  overflow: hidden;
  height: 0.75rem;
  background-color: light-dark(oklch(92.2% 0 0deg), oklch(26.9% 0 0deg));
}

.meter-indicator {
  background-color: light-dark(oklch(14.5% 0 0deg), white);
  transition: width 500ms;
}
```

The same example with Tailwind classes.

```tsx
<Meter.Root class="grid w-60 max-w-full grid-cols-2 gap-y-2" value={24}>
  <Meter.Label class="text-sm text-neutral-950 dark:text-white">
    Storage Used
  </Meter.Label>
  <Meter.Value class="text-right text-sm text-neutral-950 dark:text-white" />
  <Meter.Track class="col-span-2 h-3 overflow-hidden bg-neutral-200 dark:bg-neutral-800">
    <Meter.Indicator class="bg-neutral-950 transition-[width] duration-500 dark:bg-white" />
  </Meter.Track>
</Meter.Root>
```

## Anatomy

Import the component and assemble its parts.

```tsx
import { Meter } from "@werkright/solid-base-ui/meter";

<Meter.Root>
  <Meter.Label />
  <Meter.Track>
    <Meter.Indicator />
  </Meter.Track>
  <Meter.Value />
</Meter.Root>;
```

## API reference

Every part also accepts the attributes of the element it renders. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Root

Groups all parts of the meter and provides the value for screen readers. Renders a `<div>` element with `role="meter"`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| value (required) | `number` | | The current value. |
| min | `number` | `0` | The minimum value. |
| max | `number` | `100` | The maximum value. |
| format | `Intl.NumberFormatOptions` | | Options to format the value. Without it the value is shown as a percentage of the range. |
| locale | `Intl.LocalesArgument` | runtime locale | The locale used by `Intl.NumberFormat` when formatting the value. |
| getAriaValueText | `(formattedValue: string, value: number) => string` | | Returns a human readable text alternative for `aria-valuenow`. |
| aria-valuetext | `string` | | A user friendly name for the current value. Wins over `getAriaValueText`. |
| class | `string \| ((state: Meter.Root.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Meter.Root.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Meter.Root.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

`Meter.Root.State` is an empty object.

### Label

An accessible label for the meter. Renders a `<span>` element. Its `id` is set as `aria-labelledby` on the root. Accepts `class`, `style` and `render`.

### Track

Contains the indicator and represents the entire range of the meter. Renders a `<div>` element. Accepts `class`, `style` and `render`.

### Indicator

Visualizes the position of the value along the range. Renders a `<div>` element with an inline `width` set to the value's percentage of the range. Accepts `class`, `style` and `render`.

### Value

A text element displaying the current value. Renders a `<span>` element hidden from screen readers (the root carries the value).

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| children | `((formattedValue: string, value: number) => JSX.Element) \| null` | | Renders custom content from the formatted and raw value. Without it the formatted value is shown. |
| class | `string \| ((state: Meter.Value.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Meter.Value.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Meter.Value.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

## Differences from Base UI

- `class` replaces `className`.
- `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
