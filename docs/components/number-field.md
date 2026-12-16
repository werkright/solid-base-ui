# Number Field

A numeric input element with increment and decrement buttons, and a scrub area.

## Usage guidelines

- **Form controls must have an accessible name.** Use a `<label>` element or the [Field](./field.md) component. See the [forms guide](../handbook/forms.md).

## Anatomy

Import the component and assemble its parts.

```tsx
import { NumberField } from "@werkright/solid-base-ui/number-field";

<NumberField.Root>
  <NumberField.ScrubArea>
    <NumberField.ScrubAreaCursor />
  </NumberField.ScrubArea>
  <NumberField.Group>
    <NumberField.Decrement />
    <NumberField.Input />
    <NumberField.Increment />
  </NumberField.Group>
</NumberField.Root>;
```

## Examples

### Hero

A field with a scrub area label, a custom scrub cursor and stepper buttons.

```tsx
import { NumberField } from "@werkright/solid-base-ui/number-field";
import type { JSX } from "@solidjs/web";
import "./number-field.css";

export default function ExampleNumberField() {
  const id = "amount-field";
  return (
    <NumberField.Root id={id} defaultValue={100} class="Field">
      <NumberField.ScrubArea class="ScrubArea">
        <label for={id} class="Label">
          Amount
        </label>
        <NumberField.ScrubAreaCursor class="ScrubAreaCursor">
          <CursorGrowIcon />
        </NumberField.ScrubAreaCursor>
      </NumberField.ScrubArea>

      <NumberField.Group class="Group">
        <NumberField.Decrement class="Decrement">
          <MinusIcon />
        </NumberField.Decrement>
        <NumberField.Input class="Input" />
        <NumberField.Increment class="Increment">
          <PlusIcon />
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  );
}

function CursorGrowIcon(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (
    <svg
      width="26"
      height="14"
      viewBox="0 0 24 14"
      fill="black"
      stroke="white"
      style={{ display: "block" }}
      {...props}
    >
      <path d="M19.5 5.5L6.49737 5.51844V2L1 6.9999L6.5 12L6.49737 8.5L19.5 8.5V12L25 6.9999L19.5 2V5.5Z" />
    </svg>
  );
}

function PlusIcon(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-linecap="square"
      stroke-linejoin="round"
      style={{ display: "block" }}
      {...props}
    >
      <path d="M1.5 8h13M8 14.5v-13" />
    </svg>
  );
}

function MinusIcon(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-linecap="square"
      stroke-linejoin="round"
      style={{ display: "block" }}
      {...props}
    >
      <path d="M1.5 8h13" />
    </svg>
  );
}
```

```css
.Field {
  display: flex;
  flex-direction: column;
  align-items: start;
  gap: 0.25rem;
}

.ScrubArea {
  cursor: ew-resize;
  font-weight: 700;
  user-select: none;
}

.ScrubAreaCursor {
  filter: drop-shadow(0 1px 1px rgb(0 0 0 / 50%));
}

.Label {
  cursor: ew-resize;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
  color: oklch(14.5% 0 0deg);
}

.Group {
  display: flex;
  height: 2rem;
}

.Input {
  box-sizing: border-box;
  margin: 0;
  padding: 0 0.5rem;
  border: 1px solid oklch(14.5% 0 0deg);
  border-radius: 0;
  width: 7ch;
  height: 100%;
  font-family: inherit;
  font-size: 0.875rem;
  background-color: white;
  color: oklch(14.5% 0 0deg);
  font-variant-numeric: tabular-nums;

  &:focus {
    z-index: 1;
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: -1px;
  }
}

.Decrement,
.Increment {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 1px solid oklch(14.5% 0 0deg);
  border-radius: 0;
  background-color: white;
  background-clip: padding-box;
  color: oklch(14.5% 0 0deg);
  user-select: none;

  @media (hover: hover) {
    &:hover:not([data-disabled]) {
      background-color: oklch(97% 0 0deg);
    }
  }

  &:active:not([data-disabled]) {
    background-color: oklch(92.2% 0 0deg);
  }

  &[data-disabled] {
    color: oklch(55.6% 0 0deg);
    border-color: oklch(55.6% 0 0deg);
  }
}

.Decrement {
  border-right: 0;
}

.Increment {
  border-left: 0;
}
```

