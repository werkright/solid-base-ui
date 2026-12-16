# Select

A common form component for choosing a predefined value in a dropdown menu.

## Usage guidelines

- **Prefer Combobox for large lists.** Select is not filterable, apart from basic keyboard typeahead that finds items by highlighting them. Prefer [Combobox](./combobox.md) when the list is large enough to need filtering.
- **Special positioning behavior.** By default the popup overlaps its trigger so the selected item's text lines up with the trigger's value text. This [can be turned off](#positioning).
- **Form controls must have an accessible name.** Prefer `<Select.Label>`, or give `<Select.Trigger>` an `aria-label` when no visible label is rendered. See [Labeling a select](#labeling-a-select).
- **Closing animations.** The popup stays rendered until its closing animation finishes.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Select } from "@werkright/solid-base-ui/select";

<Select.Root>
  <Select.Label />
  <Select.Trigger>
    <Select.Value />
    <Select.Icon />
  </Select.Trigger>

  <Select.Portal>
    <Select.Backdrop />
    <Select.Positioner>
      <Select.Popup>
        <Select.ScrollUpArrow />
        <Select.Arrow />
        <Select.List>
          <Select.Item>
            <Select.ItemText />
            <Select.ItemIndicator />
          </Select.Item>
          <Select.Separator />
          <Select.Group>
            <Select.GroupLabel />
          </Select.Group>
        </Select.List>
        <Select.ScrollDownArrow />
      </Select.Popup>
    </Select.Positioner>
  </Select.Portal>
</Select.Root>;
```

## Positioning

`<Select.Positioner>` has a prop called `alignItemWithTrigger`, which makes it behave differently from other positioners by default. The popup overlaps the trigger so the selected item's text is aligned with the trigger's value text. While this mode is active, `data-side` is `"none"` on the positioner, the popup and the other parts that report a side.

Set `alignItemWithTrigger` to `false` to keep the popup from overlapping its trigger. While it is `true` (the default), note the following.

- **It depends on the input type.** The aligned mode is skipped when the popup was opened by touch.
- **It depends on viewport space.** There must be enough room to align the texts without making the popup too short (about 100px), otherwise the popup falls back to the anchored placement. The trigger must also be at least 20px away from the top and bottom edges of the viewport.
- **Other positioning props are ignored.** `side`, `align` and the offsets only apply when `alignItemWithTrigger` is `false` or in fallback mode.
- **Resizing closes it.** A window resize closes a popup that is aligned with its trigger.

## Examples

### Select with a label and scroll arrows

```tsx
import { For } from "solid-js";
import { Select } from "@werkright/solid-base-ui/select";
import "./select.css";

const apples = [
  { label: "Gala", value: "gala" },
  { label: "Fuji", value: "fuji" },
  { label: "Honeycrisp", value: "honeycrisp" },
  { label: "Granny Smith", value: "granny-smith" },
  { label: "Pink Lady", value: "pink-lady" },
];

export default function ExampleSelect() {
  return (
    <div class="Field">
      <Select.Root items={apples}>
        <Select.Label class="Label">Apple</Select.Label>
        <Select.Trigger class="Select">
          <Select.Value class="Value" placeholder="Select apple" />
          <Select.Icon>
            <CaretUpDownIcon />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner class="Positioner" sideOffset={4}>
            <Select.Popup class="Popup">
              <Select.ScrollUpArrow class="ScrollArrow">
                <CaretUpIcon />
              </Select.ScrollUpArrow>
              <Select.List class="List">
                <For each={apples}>
                  {(apple) => (
                    <Select.Item value={apple.value} class="Item">
                      <Select.ItemIndicator class="ItemIndicator">
                        <CheckIcon />
                      </Select.ItemIndicator>
                      <Select.ItemText class="ItemText">
                        {apple.label}
                      </Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.List>
              <Select.ScrollDownArrow class="ScrollArrow">
                <CaretDownIcon />
              </Select.ScrollDownArrow>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

function CaretUpDownIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
      style={{ display: "block" }}
    >
      <path d="M11 10H5l3 3.5zm0-4H5l3-3.5z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      style={{ display: "block" }}
    >
      <path d="m2.5 8.5 4 4 7-9" />
    </svg>
  );
}

function CaretUpIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
      style={{ display: "block" }}
    >
      <path d="M12 10H4l4-4.5z" />
    </svg>
  );
}

function CaretDownIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
      style={{ display: "block" }}
    >
      <path d="M12 6H4l4 4.5z" />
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

.Label {
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
  color: oklch(14.5% 0 0deg);
  cursor: default;
}

.Value[data-placeholder] {
  color: oklch(55.6% 0 0deg);
}

.Select {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-width: 10rem;
  height: 2rem;
  margin: 0;
  padding-left: 0.5rem;
  padding-right: 0.25rem;
  outline: 0;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1;
  white-space: nowrap;
  color: oklch(14.5% 0 0deg);
  user-select: none;

  @media (hover: hover) {
    &:hover:not([data-disabled]) {
      background-color: oklch(97% 0 0deg);
    }
  }

  &[data-pressed] {
    background-color: oklch(97% 0 0deg);
  }

  &:active:not([data-disabled]) {
    background-color: oklch(92.2% 0 0deg);
  }

  &[data-disabled] {
    color: oklch(55.6% 0 0deg);
    border-color: oklch(55.6% 0 0deg);
  }

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: -1px;
  }
}

