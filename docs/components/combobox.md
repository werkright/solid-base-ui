# Combobox

An input combined with a list of predefined items to select.

## Example

```tsx
import { Combobox } from "@werkright/solid-base-ui/combobox";

type Fruit = { label: string; value: string };

const fruits: Fruit[] = [
  { label: "Apple", value: "apple" },
  { label: "Banana", value: "banana" },
  { label: "Orange", value: "orange" },
  { label: "Pineapple", value: "pineapple" },
  { label: "Grape", value: "grape" },
  { label: "Mango", value: "mango" },
  { label: "Strawberry", value: "strawberry" },
  { label: "Blueberry", value: "blueberry" },
];

export default function ExampleCombobox() {
  return (
    <Combobox.Root items={fruits}>
      <div class="field">
        <label for="fruit-input">Choose a fruit</label>
        <Combobox.InputGroup class="input-group">
          <Combobox.Input
            id="fruit-input"
            placeholder="e.g. Apple"
            class="input"
          />
          <div class="action-buttons">
            <Combobox.Clear class="icon-button" aria-label="Clear selection">
              <XIcon />
            </Combobox.Clear>
            <Combobox.Trigger class="icon-button" aria-label="Open popup">
              <CaretDownIcon />
            </Combobox.Trigger>
          </div>
        </Combobox.InputGroup>
      </div>

      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4}>
          <Combobox.Popup class="popup">
            <Combobox.Empty>
              <div class="empty">No fruits found.</div>
            </Combobox.Empty>
            <Combobox.List class="list">
              {(item: Fruit) => (
                <Combobox.Item value={item} class="item">
                  <Combobox.ItemIndicator class="item-indicator">
                    <CheckIcon />
                  </Combobox.ItemIndicator>
                  <span class="item-text">{item.label}</span>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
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

function XIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-linecap="square"
      style={{ display: "block" }}
    >
      <path d="m4.5 4.5 7 7m-7 0 7-7" />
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
.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
  color: light-dark(oklch(14.5% 0 0deg), white);
}

.input-group {
  box-sizing: border-box;
  position: relative;
  width: 14rem;
  height: 2rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
}

.input-group:focus-within {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}

.input {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0 calc(0.5rem + 2rem * 2) 0 0.5rem;
  border: none;
  font: inherit;
  font-weight: 400;
  background-color: transparent;
  color: inherit;
}

.input:focus {
  outline: none;
}

.input::placeholder {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.action-buttons {
  position: absolute;
  inset-block: 0;
  right: 0;
  display: flex;
  align-items: center;
}

.icon-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 100%;
  padding: 0;
  border: none;
  background: none;
  color: inherit;
}

.popup {
  box-sizing: border-box;
  width: var(--anchor-width);
  max-width: var(--available-width);
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
  transform-origin: var(--transform-origin);
  transition:
    opacity 0.1s,
    transform 0.1s;
}

.popup[data-starting-style],
.popup[data-ending-style] {
  opacity: 0;
  transform: scale(0.95);
}

.list {
  box-sizing: border-box;
  max-height: min(22.5rem, var(--available-height));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-block: 0.25rem;
  scroll-padding-block: 0.25rem;
  outline: 0;
}

.list[data-empty] {
  padding: 0;
}

.item {
  display: grid;
  grid-template-columns: 1rem 1fr;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  font-size: 0.875rem;
  line-height: 1rem;
  cursor: default;
  user-select: none;
  outline: 0;
}

.item[data-highlighted] {
  background-color: light-dark(oklch(14.5% 0 0deg), white);
  color: light-dark(white, oklch(14.5% 0 0deg));
}

.item-indicator {
  grid-column-start: 1;
}

.item-text {
  grid-column-start: 2;
}

.empty {
  padding: 1rem 1rem 1rem 0.5rem;
  font-size: 0.875rem;
  line-height: 1rem;
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}
```

## Usage guidelines

- Combobox is a filterable Select. Use it when the input is restricted to a set of predefined items and the list is long enough to warrant filtering.
- Combobox does not accept free form text. For search widgets use [Autocomplete](./autocomplete.md) instead.
- Use [Select](./select.md) instead when no input is rendered.
- Form controls need an accessible name. When `Combobox.Input` is the form control, label it with a native `<label>`, `Field.Label` or `aria-label`. `Combobox.Label` labels `Combobox.Trigger` and is meant for the input inside popup pattern, where the trigger is the form control.
- The popup stays rendered until its closing animation finishes.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Combobox } from "@werkright/solid-base-ui/combobox";

<Combobox.Root>
  <Combobox.Label />

  <Combobox.InputGroup>
    <Combobox.Input />
    <Combobox.Trigger />
    <Combobox.Icon />
    <Combobox.Clear />
    <Combobox.Value />

    <Combobox.Chips>
      <Combobox.Chip>
        <Combobox.ChipRemove />
      </Combobox.Chip>
    </Combobox.Chips>
  </Combobox.InputGroup>

  <Combobox.Portal>
    <Combobox.Backdrop />
    <Combobox.Positioner>
      <Combobox.Popup>
        <Combobox.Arrow />

        <Combobox.Status />
        <Combobox.Empty />

        <Combobox.List>
          <Combobox.Row>
            <Combobox.Item>
              <Combobox.ItemIndicator />
            </Combobox.Item>
          </Combobox.Row>

          <Combobox.Separator />

          <Combobox.Group>
            <Combobox.GroupLabel />
          </Combobox.Group>

          <Combobox.Collection />
        </Combobox.List>
      </Combobox.Popup>
    </Combobox.Positioner>
  </Combobox.Portal>