### Controlled value

Hold the value in a signal and update it from `onValueChange`. The value is `null` while the input is empty.

```tsx
import { createSignal } from "solid-js";
import { NumberField } from "@werkright/solid-base-ui/number-field";

export default function ControlledNumberField() {
  const [value, setValue] = createSignal<number | null>(5);
  return (
    <NumberField.Root
      value={value()}
      onValueChange={(next) => setValue(next)}
      min={0}
      max={10}
    >
      <NumberField.Group>
        <NumberField.Decrement>-</NumberField.Decrement>
        <NumberField.Input aria-label="Quantity" />
        <NumberField.Increment>+</NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  );
}
```

### Formatting

Pass `Intl.NumberFormatOptions` to `format` and a locale to `locale`. Typed text is parsed in that locale, including localized digits, percent signs and currency symbols.

```tsx
<NumberField.Root
  defaultValue={1234.5}
  locale="de-DE"
  format={{ style: "currency", currency: "EUR" }}
>
  <NumberField.Input aria-label="Price" />
</NumberField.Root>
```

## API reference

### Root

Groups all parts of the number field and manages its state. Renders a `<div>` element, followed by a visually hidden `<input type="number">` that carries the value for form submission.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| name | `string` | | Identifies the field when a form is submitted. |
| defaultValue | `number` | | The uncontrolled initial value. Use `value` for a controlled field. |
| value | `number \| null` | | The raw numeric value of the field. |
| onValueChange | `(value: number \| null, eventDetails: NumberField.Root.ChangeEventDetails) => void` | | Called when the number value changes. `eventDetails.reason` names the cause (see below). Call `eventDetails.cancel()` to reject the change. |
| onValueCommitted | `(value: number \| null, eventDetails: NumberField.Root.CommitEventDetails) => void` | | Called when the value is committed. This happens on blur after typing, on pointer release after scrubbing or pressing a stepper button, and together with `onValueChange` for keyboard and wheel steps. |
| allowOutOfRange | `boolean` | `false` | Lets typed text go outside `min` and `max` without clamping, so native range validation can report it. Steps from keys, buttons, wheel and scrubbing still clamp. |
| form | `string` | | Identifies the form that owns the hidden input. |
| locale | `Intl.LocalesArgument` | | The locale used to format and parse the value. Defaults to the runtime locale. |
| snapOnStep | `boolean` | `false` | Whether the value snaps to the nearest step when incrementing or decrementing. |
| step | `number \| "any"` | `1` | Amount to change by with the buttons, arrow keys and scrubbing. `"any"` disables step validation and steps by `1`. |
| smallStep | `number` | `0.1` | Step used while the Alt key is held. |
| largeStep | `number` | `10` | Step used while the Shift key is held. |
| min | `number` | | The minimum value. |
| max | `number` | | The maximum value. |
| allowWheelScrub | `boolean` | `false` | Whether the mouse wheel changes the value while the input is focused and hovered. |
| format | `Intl.NumberFormatOptions` | | Options to format the input value. |
| disabled | `boolean` | `false` | Whether the component ignores user interaction. |
| readOnly | `boolean` | `false` | Whether the user is unable to change the value. |
| required | `boolean` | `false` | Whether a value is required before submitting a form. |
| inputRef | `(element: HTMLInputElement) => void` | | Ref callback for the hidden input element. |
| id | `string` | | The id of the `NumberField.Input` element. |
| class | `string \| ((state: NumberField.Root.State) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state: NumberField.Root.State) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state: NumberField.Root.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. Prefer the function form. |

The change reasons are `"input-change"`, `"input-clear"`, `"input-blur"`, `"input-paste"`, `"keyboard"`, `"increment-press"`, `"decrement-press"`, `"wheel"`, `"scrub"` and `"none"`. Commit reasons are the same set without `"input-change"` and `"input-paste"`. Change details for steps carry a `direction` of `1` or `-1`.

Every part shares the root state and renders the same data attributes.

```ts
type NumberFieldRootState = {
  value: number | null;
  inputValue: string;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  scrubbing: boolean;
  touched: boolean;
  dirty: boolean;
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
};
```

| Attribute | Description |
| :--- | :--- |
| data-disabled | Present when the number field is disabled. On the stepper buttons it is also present when the value reached `max` (Increment) or `min` (Decrement). |
| data-readonly | Present when the number field is read only. |
| data-required | Present when the number field is required. |
| data-valid | Present when the field is valid (inside `Field.Root`). |
| data-invalid | Present when the field is invalid (inside `Field.Root`). |
| data-dirty | Present when the value changed from its initial value (inside `Field.Root`). |
| data-touched | Present when the field has been touched (inside `Field.Root`). |
| data-filled | Present when the field has a value. |
| data-focused | Present when the input is focused (inside `Field.Root`). |
| data-scrubbing | Present while scrubbing. |

### Group

Groups the input with the increment and decrement buttons. Renders a `<div>` element with `role="group"`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

Data attributes are the same as on Root.

### Input

The text input of the number field. Renders an `<input type="text">` element with `aria-roledescription="Number field"`. Arrow Up and Arrow Down step the value, Home and End jump to `min` and `max` when they are set.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| aria-roledescription | `string` | `"Number field"` | Role description for assistive technology. It is not an accessible name. Use `Field.Label` or `aria-label` to name the control. |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

Data attributes are the same as on Root.

### ScrubArea

An area where the user can press and drag to change the value. Renders a `<span>` element with `role="presentation"`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| direction | `"horizontal" \| "vertical"` | `"horizontal"` | Cursor movement direction in the scrub area. |
| pixelSensitivity | `number` | `2` | How many pixels the pointer must move before the value changes. Higher is less sensitive. |
| teleportDistance | `number` | | Distance the cursor may move from the scrub area before it wraps around. Without it the cursor wraps at the viewport edges. |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

Data attributes are the same as on Root.

### ScrubAreaCursor

A custom element shown instead of the native cursor while scrubbing. Renders a `<span>` element, portaled into `document.body` with fixed positioning. It uses the [Pointer Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API) and only appears while the pointer is locked, which never happens for touch input.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

Data attributes are the same as on Root.

### Decrement

A stepper button that decreases the value. Renders a `<button>` element with `tabindex="-1"`, `aria-label="Decrease"` and `aria-controls` pointing at the input. Holding the pointer down repeats the step.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| disabled | `boolean` | `false` | Disables this button only. |
| nativeButton | `boolean` | `true` | Whether the rendered element is a native `<button>`. Set to `false` when `render` returns another element. |
| class | `string \| ((state) => string \| undefined)` | | CSS class, or a function that returns a class from the state. |
| style | `JSX.CSSProperties \| ((state) => JSX.CSSProperties \| undefined)` | | Style object, or a function that returns one from the state. |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element` | | Replaces the rendered element. |

Data attributes are the same as on Root.

### Increment

A stepper button that increases the value. Renders a `<button>` element with `aria-label="Increase"`. Same props and behavior as Decrement.

## Differences from Base UI

- `render` takes a function `(props, state) => JSX.Element`, a tag name, or a JSX element. The element form only works in the browser, so use the function form with SSR.
- `inputRef` is a ref callback instead of a React ref object.
- `ScrubArea` requests a pointer lock in WebKit too, and `ScrubAreaCursor` shows there once the lock is granted. Base UI skips the pointer lock and the custom cursor in WebKit to avoid the layout shift of Safari's lock notification.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