.Positioner {
  outline: none;
  user-select: none;
}

.Popup {
  box-sizing: border-box;
  min-width: var(--anchor-width);
  outline: 0;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  background-clip: padding-box;
  color: oklch(14.5% 0 0deg);
  transform-origin: var(--transform-origin);
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
  transition:
    transform 100ms ease-out,
    opacity 100ms ease-out;

  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
    transform: scale(0.98);
  }

  &[data-side="none"] {
    min-width: calc(var(--anchor-width) + 1.75rem);
    opacity: 1;
    transform: translateY(1px);
    transition: none;
  }
}

.List {
  box-sizing: border-box;
  position: relative;
  max-height: var(--available-height);
  padding-block: 0.25rem;
  overflow-y: auto;
  scroll-padding-block: 1.5rem;
}

.Item {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: 1rem 1fr;
  gap: 0.5rem;
  align-items: center;
  padding: 0.375rem 1rem 0.375rem 0.625rem;
  outline: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  cursor: default;
  user-select: none;

  &[data-highlighted] {
    background-color: oklch(14.5% 0 0deg);
    color: white;
  }
}

.ItemIndicator {
  grid-column-start: 1;
}

.ItemText {
  grid-column-start: 2;
}

.ScrollArrow {
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 1rem;
  background-color: white;
  font-size: 0.75rem;
  cursor: default;

  &::before {
    content: "";
    position: absolute;
    left: 0;
    width: 100%;
    height: 100%;
  }

  &[data-direction="up"] {
    top: 0;

    &[data-side="none"]::before {
      top: -100%;
    }
  }

  &[data-direction="down"] {
    bottom: 0;

    &[data-side="none"]::before {
      bottom: -100%;
    }
  }
}
```

The positioner is a `popover="manual"` element in the top layer, so it needs no `z-index`.

### Typed wrapper component

`Select.Root` is generic over the value type and over `multiple`, so a wrapper keeps full type inference.

```tsx
import type { JSX } from "@solidjs/web";
import { Select } from "@werkright/solid-base-ui/select";