</Combobox.Root>;
```

## Item values

Each `Combobox.Item` takes a `value` prop that identifies it. Pass the item being rendered.

```tsx
<Combobox.List>
  {(item: User) => <Combobox.Item value={item}>{item.label}</Combobox.Item>}
</Combobox.List>
```

That item is what `value`, `defaultValue` and `onValueChange` receive. Objects shaped like `{ value, label }` need no extra props. The `label` is shown in the input and the `value` is submitted with the form. For other shapes pass `itemToStringLabel` and `itemToStringValue`.

The function child of `Combobox.List` must declare at least one parameter. A function without parameters is treated as plain JSX content.

## Examples

### Value selection with IDs

When the app stores IDs rather than item objects, build the items with `Combobox.createItems()`. `getValue` derives each item's selection value and `getLabel` its display label. Pass the derived ID to `Combobox.Item`, not the item.

```tsx
import { createSignal } from "solid-js";
import { Combobox } from "@werkright/solid-base-ui/combobox";

const users = [
  { id: "u1", name: "Ada Lovelace" },
  { id: "u2", name: "Grace Hopper" },
  { id: "u3", name: "Alan Turing" },
];

const items = Combobox.createItems(users, {
  getValue: (user) => user.id,
  getLabel: (user) => user.name,
});

