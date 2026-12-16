# Slider

An easily stylable range input.

## Usage guidelines

- **Form controls must have an accessible name.** Prefer `<Slider.Label>`, or put an `aria-label` on each `<Slider.Thumb>` when no visible label is rendered. See [Labeling a slider](#labeling-a-slider) and the [forms guide](../handbook/forms.md).

## Anatomy

Import the component and assemble its parts.

```tsx
import { Slider } from "@werkright/solid-base-ui/slider";

<Slider.Root>
  <Slider.Label />
  <Slider.Value />
  <Slider.Control>
    <Slider.Track>
      <Slider.Indicator />
      <Slider.Thumb />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>;
```

## Examples

### Hero

A single thumb slider labeled by `aria-label`.

```tsx
import { Slider } from "@werkright/solid-base-ui/slider";
import "./slider.css";

export default function ExampleSlider() {
  return (
    <Slider.Root defaultValue={25}>
      <Slider.Control class="Control">
        <Slider.Track class="Track">
          <Slider.Indicator class="Indicator" />
          <Slider.Thumb aria-label="Volume" class="Thumb" />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}
```

```css
.Control {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  width: 14rem;
  padding-block: 0.75rem;
  touch-action: none;
  user-select: none;
}

.Track {
  width: 100%;
  height: 0.25rem;
  background-color: oklch(92.2% 0 0deg);
  user-select: none;
}

.Indicator {
  background-color: oklch(14.5% 0 0deg);
  user-select: none;
}

.Thumb {
  box-sizing: border-box;
  width: 1rem;
  height: 1rem;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  user-select: none;

  &:has(:focus-visible) {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: 2px;
  }
}
```

The following examples reuse this CSS.

### Labeling a slider

A single thumb slider without a visible label, such as a volume control, can be labeled with `aria-label` on `<Slider.Thumb>`.

```tsx
<Slider.Root>
  <Slider.Control>
    <Slider.Track>
      <Slider.Indicator />
      <Slider.Thumb aria-label="Volume" />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>
```

A visible label is created with `<Slider.Label>`.

```tsx
<Slider.Root>
  <Slider.Label>Volume</Slider.Label>
  <Slider.Control>
    <Slider.Track>
      <Slider.Indicator />
      <Slider.Thumb />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>
```

For a range slider with a visible label, add `aria-label` on each thumb to tell them apart.

```tsx
<Slider.Root defaultValue={[25, 75]}>
  <Slider.Label>Price range</Slider.Label>
  <Slider.Control>
    <Slider.Track>
      <Slider.Indicator />
      <Slider.Thumb index={0} aria-label="Minimum price" />
      <Slider.Thumb index={1} aria-label="Maximum price" />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>
```

### Range slider

Pass an array of values and place one `<Slider.Thumb>` per value. For server rendering, also give each thumb a numeric `index` that matches the position of its value in the array. The `thumbCollisionBehavior` prop on `<Slider.Root>` controls what happens when thumbs collide during pointer interaction.

```tsx
<Slider.Root defaultValue={[25, 45]}>
  <Slider.Control class="Control">
    <Slider.Track class="Track">
      <Slider.Indicator class="Indicator" />
      <Slider.Thumb index={0} aria-label="Minimum value" class="Thumb" />
      <Slider.Thumb index={1} aria-label="Maximum value" class="Thumb" />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>
```

### Steps

Use `step` to snap the value to multiples of an increment, and `largeStep` for the increment of Page Up, Page Down and Shift with an arrow key.

```tsx
<Slider.Root
  class="Root"
  defaultValue={400}
  min={100}
  max={900}
  step={100}
  largeStep={200}
>
  <Slider.Label class="Label">Font weight</Slider.Label>
  <Slider.Value class="Value" />
  <Slider.Control class="Control">
    <Slider.Track class="Track">
      <Slider.Indicator class="Indicator" />
      <Slider.Thumb class="Thumb" />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>
```

```css
.Root {
  display: grid;
  grid-template-columns: 1fr 1fr;
  width: 14rem;
}

.Root .Control {
  grid-column: span 2;
  width: auto;
}

.Label {
  cursor: default;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.Value {
  font-size: 0.875rem;
  line-height: 1.25rem;
  text-align: end;
}
```

### Marks

Render your own tick marks and position each one along the track as a percentage of the value range. Marks are independent of the value granularity. Pair them with `step` to snap the thumb to each mark.

```tsx
import { For } from "solid-js";
import { Slider } from "@werkright/solid-base-ui/slider";

const MIN = 0;
const MAX = 100;
const MARKS = [0, 25, 50, 75, 100];

const valueToPercent = (value: number) => ((value - MIN) / (MAX - MIN)) * 100;

export default function MarksSlider() {
  return (
    <Slider.Root class="MarksRoot" defaultValue={40} min={MIN} max={MAX}>
      <Slider.Control class="Control">
        <Slider.Track class="Track">
          <Slider.Indicator class="Indicator" />
          <For each={MARKS}>
            {(mark) => (
              <div
                aria-hidden="true"
                class="Mark"
                style={{ left: `${valueToPercent(mark)}%` }}
              />
            )}
          </For>
          <Slider.Thumb aria-label="Volume" class="Thumb" />
        </Slider.Track>
      </Slider.Control>
      <div class="MarkLabels" aria-hidden="true">
        <For each={MARKS}>
          {(mark) => (
            <span class="MarkLabel" style={{ left: `${valueToPercent(mark)}%` }}>
              {mark}
            </span>
          )}
        </For>
      </div>
    </Slider.Root>
  );
}
```

```css
.MarksRoot {
  width: 14rem;
}

.MarksRoot .Control {
  width: auto;
  padding-block: 0.625rem;
}

.Mark {
  position: absolute;
  top: 50%;
  width: 1px;
  height: 0.5rem;
  background-color: oklch(14.5% 0 0deg);
  transform: translate(-50%, -50%);
}

.MarkLabels {
  position: relative;
  height: 1rem;
  user-select: none;
}

.MarkLabel {
  position: absolute;
  top: 0;
  font-size: 0.75rem;
  line-height: 1rem;
  color: oklch(43.9% 0 0deg);
  white-space: nowrap;
  transform: translateX(-50%);
}
```

### Thumb alignment

Set `thumbAlignment="edge"` to inset the thumb so its edge lines up with the edge of the control at `min` and `max`, instead of overflowing it like the default `"center"` alignment.

```tsx
<Slider.Root thumbAlignment="edge" defaultValue={25}>
  <Slider.Control class="Control">
    <Slider.Track class="Track">
      <Slider.Indicator class="Indicator" />
      <Slider.Thumb aria-label="Volume" class="Thumb" />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>
```

### Vertical

Set `orientation="vertical"` on `<Slider.Root>` to build a vertical slider. Every part gets `data-orientation`, so the CSS can switch on it.

```tsx
<Slider.Root orientation="vertical" defaultValue={35}>
  <Slider.Control class="Control">
    <Slider.Track class="Track">
      <Slider.Indicator class="Indicator" />
      <Slider.Thumb aria-label="Volume" class="Thumb" />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>
```

```css
.Control[data-orientation="vertical"] {
  width: auto;
  height: 8rem;
  padding-block: 0;
  padding-inline: 0.75rem;
}

.Track[data-orientation="vertical"] {
  width: 0.25rem;
  height: 100%;
}
```

### Controlled value

Hold the value in a signal. `onValueChange` fires on every movement, `onValueCommitted` once when the pointer is released or a key changes the value.

```tsx
import { createSignal } from "solid-js";
import { Slider } from "@werkright/solid-base-ui/slider";

export default function ControlledSlider() {
  const [value, setValue] = createSignal(50);
  return (
    <Slider.Root value={value()} onValueChange={(next) => setValue(next)}>
      <Slider.Label>Brightness</Slider.Label>
      <Slider.Value />
      <Slider.Control>
        <Slider.Track>
          <Slider.Indicator />
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}
```

### Form integration

Pass `name` to `<Slider.Root>`. Each thumb contains a native `<input type="range">` that carries the value.

```tsx
import { Form } from "@werkright/solid-base-ui/form";
import { Slider } from "@werkright/solid-base-ui/slider";

<Form>
  <Slider.Root name="volume">
    <Slider.Label>Volume</Slider.Label>
    <Slider.Control>
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
</Form>;
```

For a range slider in a form, [Fieldset](./fieldset.md) can provide the shared visible label while each thumb keeps its own `aria-label`.

```tsx
import { Field } from "@werkright/solid-base-ui/field";
import { Fieldset } from "@werkright/solid-base-ui/fieldset";
import { Slider } from "@werkright/solid-base-ui/slider";

<Field.Root>
  <Fieldset.Root
    render={(props) => <Slider.Root {...props} defaultValue={[25, 75]} />}
  >
    <Fieldset.Legend>Price range</Fieldset.Legend>
    <Slider.Control>
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb index={0} aria-label="Minimum price" />
        <Slider.Thumb index={1} aria-label="Maximum price" />
      </Slider.Track>
    </Slider.Control>
  </Fieldset.Root>
</Field.Root>;
```

## API reference

### Root

Groups all parts of the slider. Renders a `<div>` element with `role="group"`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| name | `string` | | Identifies the field when a form is submitted. |
| defaultValue | `number \| number[]` | `min` | The uncontrolled initial value. Use an array for a range slider. |
| value | `number \| number[]` | | The controlled value. For a range slider, one value per thumb. |
| onValueChange | `(value: number \| number[], eventDetails: Slider.Root.ChangeEventDetails) => void` | | Called when the value changes. `eventDetails.event.target.value` also holds the new value. Call `eventDetails.cancel()` to reject the change. |
| onValueCommitted | `(value: number \| number[], eventDetails: Slider.Root.CommitEventDetails) => void` | | Called when a change is committed, on pointer release or a keyboard change. Does not fire when nothing changed or the change was canceled. |
| form | `string` | | The id of the form that owns the thumb inputs. |
| locale | `Intl.LocalesArgument` | | The locale used to format the value. Defaults to the runtime locale. |
| format | `Intl.NumberFormatOptions` | | Options to format the value. |
| thumbAlignment | `"center" \| "edge" \| "edge-client-only"` | `"center"` | How thumbs align with the control at `min` and `max`. `"center"` puts the thumb center on the control edge. `"edge"` insets the thumb so its edge meets the control edge. `"edge-client-only"` is the same as `"edge"`. |
| thumbCollisionBehavior | `"push" \| "swap" \| "none"` | `"push"` | How thumbs behave when they collide during pointer interaction. `"push"` moves the other thumb along, `"swap"` lets thumbs pass each other, `"none"` stops at the neighbour. |
| step | `number` | `1` | The granularity of the value. `min` is the origin of valid values. |
| largeStep | `number` | `10` | The step for Page Up, Page Down and Shift with an arrow key. |
| minStepsBetweenValues | `number` | `0` | The minimum number of steps between values in a range slider. |
| min | `number` | `0` | The minimum value. Must differ from `max`. |
| max | `number` | `100` | The maximum value. Must differ from `min`. |
| disabled | `boolean` | `false` | Whether the slider ignores user interaction. |
| orientation | `"horizontal" \| "vertical"` | `"horizontal"` | The orientation. |
| class | `string \| ((state: Slider.Root.State) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state: Slider.Root.State) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state: Slider.Root.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. Prefer the function form. |

Change and commit reasons are `"input-change"`, `"track-press"`, `"drag"`, `"keyboard"` and `"none"`. Change details also carry `activeThumbIndex`.

All parts share the root state.

```ts
type SliderRootState = {
  activeThumbIndex: number;
  disabled: boolean;
  dragging: boolean;
  max: number;
  min: number;
  minStepsBetweenValues: number;
  orientation: "horizontal" | "vertical";
  step: number;
  values: readonly number[];
  touched: boolean;
  dirty: boolean;
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
};
```

Every part renders these data attributes.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| data-dragging | | Present while the user is dragging. |
| data-orientation | `"horizontal" \| "vertical"` | The orientation of the slider. |
| data-disabled | | Present when the slider is disabled. |
| data-valid | | Present when the slider is valid (inside `Field.Root`). |
| data-invalid | | Present when the slider is invalid (inside `Field.Root`). |
| data-dirty | | Present when the value changed from its initial value (inside `Field.Root`). |
| data-touched | | Present when the slider has been touched (inside `Field.Root`). |
| data-filled | | Present when the field has a value (inside `Field.Root`). |
| data-focused | | Present when a thumb is focused (inside `Field.Root`). |

### Label

An accessible label associated with the slider thumbs. Clicking it focuses the thumb of a single thumb slider. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

### Value

Displays the current value as text. Renders an `<output>` element whose `for` lists the thumb inputs. Multiple values are joined with an en dash surrounded by spaces.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| children | `((formattedValues: readonly string[], values: readonly number[]) => JSX.Element) \| null` | | Custom rendering of the formatted values. |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

### Control

The interactive part of the slider. Pressing it moves the nearest thumb and starts a drag. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

### Track

Contains the indicator and represents the whole range. Renders a `<div>` element with `position: relative`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

### Indicator

Visualizes the current value. Renders a `<div>` element positioned with inline styles.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

| CSS variable | Description |
| :--- | :--- |
| --start-position | The start of the indicator, set when `thumbAlignment` is not `"center"`. |
| --relative-size | The size of a range indicator, set when `thumbAlignment` is not `"center"`. |

### Thumb

The draggable part at the tip of the indicator. Renders a `<div>` element with a nested, visually hidden `<input type="range">`. Focus, blur, keyboard and ARIA props go to the input.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| aria-label | `string` | | Label of the input. |
| aria-valuetext | `string` | | Forwarded to `aria-valuetext` of the input. Ignored when `getAriaValueText` is set. |
| getAriaLabel | `((index: number) => string) \| null` | | Returns the `aria-label` of the input. |
| getAriaValueText | `((formattedValue: string, value: number, index: number) => string) \| null` | | Returns the `aria-valuetext` of the input. |
| index | `number` | | The index of the value this thumb controls. Required for server rendering of range sliders. |
| onBlur | `(event: FocusEvent) => void` | | Blur handler forwarded to the input. |
| onFocus | `(event: FocusEvent) => void` | | Focus handler forwarded to the input. |
| onKeyDown | `(event: KeyboardEvent) => void` | | Keydown handler forwarded to the input. |
| tabindex | `number` | | Tab index forwarded to the input. |
| disabled | `boolean` | `false` | Whether this thumb ignores user interaction. |
| inputRef | `(element: HTMLInputElement) => void` | | Ref callback for the nested input. |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

Besides the shared attributes, the thumb renders `data-index`, the index of the thumb. With `thumbAlignment` other than `"center"` the thumb sets `--position`, its offset along the track in percent.

## Differences from Base UI

- `render` takes a function `(props, state) => JSX.Element`, a tag name, or a JSX element. The element form only works in the browser, so use the function form with SSR.
- `inputRef` is a ref callback, and the input handlers take native `FocusEvent` and `KeyboardEvent` objects.
- `tabIndex` is spelled `tabindex`, following Solid.
- `thumbAlignment="edge-client-only"` is the same as `"edge"`. The thumb is positioned with CSS and renders on the server, so there is no client only variant to save bundle size.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