export function MySelect<Value, Multiple extends boolean | undefined = false>(
  props: Select.Root.Props<Value, Multiple>,
): JSX.Element {
  return <Select.Root {...props}>{props.children}</Select.Root>;
}
```

### Formatting the value

Without help, `<Select.Value>` renders the raw value. Pass `items` to `<Select.Root>` and it renders the matching label instead.

```tsx
const items = [
  { value: null, label: "Select theme" },
  { value: "system", label: "System default" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

<Select.Root items={items}>
  <Select.Value />
</Select.Root>;
```

`items` can also be a record from value to label. A function child of `<Select.Value>` renders a formatted value.

```tsx
const fonts = {
  monospace: "Monospace",
  serif: "Serif",
  "sans-serif": "Sans-serif",
};

<Select.Value>
  {(value: keyof typeof fonts) => (
    <span style={{ "font-family": value }}>{fonts[value]}</span>
  )}
</Select.Value>;
```

[Object values](#object-values) avoid the lookup entirely.

### Labeling a select

Use `<Select.Label>` for a visible label.

```tsx
<Select.Root>
  <Select.Label>Theme</Select.Label>
  {/* trigger and popup */}
</Select.Root>
```

`<Select.Label>` renders a `<div>`. Clicking it focuses the trigger without opening the popup.

### Placeholder values

Use the `placeholder` prop of `<Select.Value>` to show text while nothing is selected.

```tsx
const items = [
  { value: "system", label: "System default" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

<Select.Root items={items}>
  <Select.Value placeholder="Select theme" />
</Select.Root>;
```

With a placeholder, users cannot clear the value from the select itself. To make it clearable from the popup, add a `null` item to the list. Its label then wins over the placeholder.

```tsx
const items = [
  { value: null, label: "Select theme" },
  { value: "system", label: "System default" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];
```

### Multiple selection

Add `multiple` to `<Select.Root>` to allow several selections. The value is then an array, and choosing an item toggles it without closing the popup.

```tsx
import { For } from "solid-js";
import { Select } from "@werkright/solid-base-ui/select";
import "./select.css";

const languages = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "csharp", label: "C#" },
  { value: "php", label: "PHP" },
  { value: "cpp", label: "C++" },
  { value: "rust", label: "Rust" },
  { value: "go", label: "Go" },
  { value: "swift", label: "Swift" },
];

function renderValue(value: string[]) {
  if (value.length === 0) return "Select languages";
  const first = languages.find(
    (language) => language.value === value[0],
  )?.label;
  const more = value.length > 1 ? ` (+${value.length - 1} more)` : "";
  return first + more;
}

export default function MultiSelectExample() {
  return (
    <div class="Field">
      <Select.Root multiple defaultValue={["javascript", "typescript"]}>
        <Select.Label class="Label">Languages</Select.Label>
        <Select.Trigger class="Select">
          <Select.Value class="Value">{renderValue}</Select.Value>
          <Select.Icon>
            <CaretUpDownIcon />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            class="Positioner"
            sideOffset={4}
            alignItemWithTrigger={false}
          >
            <Select.Popup class="Popup MultiplePopup">
              <For each={languages}>
                {(language) => (
                  <Select.Item value={language.value} class="Item">
                    <Select.ItemIndicator class="ItemIndicator">
                      <CheckIcon />
                    </Select.ItemIndicator>
                    <Select.ItemText class="ItemText">
                      {language.label}
                    </Select.ItemText>
                  </Select.Item>
                )}
              </For>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
```

The icons are the ones from the first example. Without `<Select.List>` the popup is the scroll container.

```css
.MultiplePopup {
  max-height: var(--available-height);
  padding-block: 0.25rem;
  overflow-y: auto;
}
```

### Object values

Items can use objects as values. The full object is then available in render functions, and `items` is not needed for the label lookup. `itemToStringValue` turns the object into the string submitted with a form.

```tsx
import { For } from "solid-js";
import { Select } from "@werkright/solid-base-ui/select";
import "./select.css";

type ShippingMethod = {
  id: string;
  name: string;
  duration: string;
  price: string;
};

const shippingMethods: ShippingMethod[] = [
  {
    id: "standard",
    name: "Standard",
    duration: "Delivers in 4 to 6 business days",
    price: "$4.99",
  },
  {
    id: "express",
    name: "Express",
    duration: "Delivers in 2 to 3 business days",
    price: "$9.99",
  },
  {
    id: "overnight",
    name: "Overnight",
    duration: "Delivers next business day",
    price: "$19.99",
  },
];

export default function ObjectValueSelect() {
  return (
    <div class="Field">
      <Select.Root
        defaultValue={shippingMethods[0]}
        itemToStringValue={(item) => item.id}
      >
        <Select.Label class="Label">Shipping method</Select.Label>
        <Select.Trigger class="Select">
          <Select.Value>
            {(method: ShippingMethod) => (
              <span class="ValueText">
                <span class="ValuePrimary">{method.name}</span>
                <span class="ValueSecondary">
                  {method.duration} ({method.price})
                </span>
              </span>
            )}
          </Select.Value>
          <Select.Icon>
            <CaretUpDownIcon />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner class="Positioner" sideOffset={4}>
            <Select.Popup class="Popup">
              <Select.List class="List">
                <For each={shippingMethods}>
                  {(method) => (
                    <Select.Item value={method} class="Item">
                      <Select.ItemIndicator class="ItemIndicator">
                        <CheckIcon />
                      </Select.ItemIndicator>
                      <Select.ItemText class="ItemText ItemStack">
                        <span>{method.name}</span>
                        <span class="ItemDescription">
                          {method.duration} ({method.price})
                        </span>
                      </Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
```

```css
.ValueText,
.ItemStack {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.125rem;
}

.ValueSecondary,
.ItemDescription {
  font-size: 0.75rem;
  line-height: 1rem;
  color: oklch(43.9% 0 0deg);
}

.Item[data-highlighted] .ItemDescription {
  color: oklch(70.8% 0 0deg);
}
```

When object values have no stable identity (for example they are recreated on every fetch), pass `isItemEqualToValue` to compare them by a key.

### Grouped

Organize options with `<Select.Group>` and `<Select.GroupLabel>`. When grouped data is passed as `items`, it is an array of objects with an `items` array each. Extra properties, such as `value` here, can hold the heading text.

```tsx
import { For, Show } from "solid-js";
import { Select } from "@werkright/solid-base-ui/select";
import "./select.css";

const groupedProduce = [
  {
    value: "Fruits",
    items: [
      { value: "apple", label: "Apple" },
      { value: "banana", label: "Banana" },
      { value: "mango", label: "Mango" },
      { value: "orange", label: "Orange" },
    ],
  },
  {
    value: "Vegetables",
    items: [
      { value: "broccoli", label: "Broccoli" },
      { value: "carrot", label: "Carrot" },
      { value: "kale", label: "Kale" },
      { value: "spinach", label: "Spinach" },
    ],
  },
];

export default function ExampleSelectGrouped() {
  return (
    <div class="Field">
      <Select.Root items={groupedProduce}>
        <Select.Label class="Label">Produce</Select.Label>
        <Select.Trigger class="Select">
          <Select.Value class="Value" placeholder="Select produce" />
          <Select.Icon>
            <CaretUpDownIcon />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner class="Positioner" sideOffset={4}>
            <Select.Popup class="Popup">
              <Select.List class="List">
                <For each={groupedProduce}>
                  {(group, index) => (
                    <>
                      <Select.Group class="Group">
                        <Select.GroupLabel class="GroupLabel">
                          {group.value}
                        </Select.GroupLabel>
                        <For each={group.items}>
                          {(item) => (
                            <Select.Item value={item.value} class="Item">
                              <Select.ItemIndicator class="ItemIndicator">
                                <CheckIcon />
                              </Select.ItemIndicator>
                              <Select.ItemText class="ItemText">
                                {item.label}
                              </Select.ItemText>
                            </Select.Item>
                          )}
                        </For>
                      </Select.Group>
                      <Show when={index() < groupedProduce.length - 1}>
                        <Select.Separator class="Separator" />
                      </Show>
                    </>
                  )}
                </For>
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
```

```css
.Group {
  display: block;
  padding-bottom: 0.125rem;

  &:last-child {
    padding-bottom: 0;
  }
}

.GroupLabel {
  box-sizing: border-box;
  padding: 0.375rem 1rem 0.375rem calc(0.625rem + 1rem + 0.5rem);
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: oklch(55.6% 0 0deg);
  user-select: none;
}

.Separator {
  height: 1px;
  margin: 0.25rem 1rem;
  background-color: oklch(14.5% 0 0deg);
}
```

## API reference

Every part except Root accepts `class`, `style` and `render`. `class` and `style` take a value or a function of the part's state. `render` takes `(props, state) => JSX.Element`, a tag name or a JSX element. They are left out of the tables below.

### Root

Groups all parts of the select. Renders no element of its own, only a visually hidden `<input>` that carries the value for forms and autofill. With `multiple` and a `name`, one hidden input per selected value is added.

| Prop                 | Type                                                                                                | Default | Description                                                                                                      |
| :------------------- | :-------------------------------------------------------------------------------------------------- | :------ | :--------------------------------------------------------------------------------------------------------------- |
| name                 | `string`                                                                                            | -       | Identifies the field when a form is submitted.                                                                   |
| defaultValue         | `Value[] \| Value \| null`                                                                          | -       | The initial value when uncontrolled.                                                                             |
| value                | `Value[] \| Value \| null`                                                                          | -       | The value. Use when controlled.                                                                                  |
| onValueChange        | `(value: Value[] \| Value \| null, details: Select.Root.ChangeEventDetails) => void`                | -       | Called when the value changes.                                                                                   |
| defaultOpen          | `boolean`                                                                                           | `false` | Whether the popup is initially open when uncontrolled.                                                           |
| open                 | `boolean`                                                                                           | -       | Whether the popup is open. Use when controlled.                                                                  |
| onOpenChange         | `(open: boolean, details: Select.Root.OpenChangeEventDetails) => void`                              | -       | Called when the popup opens or closes.                                                                           |
| onOpenChangeComplete | `(open: boolean) => void`                                                                           | -       | Called after the open or close animations finish.                                                                |
| highlightItemOnHover | `boolean`                                                                                           | `true`  | Whether moving the pointer over items highlights them. Turn off to style `:hover` apart from `data-highlighted`. |
| actionsRef           | `{ current: Select.Root.Actions \| null }`                                                          | -       | Receives imperative `close()` and `unmount()` actions.                                                           |
| autoComplete         | `string`                                                                                            | -       | Hint for browser autofill, set on the hidden input.                                                              |
| form                 | `string`                                                                                            | -       | Identifies the form that owns the hidden input.                                                                  |
| isItemEqualToValue   | `(itemValue: Value, value: Value) => boolean`                                                       | -       | Custom comparison of an item value with the selected value. Defaults to `Object.is`.                             |
| itemToStringLabel    | `(itemValue: Value) => string`                                                                      | -       | Converts an object value to its display text.                                                                    |
| itemToStringValue    | `(itemValue: Value) => string`                                                                      | -       | Converts an object value to the string submitted with a form.                                                    |
| items                | `Record<string, JSX.Element> \| { label: JSX.Element; value: unknown }[] \| { items: unknown[] }[]` | -       | Data used by `Select.Value` to look up labels. Flat, record or grouped.                                          |
| modal                | `boolean`                                                                                           | `true`  | While open, page scroll is locked and pointer interaction outside the popup is blocked.                          |
| multiple             | `boolean`                                                                                           | `false` | Whether multiple items can be selected.                                                                          |
| disabled             | `boolean`                                                                                           | `false` | Whether the component ignores user interaction.                                                                  |
| readOnly             | `boolean`                                                                                           | `false` | Whether the user is unable to choose a different option.                                                         |
| required             | `boolean`                                                                                           | `false` | Whether a value must be chosen before the form is submitted.                                                     |
| inputRef             | `(element: HTMLInputElement) => void`                                                               | -       | Ref callback for the hidden input.                                                                               |
| id                   | `string`                                                                                            | -       | The id of the select, used by the trigger.                                                                       |
| children             | `JSX.Element`                                                                                       | -       | The parts of the select.                                                                                         |

```ts
type SelectRootActions = { unmount: () => void; close: () => void };

type SelectRootChangeEventReason =
  | "trigger-press"
  | "outside-press"
  | "escape-key"
  | "window-resize"
  | "item-press"
  | "focus-out"
  | "list-navigation"
  | "cancel-open"
  | "imperative-action"
  | "none";

type SelectRootChangeEventDetails = {
  reason: SelectRootChangeEventReason;
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  readonly isCanceled: boolean;
  readonly isPropagationAllowed: boolean;
};

// Open change details add one method.
type SelectRootOpenChangeEventDetails = SelectRootChangeEventDetails & {
  preventUnmountOnClose: () => void;
};
```

`preventUnmountOnClose()` keeps the popup mounted after closing until `actionsRef.current.unmount()` is called, for example while a JavaScript animation runs.

### Label

An accessible label that is automatically associated with the trigger. Renders a `<div>` element. Clicking it focuses the trigger. Its state is the field state, and inside `Field.Root` it renders the field data attributes.

### Trigger

A button that opens the popup. Renders a `<button>` element with `role="combobox"`. Arrow keys open the popup, and typing while closed selects the next matching item like a native select.

| Prop         | Type      | Default | Description                                                                       |
| :----------- | :-------- | :------ | :-------------------------------------------------------------------------------- |
| nativeButton | `boolean` | `true`  | Whether `render` produces a native `<button>`. Set to `false` for other elements. |
| disabled     | `boolean` | -       | Whether the trigger ignores user interaction.                                     |

| Data attribute   | Type                                                                                 | Description                                                |
| :--------------- | :----------------------------------------------------------------------------------- | :--------------------------------------------------------- |
| data-popup-open  | -                                                                                    | Present when the select is open.                           |
| data-pressed     | -                                                                                    | Present when the select is open.                           |
| data-popup-side  | `"none" \| "top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"` | The side of the open popup.                                |
| data-placeholder | -                                                                                    | Present when the select has no value.                      |
| data-disabled    | -                                                                                    | Present when the select is disabled.                       |
| data-readonly    | -                                                                                    | Present when the select is read only.                      |
| data-required    | -                                                                                    | Present when the select is required.                       |
| data-valid       | -                                                                                    | Present when valid (inside `Field.Root`).                  |
| data-invalid     | -                                                                                    | Present when invalid (inside `Field.Root`).                |
| data-dirty       | -                                                                                    | Present when the value changed (inside `Field.Root`).      |
| data-touched     | -                                                                                    | Present when touched (inside `Field.Root`).                |
| data-filled      | -                                                                                    | Present when a value is set (inside `Field.Root`).         |
| data-focused     | -                                                                                    | Present when the trigger is focused (inside `Field.Root`). |

```ts
type SelectTriggerState = FieldState & {
  open: boolean;
  disabled: boolean;
  readOnly: boolean;
  value: unknown;
  popupSide: "none" | Side | null;
  placeholder: boolean;
};
```

### Value

A text label of the current value. Renders a `<span>` element.

| Prop        | Type                                           | Default | Description                                                                                             |
| :---------- | :--------------------------------------------- | :------ | :------------------------------------------------------------------------------------------------------ |
| placeholder | `JSX.Element`                                  | -       | Shown while nothing is selected. Overridden by `children`, or by the label of a `null` item in `items`. |
| children    | `JSX.Element \| ((value: any) => JSX.Element)` | -       | Static content, or a function that renders the value.                                                   |

| Data attribute   | Type | Description                           |
| :--------------- | :--- | :------------------------------------ |
| data-placeholder | -    | Present when the select has no value. |

Without children or a placeholder, the label is looked up in `items`, then `itemToStringLabel`, then an object's `label` or `value` property. Arrays from `multiple` are joined with a comma.

### Icon

An icon that shows the popup can be opened. Renders a `<span>` element with `aria-hidden="true"` and a default caret character as content.

| Data attribute  | Type | Description                     |
| :-------------- | :--- | :------------------------------ |
| data-popup-open | -    | Present when the popup is open. |

### Portal

A portal element that moves the popup to a different part of the DOM. Renders a `<div>` element with `data-base-ui-portal`, mounted into `document.body` or into `container`. It renders nothing on the server. It is mounted while the popup is open or animating, and after the trigger was first focused so closed typeahead can find the items. It accepts `class`, `style` and `render` like the other parts. Its state is empty.

| Prop      | Type                                                     | Default | Description                                   |
| :-------- | :------------------------------------------------------- | :------ | :-------------------------------------------- |
| container | `Element \| ShadowRoot \| (() => Element \| ShadowRoot)` | -       | Where to mount the popup instead of the body. |

### Backdrop

An overlay displayed beneath the popup. Renders a `<div>` element with `role="presentation"` and `position: fixed; inset: 0`.

| Data attribute      | Type | Description                                  |
| :------------------ | :--- | :------------------------------------------- |
| data-open           | -    | Present when the select is open.             |
| data-closed         | -    | Present when the select is closed.           |
| data-starting-style | -    | Present when the select begins animating in. |
| data-ending-style   | -    | Present when the select is animating out.    |

### Positioner

Positions the popup against the trigger. Renders a `<div>` element with `popover="manual"`, so it sits in the top layer. Placement uses CSS anchor positioning (`position-area` and `position-try-fallbacks`), or the aligned mode described in [Positioning](#positioning). While `modal` is on, an inert full screen layer with a cutout for the trigger is rendered after it to block outside interaction.

| Prop                  | Type                                                                                                      | Default                | Description                                                                                                                                                                                        |
| :-------------------- | :-------------------------------------------------------------------------------------------------------- | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| alignItemWithTrigger  | `boolean`                                                                                                 | `true`                 | Overlap the trigger so the selected item's text aligns with the value text. Mouse and pen only.                                                                                                    |
| side                  | `"top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"`                                | `"bottom"`             | Which side of the trigger to place the popup on. May flip to avoid collisions.                                                                                                                     |
| sideOffset            | `number`                                                                                                  | `0`                    | Distance between the trigger and the popup in pixels.                                                                                                                                              |
| align                 | `"start" \| "center" \| "end"`                                                                            | `"center"`             | How to align the popup relative to the side.                                                                                                                                                       |
| alignOffset           | `number`                                                                                                  | `0`                    | Additional offset along the alignment axis in pixels.                                                                                                                                              |
| collisionAvoidance    | `{ side?: "flip" \| "shift" \| "none"; align?: "shift" \| "flip" \| "none" } \| "none"`                   |                        | `side` flips to the opposite side (default), shifts along the side axis or does neither. `align` other than `"none"` shifts the popup along the anchor into the boundary. `"none"` turns off both. |
| positionMethod        | `"absolute" \| "fixed"`                                                                                   | `"fixed"`              | The CSS position of the positioner.                                                                                                                                                                |
| arrowPadding          | `number`                                                                                                  | `5`                    | Minimum distance between the arrow and the popup's edges in pixels.                                                                                                                                |
| collisionBoundary     | `Element \| Element[] \| { x: number; y: number; width: number; height: number } \| "clipping-ancestors"` | `"clipping-ancestors"` | The area the popup is shifted into, cut to the viewport.                                                                                                                                           |
| collisionPadding      | `number \| { top?: number; right?: number; bottom?: number; left?: number }`                              | `5`                    | Space kept between the popup and the boundary edges, when shifting and before flipping.                                                                                                            |
| sticky                | `boolean`                                                                                                 | `false`                | Keeps the popup in view after its anchor scrolls out of view. Otherwise it leaves with the anchor.                                                                                                 |
| disableAnchorTracking | `boolean`                                                                                                 | `false`                | Stops measuring again on scroll and element resize. The browser still moves the popup with its anchor, only the shift and the CSS variables keep their last values.                                |

| Data attribute     | Type                                                                                 | Description                                                                 |
| :----------------- | :----------------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| data-open          | -                                                                                    | Present when the popup is open.                                             |
| data-closed        | -                                                                                    | Present when the popup is closed.                                           |
| data-side          | `"none" \| "top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"` | The measured side, `"none"` in aligned mode.                                |
| data-align         | `"start" \| "center" \| "end"`                                                       | The measured alignment.                                                     |
| data-anchor-hidden | -                                                                                    | Present when the trigger is scrolled out of view or clipped by an ancestor. |

| CSS variable          | Type     | Description                                                                                                                 |
| :-------------------- | :------- | :-------------------------------------------------------------------------------------------------------------------------- |
| `--anchor-width`      | `number` | The trigger's width.                                                                                                        |
| `--anchor-height`     | `number` | The trigger's height.                                                                                                       |
| `--available-width`   | `number` | Available width between the trigger and the viewport edge.                                                                  |
| `--available-height`  | `number` | Available height between the trigger and the viewport edge.                                                                 |
| `--positioner-width`  | `number` | The positioner's width.                                                                                                     |
| `--positioner-height` | `number` | The positioner's height.                                                                                                    |
| `--transform-origin`  | `string` | The point the popup grows from, for animations. In aligned mode it is also set on the popup, centered on the selected item. |

### Popup

A container for the select list. Renders a `<div>` element. Without a `<Select.List>` inside, the popup itself is the `listbox`.

| Prop       | Type                                                                                                                                     | Default | Description                                                                                            |
| :--------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :------ | :----------------------------------------------------------------------------------------------------- |
| finalFocus | `boolean \| HTMLElement \| { current: HTMLElement \| null } \| ((closeType: InteractionType) => boolean \| HTMLElement \| null \| void)` | -       | Element to focus when the popup closes. `false` moves no focus, `true` uses the default (the trigger). |

`InteractionType` is `"mouse" | "touch" | "pen" | "keyboard"`.

| Data attribute      | Type                                                                                 | Description                                  |
| :------------------ | :----------------------------------------------------------------------------------- | :------------------------------------------- |
| data-open           | -                                                                                    | Present when the select is open.             |
| data-closed         | -                                                                                    | Present when the select is closed.           |
| data-side           | `"none" \| "top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"` | The side, `"none"` in aligned mode.          |
| data-align          | `"start" \| "center" \| "end"`                                                       | The alignment.                               |
| data-starting-style | -                                                                                    | Present when the select begins animating in. |
| data-ending-style   | -                                                                                    | Present when the select is animating out.    |

### List

A container for the items. Renders a `<div>` element with `role="listbox"`. Use it when the popup also holds scroll arrows or other content, so only the list scrolls. While scroll arrows are mounted it hides the native scrollbar (except for touch).

### Arrow

Displays an element positioned against the trigger. Renders a `<div>` element with `aria-hidden="true"`. It is not rendered in aligned mode.

| Data attribute  | Type                                                                                 | Description                                                                             |
| :-------------- | :----------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------- |
| data-open       | -                                                                                    | Present when the popup is open.                                                         |
| data-closed     | -                                                                                    | Present when the popup is closed.                                                       |
| data-side       | `"none" \| "top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"` | The side of the popup.                                                                  |
| data-align      | `"start" \| "center" \| "end"`                                                       | The alignment of the popup.                                                             |
| data-uncentered | -                                                                                    | Present when `arrowPadding` keeps the arrow from pointing at the center of the trigger. |

### Item

An individual option. Renders a `<div>` element with `role="option"`.

| Prop         | Type      | Default | Description                                                                   |
| :----------- | :-------- | :------ | :---------------------------------------------------------------------------- |
| value        | `any`     | `null`  | A unique value that identifies the item.                                      |
| label        | `string`  | -       | Text used for keyboard typeahead. Defaults to the text content of `ItemText`. |
| disabled     | `boolean` | `false` | Whether the item ignores user interaction.                                    |
| nativeButton | `boolean` | `false` | Accepted for parity with Base UI. It has no effect.                           |

| Data attribute   | Type     | Description                           |
| :--------------- | :------- | :------------------------------------ |
| data-selected    | -        | Present when the item is selected.    |
| data-highlighted | -        | Present when the item is highlighted. |
| data-disabled    | -        | Present when the item is disabled.    |
| data-label       | `string` | The `label` prop, when given.         |

```ts
type SelectItemState = {
  disabled: boolean;
  selected: boolean;
  highlighted: boolean;
};
```

### ItemText

The text of an item. Renders a `<div>` element. The aligned mode lines this element up with `<Select.Value>`, and typeahead reads its text.

### ItemIndicator

Shows whether the item is selected. Renders a `<span>` element with `aria-hidden="true"` and a default check mark as content. It is mounted only while the item is selected, unless `keepMounted` is set.

| Prop        | Type      | Default | Description                                                |
| :---------- | :-------- | :------ | :--------------------------------------------------------- |
| keepMounted | `boolean` | `false` | Keep the element in the DOM when the item is not selected. |

| Data attribute      | Type | Description                                     |
| :------------------ | :--- | :---------------------------------------------- |
| data-selected       | -    | Present when the item is selected.              |
| data-starting-style | -    | Present when the indicator begins animating in. |
| data-ending-style   | -    | Present when the indicator is animating out.    |

### Group

Groups related items with a label. Renders a `<div>` element with `role="group"`, labelled by its `GroupLabel`.

### GroupLabel

The label of a group. Renders a `<div>` element. Its `id` (given or generated) becomes the group's `aria-labelledby`.

### Separator

A visual divider between items. Renders a `<div>` element with `role="presentation"`.

| Prop        | Type                         | Default        | Description                       |
| :---------- | :--------------------------- | :------------- | :-------------------------------- |
| orientation | `"horizontal" \| "vertical"` | `"horizontal"` | The orientation of the separator. |

| Data attribute   | Type                         | Description                                 |
| :--------------- | :--------------------------- | :------------------------------------------ |
| data-orientation | `"horizontal" \| "vertical"` | Indicates the orientation of the separator. |

### ScrollUpArrow and ScrollDownArrow

Scroll the list while the pointer rests on them. Each renders an absolutely positioned `<div>` element with `aria-hidden="true"` and a default triangle character as content. They are mounted only while the list can scroll in their direction, and never for touch.

| Prop        | Type      | Default | Description                                               |
| :---------- | :-------- | :------ | :-------------------------------------------------------- |
| keepMounted | `boolean` | `false` | Keep the element in the DOM while the list cannot scroll. |

| Data attribute      | Type                                                                                 | Description                                 |
| :------------------ | :----------------------------------------------------------------------------------- | :------------------------------------------ |
| data-direction      | `"up" \| "down"`                                                                     | The direction of the arrow.                 |
| data-visible        | -                                                                                    | Present when the arrow is visible.          |
| data-side           | `"none" \| "top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"` | The side of the popup.                      |
| data-starting-style | -                                                                                    | Present when the arrow begins animating in. |
| data-ending-style   | -                                                                                    | Present when the arrow is animating out.    |

## Differences from Base UI

- Anchored placement uses native CSS anchor positioning instead of Floating UI. The browser flips sides through `position-try-fallbacks`, then a measure pass shifts the popup into `collisionBoundary` less `collisionPadding` like Floating UI's `shift` and `limitShift`, and moves the arrow and `--transform-origin` with it. `collisionAvoidance.align` set to `"flip"` shifts like `"shift"` and only swaps start and end when the browser's inline flip fits, `fallbackAxisSide` is not supported, and `disableAnchorTracking` only pauses the measure pass because the browser always tracks the anchor. The collision props only apply outside the aligned mode. The Positioner accepts `anchor` for type compatibility, but the popup always anchors to the trigger.
- `sideOffset` and `alignOffset` take numbers only, not functions. `collisionAvoidance.align` has no effect, only flipping the side is supported.
- `positionMethod` defaults to `"fixed"` instead of `"absolute"`, and the positioner is a `popover="manual"` element in the top layer.
- The Positioner also sets `--positioner-width` and `--positioner-height`.
- `Item` renders a `data-label` attribute when `label` is set, and `ItemIndicator` renders `data-selected`. `Item.nativeButton` is accepted but ignored.
- `ScrollUpArrow` and `ScrollDownArrow` state also carries `direction`, `visible`, `side` and `transitionStatus`, which Base UI does not expose.
- `inputRef` is a ref callback, `actionsRef` is a plain `{ current }` object, and `Portal.container` takes an element or a function returning one instead of a React ref.
- `render` also accepts a tag name. The JSX element form spreads props onto an already created node, so it only works in the browser. Use the function form when rendering on the server.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