export default function ExampleUserIds() {
  const [userId, setUserId] = createSignal<string | null>("u2");
  return (
    <Combobox.Root items={items} value={userId()} onValueChange={setUserId}>
      <Combobox.Input aria-label="User" />
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4}>
          <Combobox.Popup class="popup">
            <Combobox.List class="list">
              {(user: (typeof users)[number]) => (
                <Combobox.Item value={user.id} class="item">
                  {user.name}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
```

Selection props and events use the derived IDs, while the list still renders the source items. The derived label is also used for filtering and typeahead, and the selected label stays available while its item is not rendered. With static data create the collection at module scope. With data that changes, derive it with `createMemo(() => Combobox.createItems(users(), options))`.

When results are filtered externally, for example by a server side search, `items` holds the records the app knows and `filteredItems` holds the current result window. Pass source items to `filteredItems` and keep the flat or grouped structure of `items`.

### Multiple select

Add `multiple` to `Combobox.Root` to allow several selections. Render the selected values as chips inside `Combobox.Chips`.

```tsx
import { For, createSignal } from "solid-js";
import { Combobox } from "@werkright/solid-base-ui/combobox";

type Language = { id: string; value: string };

const languages: Language[] = [
  { id: "js", value: "JavaScript" },
  { id: "ts", value: "TypeScript" },
  { id: "py", value: "Python" },
  { id: "rs", value: "Rust" },
  { id: "go", value: "Go" },
];

export default function ExampleMultipleCombobox() {
  const [selected, setSelected] = createSignal<readonly Language[]>([]);
  return (
    <Combobox.Root
      items={languages}
      multiple
      value={selected()}
      onValueChange={(next) => setSelected(next)}
      itemToStringLabel={(language) => language.value}
    >
      <div class="field">
        <label for="languages-input">Programming languages</label>
        <Combobox.InputGroup class="chips-group">
          <Combobox.Chips
            class="chips"
            aria-label={
              selected().length > 0 ? "Selected languages" : undefined
            }
          >
            <For each={selected()}>
              {(language) => (
                <Combobox.Chip
                  class="chip"
                  aria-label={language.value}
                  aria-description="Press Backspace or Delete to remove"
                >
                  {language.value}
                  <Combobox.ChipRemove
                    class="chip-remove"
                    aria-label={`Remove ${language.value}`}
                  >
                    <XIcon />
                  </Combobox.ChipRemove>
                </Combobox.Chip>
              )}
            </For>
            <Combobox.Input
              id="languages-input"
              class="chips-input"
              placeholder={selected().length > 0 ? "" : "e.g. TypeScript"}
              aria-description={
                selected().length > 0
                  ? `${selected().length} selected. From the start of the input, press Left Arrow to focus the selected items`
                  : undefined
              }
            />
          </Combobox.Chips>
        </Combobox.InputGroup>
      </div>

      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4}>
          <Combobox.Popup class="popup">
            <Combobox.Empty>
              <div class="empty">No languages found.</div>
            </Combobox.Empty>
            <Combobox.List class="list">
              {(language: Language) => (
                <Combobox.Item value={language} class="item">
                  <Combobox.ItemIndicator class="item-indicator">
                    <CheckIcon />
                  </Combobox.ItemIndicator>
                  <span class="item-text">{language.value}</span>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
```

```css
.chips-group {
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  width: 22rem;
  max-width: 100%;
  min-height: 2rem;
  padding: 0.25rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  cursor: text;
}

.chips-group:focus-within {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  width: 100%;
}

.chip {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  min-height: calc(1.5rem - 2px);
  padding: 0 0.2rem 0 0.4rem;
  background-color: light-dark(oklch(97% 0 0deg), oklch(26.9% 0 0deg));
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1;
  cursor: default;
  outline: 0;
}

.chip:focus-within {
  background-color: light-dark(oklch(14.5% 0 0deg), white);
  color: light-dark(white, oklch(14.5% 0 0deg));
}

.chip-remove {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  padding: 0;
  border: none;
  background: none;
  color: inherit;
}

.chips-input {
  flex: 1;
  min-width: 4rem;
  height: 1.5rem;
  padding-inline: 0.25rem;
  border: none;
  background: transparent;
  font: inherit;
  font-weight: 400;
  color: inherit;
  outline: none;
}
```

Screen readers need to know how to reach and remove chips. Add `aria-description` to `Combobox.Chip` and `Combobox.Input`, and `aria-label` to `Combobox.Chips` and `Combobox.ChipRemove`. The package does not ship these strings, translate them with the rest of your interface.

Chips respond to the keyboard. Left and Right Arrow move between chips and back to the input, Backspace and Delete remove the focused chip, and Up and Down Arrow open the list.

In `multiple` mode, picking an item clears the typed filter and closes the popup when the input is outside the popup. To pick several results from one query, cancel the request. With the input outside the popup, cancel the `item-press` close in `onOpenChange`. With the input inside the popup, cancel the clear in `onInputValueChange`, marked with `details.isItemPress`.

```tsx
<Combobox.Root
  multiple
  onOpenChange={(open, details) => {
    if (!open && details.reason === "item-press") details.cancel();
  }}
>
  {/* parts */}
</Combobox.Root>
```

### Input inside popup

Render `Combobox.Input` inside `Combobox.Popup` to build a searchable select. The trigger is the form control here, so label it with `Combobox.Label`. The label renders a `<div>`, and clicking it focuses the trigger without opening the popup.

```tsx
type Country = { code: string; value: string; label: string };

const countries: Country[] = [
  { code: "at", value: "austria", label: "Austria" },
  { code: "be", value: "belgium", label: "Belgium" },
  { code: "ch", value: "switzerland", label: "Switzerland" },
  { code: "de", value: "germany", label: "Germany" },
  { code: "fr", value: "france", label: "France" },
  { code: "it", value: "italy", label: "Italy" },
];

export default function ExamplePopoverCombobox() {
  return (
    <Combobox.Root items={countries}>
      <Combobox.Label class="label">Country</Combobox.Label>
      <Combobox.Trigger class="trigger">
        <Combobox.Value placeholder="Select country" />
        <Combobox.Icon class="trigger-icon">
          <CaretUpDownIcon />
        </Combobox.Icon>
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner align="start" sideOffset={4}>
          <Combobox.Popup class="popup" aria-label="Select country">
            <Combobox.Input placeholder="e.g. Germany" class="popup-input" />
            <Combobox.Empty>
              <div class="empty">No countries found.</div>
            </Combobox.Empty>
            <Combobox.List class="list">
              {(country: Country) => (
                <Combobox.Item value={country} class="item">
                  <Combobox.ItemIndicator class="item-indicator">
                    <CheckIcon />
                  </Combobox.ItemIndicator>
                  <span class="item-text">{country.label}</span>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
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
```

```css
.trigger {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-width: 12rem;
  height: 2rem;
  padding: 0 0.5rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
}

.trigger[data-placeholder] {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.popup-input {
  box-sizing: border-box;
  width: 100%;
  height: 2rem;
  padding: 0 0.5rem;
  border: none;
  border-bottom: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background: transparent;
  color: inherit;
  font: inherit;
  outline: none;
}
```

### Grouped

Group related items with `Combobox.Group` and `Combobox.GroupLabel`. Grouped items are an array of objects with an `items` array. Any extra property, such as `value`, can hold the heading. Pass each group's `items` to `Combobox.Group` and render them with `Combobox.Collection`.

```tsx
type Produce = { id: string; label: string };
type ProduceGroup = { value: string; items: Produce[] };

const groups: ProduceGroup[] = [
  {
    value: "Fruits",
    items: [
      { id: "apple", label: "Apple" },
      { id: "banana", label: "Banana" },
      { id: "orange", label: "Orange" },
    ],
  },
  {
    value: "Vegetables",
    items: [
      { id: "carrot", label: "Carrot" },
      { id: "lettuce", label: "Lettuce" },
      { id: "spinach", label: "Spinach" },
    ],
  },
];

export default function ExampleGroupedCombobox() {
  return (
    <Combobox.Root items={groups}>
      <Combobox.Input
        placeholder="e.g. Carrot"
        aria-label="Select produce"
        class="input"
      />
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4}>
          <Combobox.Popup class="popup">
            <Combobox.Empty>
              <div class="empty">No produce found.</div>
            </Combobox.Empty>
            <Combobox.List class="list">
              {(group: ProduceGroup) => (
                <Combobox.Group items={group.items} class="group">
                  <Combobox.GroupLabel class="group-label">
                    {group.value}
                  </Combobox.GroupLabel>
                  <Combobox.Collection>
                    {(item: Produce) => (
                      <Combobox.Item value={item} class="item">
                        <Combobox.ItemIndicator class="item-indicator">
                          <CheckIcon />
                        </Combobox.ItemIndicator>
                        <span class="item-text">{item.label}</span>
                      </Combobox.Item>
                    )}
                  </Combobox.Collection>
                </Combobox.Group>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
```

```css
.group-label {
  padding: 0.5rem 0.5rem 0.25rem;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}
```

### Virtualized

For very large lists, set `virtualized` on the root, render only a window of the filtered items and give each item its `index` among them. `Combobox.useFilteredItems()` returns an accessor of the filtered items. Move the window in `onItemHighlighted` so the highlighted item stays rendered.

```tsx
import { For, createSignal } from "solid-js";
import { Combobox } from "@werkright/solid-base-ui/combobox";

const items = Array.from({ length: 10000 }, (_, i) => `Item ${i + 1}`);
const WINDOW = 8;

export default function ExampleVirtualized() {
  const [start, setStart] = createSignal(0);
  return (
    <Combobox.Root
      items={items}
      virtualized
      onItemHighlighted={(item, details) => {
        if (details.index < 0) return;
        if (details.index < start()) setStart(details.index);
        else if (details.index >= start() + WINDOW)
          setStart(details.index - WINDOW + 1);
      }}
    >
      <Combobox.Input aria-label="Search items" class="input" />
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4}>
          <Combobox.Popup class="popup">
            <Combobox.List class="list">
              <VirtualWindow start={start()} />
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}

function VirtualWindow(props: { start: number }) {
  const filtered = Combobox.useFilteredItems();
  return (
    <For each={filtered().slice(props.start, props.start + WINDOW)}>
      {(item, i) => (
        <Combobox.Item value={item} index={props.start + i()} class="item">
          {String(item)}
        </Combobox.Item>
      )}
    </For>
  );
}
```

A real implementation also maps the list's scroll position to `start` and pads the list to the full height. Any Solid virtualizer works the same way.

## API reference

Every part that renders an element also accepts the attributes of that element. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element. The tables below list only props beyond these.

### Root

Groups all parts of the combobox. Renders no element of its own, apart from a visually hidden input that carries the form value.

| Prop                 | Type                                                                                        | Default        | Description                                                                                                                                                       |
| :------------------- | :------------------------------------------------------------------------------------------ | :------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| name                 | `string`                                                                                    |                | Identifies the field when a form is submitted. In `multiple` mode one hidden input is rendered per selected value.                                                |
| defaultValue         | `Value[] \| Value \| null`                                                                  |                | The uncontrolled selected value on first render.                                                                                                                  |
| value                | `Value[] \| Value \| null`                                                                  |                | The selected value. Use when controlled.                                                                                                                          |
| onValueChange        | `(value: Value[] \| Value \| null, details: Combobox.Root.ChangeEventDetails) => void`      |                | Called when the selected value changes.                                                                                                                           |
| defaultInputValue    | `string \| number`                                                                          |                | The uncontrolled input value on first render.                                                                                                                     |
| inputValue           | `string \| number`                                                                          |                | The input value. Use when controlled.                                                                                                                             |
| onInputValueChange   | `(inputValue: string, details: Combobox.Root.ChangeEventDetails) => void`                   |                | Called when the input value changes.                                                                                                                              |
| defaultOpen          | `boolean`                                                                                   | `false`        | Whether the popup is initially open.                                                                                                                              |
| open                 | `boolean`                                                                                   |                | Whether the popup is open. Use when controlled.                                                                                                                   |
| onOpenChange         | `(open: boolean, details: Combobox.Root.OpenChangeEventDetails) => void`                    |                | Called when the popup opens or closes.                                                                                                                            |
| onOpenChangeComplete | `(open: boolean) => void`                                                                   |                | Called after the open or close animation finished.                                                                                                                |
| actionsRef           | `{ current: Combobox.Root.Actions \| null }`                                                |                | Receives imperative actions. `unmount()` ends the closing phase after `details.preventUnmountOnClose()` was called in `onOpenChange`. `close()` closes the popup. |
| items                | `Item[] \| Group[] \| ItemCollection`                                                       |                | The items of the list. A flat array, an array of groups with `items`, or a collection from `createItems()`. Nullish entries are not supported.                    |
| filteredItems        | `Item[] \| Group[]`                                                                         |                | Items to show instead of filtering `items` internally. Must keep the structure of `items`.                                                                        |
| filter               | `((item: Value, query: string, itemToString?: (item: Value) => string) => boolean) \| null` |                | Matches an item against the query. `null` disables filtering.                                                                                                     |
| itemToStringLabel    | `(itemValue: Value) => string`                                                              |                | Converts an object value to the text shown in the input. `{ value, label }` objects use `label` without it.                                                       |
| itemToStringValue    | `(itemValue: Value) => string`                                                              |                | Converts an object value to the string submitted with the form. `{ value, label }` objects use `value` without it.                                                |
| isItemEqualToValue   | `(itemValue: Value, value: Value) => boolean`                                               | `Object.is`    | Compares an item value with the selected value. Useful for objects that are not the same reference.                                                               |
| multiple             | `boolean`                                                                                   | `false`        | Whether several items can be selected.                                                                                                                            |
| autoHighlight        | `boolean \| "always"`                                                                       | `false`        | Whether the first matching item is highlighted while filtering. `"always"` keeps the first item highlighted.                                                      |
| highlightItemOnHover | `boolean`                                                                                   | `true`         | Whether moving the pointer over items highlights them. Disable it to tell `:hover` apart from `data-highlighted`.                                                 |
| onItemHighlighted    | `(value: Value \| undefined, details: Combobox.Root.HighlightEventDetails) => void`         |                | Called when an item is highlighted or unhighlighted. `details.reason` is `"keyboard"`, `"pointer"` or `"none"`, `details.index` is the item's index.              |
| openOnInputClick     | `boolean`                                                                                   | `true`         | Whether clicking the input opens the popup.                                                                                                                       |
| loopFocus            | `boolean`                                                                                   | `true`         | Whether arrow keys wrap from the last item back to the input and on to the first item.                                                                            |
| grid                 | `boolean`                                                                                   | `false`        | Whether items are laid out in rows of a grid. Arrow keys then move across rows and columns.                                                                       |
| inline               | `boolean`                                                                                   | `false`        | Whether the list is rendered inline without a popup. Combine with `open`.                                                                                         |
| modal                | `boolean`                                                                                   | `false`        | Whether page scroll is locked while the popup is open.                                                                                                            |
| virtualized          | `boolean`                                                                                   | `false`        | Whether the items are virtualized externally.                                                                                                                     |
| limit                | `number`                                                                                    | `-1`           | The maximum number of items shown. `-1` shows all.                                                                                                                |
| locale               | `Intl.LocalesArgument`                                                                      | runtime locale | The locale for string comparison.                                                                                                                                 |
| autoComplete         | `string`                                                                                    |                | Autofill hint for the hidden input.                                                                                                                               |
| form                 | `string`                                                                                    |                | The id of the form that owns the hidden input.                                                                                                                    |
| disabled             | `boolean`                                                                                   | `false`        | Whether the component ignores user interaction.                                                                                                                   |
| readOnly             | `boolean`                                                                                   | `false`        | Whether the user cannot change the selection.                                                                                                                     |
| required             | `boolean`                                                                                   | `false`        | Whether a value is required before submitting a form.                                                                                                             |
| inputRef             | `(element: HTMLInputElement) => void`                                                       |                | Receives the hidden input element.                                                                                                                                |
| id                   | `string`                                                                                    |                | The id of the component.                                                                                                                                          |
| children             | `JSX.Element`                                                                               |                |                                                                                                                                                                   |

`Combobox.Root.ChangeEventDetails` has `reason`, `event`, `trigger`, `cancel()`, `allowPropagation()`, `isCanceled`, `isPropagationAllowed` and, for an `input-clear` in multiple mode, `isItemPress`. `Combobox.Root.OpenChangeEventDetails` adds `preventUnmountOnClose()`. The reasons are `trigger-press`, `input-press`, `outside-press`, `item-press`, `close-press`, `escape-key`, `list-navigation`, `focus-out`, `input-change`, `input-clear`, `clear-press`, `chip-remove-press`, `cancel-open`, `imperative-action` and `none`.

### Label

A label for the trigger, for the input inside popup pattern. Renders a `<div>`. Clicking it focuses the trigger, or the input when there is no trigger.

| Attribute                                                                     | Description                            |
| :---------------------------------------------------------------------------- | :------------------------------------- |
| data-disabled                                                                 | Present when the combobox is disabled. |
| data-valid, data-invalid, data-touched, data-dirty, data-filled, data-focused | Field state, when inside `Field.Root`. |

### Value

Renders the selected value as text. Renders no element.

| Prop        | Type                                                     | Default | Description                                                                                                                                      |
| :---------- | :------------------------------------------------------- | :------ | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| children    | `JSX.Element \| ((selectedValue: Value) => JSX.Element)` |         | Custom content, or a function of the selected value. Without it the label of the selected value is shown, joined with commas in `multiple` mode. |
| placeholder | `JSX.Element`                                            |         | Shown while nothing is selected.                                                                                                                 |

### Input

A text input to search for items in the list. Renders an `<input>` with `role="combobox"`.

| Prop     | Type      | Default | Description                                 |
| :------- | :-------- | :------ | :------------------------------------------ |
| disabled | `boolean` | `false` | Whether the input ignores user interaction. |

| Attribute                                                                     | Description                                                                              |
| :---------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| data-popup-open                                                               | Present when the popup is open.                                                          |
| data-pressed                                                                  | Present while the popup is open.                                                         |
| data-popup-side                                                               | The side of the popup, `top`, `bottom`, `left`, `right`, `inline-start` or `inline-end`. |
| data-list-empty                                                               | Present when the list has no items.                                                      |
| data-disabled                                                                 | Present when disabled.                                                                   |
| data-readonly                                                                 | Present when read only.                                                                  |
| data-required                                                                 | Present when a value is required.                                                        |
| data-valid, data-invalid, data-touched, data-dirty, data-filled, data-focused | Field state, when inside `Field.Root`.                                                   |

### InputGroup

Groups the input with its buttons and anchors the popup. Renders a `<div>` with `role="group"`. Pressing on empty space in the group focuses the input and opens the popup. It has the same data attributes as Input except `data-required`, plus `data-placeholder` when nothing is selected.

### Trigger

A button that opens the popup. Renders a `<button>`. When the input sits outside the popup the trigger is taken out of the tab order.

| Prop         | Type      | Default | Description                                                                                                |
| :----------- | :-------- | :------ | :--------------------------------------------------------------------------------------------------------- |
| disabled     | `boolean` | `false` | Whether the trigger ignores user interaction.                                                              |
| nativeButton | `boolean` | `true`  | Whether the rendered element is a native `<button>`. Set to `false` when `render` returns another element. |

It has the same data attributes as Input, plus `data-placeholder` when nothing is selected.

### Icon

An icon that marks the trigger. Renders a `<span>` hidden from screen readers. Shows `▼` when no children are given.

### Clear

Clears the input and the selection. Renders a `<button>` outside the tab order. Shows `x` when no children are given. Mounted only while there is something to clear, unless `keepMounted` is set.

| Prop         | Type      | Default | Description                                                          |
| :----------- | :-------- | :------ | :------------------------------------------------------------------- |
| disabled     | `boolean` | `false` | Whether the button ignores user interaction.                         |
| nativeButton | `boolean` | `true`  | Whether the rendered element is a native `<button>`.                 |
| keepMounted  | `boolean` | `false` | Whether the button stays in the DOM while there is nothing to clear. |

| Attribute           | Description                               |
| :------------------ | :---------------------------------------- |
| data-visible        | Present when there is something to clear. |
| data-popup-open     | Present when the popup is open.           |
| data-disabled       | Present when disabled.                    |
| data-starting-style | Present while the button animates in.     |
| data-ending-style   | Present while the button animates out.    |

### Chips

A container for the chips in `multiple` mode. Renders a `<div>`, with `role="toolbar"` while values are selected.

### Chip

One selected value. Renders a `<div>` that is focusable by the arrow keys. Has `data-disabled` when the combobox is disabled.

### ChipRemove

Removes its chip's value. Renders a `<button>` outside the tab order. Has `data-disabled` when disabled.

| Prop         | Type      | Default | Description                                          |
| :----------- | :-------- | :------ | :--------------------------------------------------- |
| disabled     | `boolean` | `false` | Whether the button ignores user interaction.         |
| nativeButton | `boolean` | `true`  | Whether the rendered element is a native `<button>`. |

### Portal

A portal element that moves the popup to a different part of the DOM. By default it is appended to `<body>`. Renders a `<div>` with `data-base-ui-portal`, and nothing on the server. The popup mounts only while open, unless `keepMounted` is set.

| Prop        | Type                                                                                                   | Default         | Description                                                   |
| :---------- | :----------------------------------------------------------------------------------------------------- | :-------------- | :------------------------------------------------------------ |
| container   | `Element \| ShadowRoot \| (() => Element \| ShadowRoot \| null)`                                       | `document.body` | The element to mount into.                                    |
| keepMounted | `boolean`                                                                                              | `false`         | Whether the popup stays mounted while closed.                 |
| class       | `string \| ((state: Combobox.Portal.State) => string \| undefined)`                                    |                 | CSS class applied to the element, or a function of the state. |
| style       | `JSX.CSSProperties \| ((state: Combobox.Portal.State) => JSX.CSSProperties \| undefined)`              |                 | Style applied to the element, or a function of the state.     |
| render      | `((props, state: Combobox.Portal.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` |                 | Replaces the element.                                         |

`Combobox.Portal.State` is an empty object.

### Backdrop

An overlay below the popup. Renders a `<div>`. Has `data-open`, `data-closed`, `data-starting-style` and `data-ending-style`.

### Positioner

Positions the popup against the input group, the input, or the trigger when the input is inside the popup. Renders a `<div>` with `popover="manual"`, placed in the top layer with CSS anchor positioning.

| Prop                  | Type                                                                                                      | Default                | Description                                                                                                                                                                                        |
| :-------------------- | :-------------------------------------------------------------------------------------------------------- | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| side                  | `"top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"`                                | `"bottom"`             | The side of the anchor to place the popup on.                                                                                                                                                      |
| sideOffset            | `number`                                                                                                  | `0`                    | Distance from the anchor in pixels.                                                                                                                                                                |
| align                 | `"start" \| "center" \| "end"`                                                                            | `"center"`             | Alignment against the anchor.                                                                                                                                                                      |
| alignOffset           | `number`                                                                                                  | `0`                    | Offset along the alignment axis in pixels.                                                                                                                                                         |
| collisionAvoidance    | `{ side?: "flip" \| "shift" \| "none"; align?: "shift" \| "flip" \| "none" } \| "none"`                   |                        | `side` flips to the opposite side (default), shifts along the side axis or does neither. `align` other than `"none"` shifts the popup along the anchor into the boundary. `"none"` turns off both. |
| positionMethod        | `"absolute" \| "fixed"`                                                                                   | `"fixed"`              | The CSS `position` of the positioner.                                                                                                                                                              |
| anchor                | `Element \| { current: Element \| null } \| (() => Element \| null \| undefined)`                         |                        | A custom anchor element.                                                                                                                                                                           |
| arrowPadding          | `number`                                                                                                  | `5`                    | Minimum distance between the arrow and the popup's edges in pixels.                                                                                                                                |
| collisionBoundary     | `Element \| Element[] \| { x: number; y: number; width: number; height: number } \| "clipping-ancestors"` | `"clipping-ancestors"` | The area the popup is shifted into, cut to the viewport.                                                                                                                                           |
| collisionPadding      | `number \| { top?: number; right?: number; bottom?: number; left?: number }`                              | `5`                    | Space kept between the popup and the boundary edges, when shifting and before flipping.                                                                                                            |
| sticky                | `boolean`                                                                                                 | `false`                | Keeps the popup in view after its anchor scrolls out of view. Otherwise it leaves with the anchor.                                                                                                 |
| disableAnchorTracking | `boolean`                                                                                                 | `false`                | Stops measuring again on scroll and element resize. The browser still moves the popup with its anchor, only the shift and the CSS variables keep their last values.                                |

| Attribute          | Description                                                                |
| :----------------- | :------------------------------------------------------------------------- |
| data-open          | Present when the popup is open.                                            |
| data-closed        | Present when the popup is closed.                                          |
| data-side          | The side the popup is placed on.                                           |
| data-align         | The alignment of the popup.                                                |
| data-anchor-hidden | Present when the anchor is scrolled out of view or clipped by an ancestor. |
| data-empty         | Present when the list has no items.                                        |

| Variable              | Description                                                 |
| :-------------------- | :---------------------------------------------------------- |
| `--anchor-width`      | The anchor's width.                                         |
| `--anchor-height`     | The anchor's height.                                        |
| `--available-width`   | The width between the anchor and the edge of the viewport.  |
| `--available-height`  | The height between the anchor and the edge of the viewport. |
| `--positioner-width`  | The positioner's width.                                     |
| `--positioner-height` | The positioner's height.                                    |
| `--transform-origin`  | The point the popup grows from, for animations.             |

### Popup

The container for the list. Renders a `<div>`. It has `role="dialog"` when the input is inside it.

| Prop         | Type                                                                                                                                | Default | Description                                                                 |
| :----------- | :---------------------------------------------------------------------------------------------------------------------------------- | :------ | :-------------------------------------------------------------------------- |
| initialFocus | `boolean \| HTMLElement \| { current: HTMLElement \| null } \| ((type: InteractionType) => boolean \| HTMLElement \| null \| void)` |         | The element to focus when the popup opens. `false` keeps focus where it is. |
| finalFocus   | same as `initialFocus`                                                                                                              |         | The element to focus when the popup closes.                                 |

| Attribute           | Description                                                                |
| :------------------ | :------------------------------------------------------------------------- |
| data-open           | Present when the popup is open.                                            |
| data-closed         | Present when the popup is closed.                                          |
| data-side           | The side the popup is placed on.                                           |
| data-align          | The alignment of the popup.                                                |
| data-anchor-hidden  | Present when the anchor is scrolled out of view or clipped by an ancestor. |
| data-empty          | Present when the list has no items.                                        |
| data-starting-style | Present while the popup animates in.                                       |
| data-ending-style   | Present while the popup animates out.                                      |

### Arrow

An arrow pointing at the anchor. Renders a `<div>` hidden from screen readers. Has `data-open`, `data-closed`, `data-side`, `data-align`, and `data-uncentered` when `arrowPadding` keeps it from pointing at the center of the anchor.

### Status

A polite live region for status messages, for example the number of results. Renders a `<div>` with `role="status"`.

### Empty

A polite live region whose children are shown only while the list is empty. Renders a `<div>` with `role="status"`.

### List

The list of items. Renders a `<div>` with `role="listbox"`, or `role="grid"` with `grid`.

| Prop     | Type                                                          | Default | Description                                           |
| :------- | :------------------------------------------------------------ | :------ | :---------------------------------------------------- |
| children | `JSX.Element \| ((item: Item, index: number) => JSX.Element)` |         | Items, or a function rendered once per filtered item. |

Has `data-empty` when the list has no items.

### Collection

Renders the filtered items, or the items of the enclosing Group, with a function child. Renders no element.

| Prop     | Type                                         | Default | Description           |
| :------- | :------------------------------------------- | :------ | :-------------------- |
| children | `(item: Item, index: number) => JSX.Element` |         | Called for each item. |

### Row

A row of items in a grid list. Renders a `<div>` with `role="row"`. Items inside get `role="gridcell"`.

### Item

An item in the list. Renders a `<div>` with `role="option"`.

| Prop     | Type                          | Default | Description                                                                      |
| :------- | :---------------------------- | :------ | :------------------------------------------------------------------------------- |
| value    | `unknown`                     | `null`  | The value that identifies the item.                                              |
| index    | `number`                      |         | The item's index among the filtered items. Required when `virtualized`.          |
| disabled | `boolean`                     | `false` | Whether the item ignores user interaction.                                       |
| onClick  | `(event: MouseEvent) => void` |         | Called when the item is chosen with the pointer or with Enter while highlighted. |

| Attribute        | Description                           |
| :--------------- | :------------------------------------ |
| data-selected    | Present when the item is selected.    |
| data-highlighted | Present when the item is highlighted. |
| data-disabled    | Present when the item is disabled.    |

### ItemIndicator

Marks the selected item. Renders a `<span>` hidden from screen readers. Shows a check mark (U+2714) when no children are given. Mounted only while its item is selected, unless `keepMounted` is set.

| Prop        | Type      | Default | Description                                                            |
| :---------- | :-------- | :------ | :--------------------------------------------------------------------- |
| keepMounted | `boolean` | `false` | Whether the indicator stays in the DOM while its item is not selected. |

| Attribute           | Description                               |
| :------------------ | :---------------------------------------- |
| data-selected       | Present when the item is selected.        |
| data-starting-style | Present while the indicator animates in.  |
| data-ending-style   | Present while the indicator animates out. |

### Group

Groups related items. Renders a `<div>` with `role="group"`, or `role="rowgroup"` with `grid`, labelled by its GroupLabel.

| Prop  | Type     | Default | Description                                                          |
| :---- | :------- | :------ | :------------------------------------------------------------------- |
| items | `Item[]` |         | The items of this group, rendered by a nested `Combobox.Collection`. |

### GroupLabel

The heading of a group. Renders a `<div>`.

### Separator

A visual separator between items or groups. Renders a `<div>` with `role="presentation"`.

| Prop        | Type                         | Default        | Description                                     |
| :---------- | :--------------------------- | :------------- | :---------------------------------------------- |
| orientation | `"horizontal" \| "vertical"` | `"horizontal"` | The orientation, exposed as `data-orientation`. |

## Utilities

### useFilter

Returns `{ contains, startsWith, endsWith }`, filters based on `Intl.Collator` for use with the root's `filter` prop or for filtering outside the component.

```tsx
const filter = Combobox.useFilter({ sensitivity: "base" });

<Combobox.Root items={fruits} filter={filter.startsWith}>
  {/* parts */}
</Combobox.Root>;
```

| Option                  | Type                   | Default                                          | Description                                                                                                                  |
| :---------------------- | :--------------------- | :----------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| locale                  | `Intl.LocalesArgument` | runtime locale                                   | The locale for string comparison.                                                                                            |
| multiple                | `boolean`              | `false`                                          | Whether the combobox selects several items.                                                                                  |
| value                   | `unknown`              |                                                  | The selected value. While the query equals its label, `contains` keeps every item visible. Pass a getter to keep it current. |
| ...Intl.CollatorOptions |                        | `sensitivity: "base"`, `ignorePunctuation: true` | Passed to `Intl.Collator`.                                                                                                   |

### useFilteredItems

Returns an accessor of the internally filtered items. Call it inside `Combobox.Root`. Treat the result as read only.

```tsx
const filtered = Combobox.useFilteredItems();
filtered().length;
```

### createItems

Builds a collection for the root's `items` prop from flat or grouped source items. `getValue` returns each item's primitive selection value (`string`, `number`, `bigint` or `boolean`) and `getLabel` its label. Items cannot have their own `items` array, since that marks a group.

```tsx
const items = Combobox.createItems(data, {
  getValue: (item) => item.id,
  getLabel: (item) => item.name,
});
```

## Differences from Base UI

- `class` replaces `className`. `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- Positioning uses CSS anchor positioning in the top layer instead of Floating UI. `sideOffset` and `alignOffset` take numbers only, not functions. The browser flips sides through `position-try-fallbacks`, then a measure pass shifts the popup into `collisionBoundary` less `collisionPadding` like Floating UI's `shift` and `limitShift`, and moves the arrow and `--transform-origin` with it. `collisionAvoidance.align` set to `"flip"` shifts like `"shift"` and only swaps start and end when the browser's inline flip fits, `fallbackAxisSide` is not supported, and `disableAnchorTracking` only pauses the measure pass because the browser always tracks the anchor.
- The Positioner also exposes `--positioner-width` and `--positioner-height`.
- `modal` locks page scroll. Blocking pointer interaction outside the popup is not documented for this package.
- `actionsRef` is a plain `{ current }` object and `inputRef` is a ref callback.
- `inputValue` and `defaultInputValue` accept `string` or `number`, not `string[]`.
- `Portal` takes an element, a shadow root or a function returning one as `container`, not a ref object.
- `Combobox.useFilteredItems()` returns an accessor instead of an array.
- `Item` accepts `nativeButton` for compatibility, but always renders its own element and ignores it.
- `autoHighlight="always"` is accepted on `Combobox.Root` as well. Base UI documents it for Autocomplete only.
- The function child of `Combobox.Value` runs again whenever the selection changes and its result replaces the previous nodes. Do not place `Combobox.Input` inside it, render chips with a controlled `value` and `<For>` as in the multiple example.
- Solid has no `React.memo`. Item renderers in `<For>` and `Combobox.Collection` are already created once per item, so the memoizing advice from Base UI does not apply.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
