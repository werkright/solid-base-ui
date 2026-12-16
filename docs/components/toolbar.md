# Toolbar

A container for grouping a set of buttons and controls.

## Usage guidelines

- **Use inputs sparingly.** Left and Right arrow keys both move the text cursor in an input and move focus between controls in a horizontal toolbar. When you put an input in a horizontal toolbar, use only one and place it last.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Toolbar } from "@werkright/solid-base-ui/toolbar";

<Toolbar.Root>
  <Toolbar.Button />
  <Toolbar.Link />
  <Toolbar.Separator />
  <Toolbar.Group>
    <Toolbar.Button />
    <Toolbar.Button />
  </Toolbar.Group>
  <Toolbar.Input />
</Toolbar.Root>;
```

## Examples

### Hero

A toggle group, a button group, a select and a link in one toolbar. Toggles inside a `ToggleGroup` join the toolbar's focus group on their own.

```tsx
import { Select } from "@werkright/solid-base-ui/select";
import { Toggle } from "@werkright/solid-base-ui/toggle";
import { ToggleGroup } from "@werkright/solid-base-ui/toggle-group";
import { Toolbar } from "@werkright/solid-base-ui/toolbar";

export default function ExampleToolbar() {
  return (
    <Toolbar.Root class="Toolbar">
      <ToggleGroup class="Group" aria-label="Alignment">
        <Toggle aria-label="Align left" value="align-left" class="Button">
          Align Left
        </Toggle>
        <Toggle aria-label="Align right" value="align-right" class="Button">
          Align Right
        </Toggle>
      </ToggleGroup>
      <Toolbar.Separator class="Separator" />
      <Toolbar.Group class="Group" aria-label="Numerical format">
        <Toolbar.Button class="Button" aria-label="Format as currency">
          $
        </Toolbar.Button>
        <Toolbar.Button class="Button" aria-label="Format as percent">
          %
        </Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator class="Separator" />
      <Select.Root defaultValue="Helvetica">
        <Toolbar.Button
          render={(props) => <Select.Trigger {...props} />}
          class="Button"
        >
          <Select.Value />
          <Select.Icon>
            <CaretUpDownIcon />
          </Select.Icon>
        </Toolbar.Button>
        <Select.Portal>
          <Select.Positioner
            class="Positioner"
            sideOffset={4}
            alignItemWithTrigger={false}
          >
            <Select.Popup class="Popup">
              <Select.Item class="Item" value="Helvetica">
                <Select.ItemIndicator class="ItemIndicator">
                  <CheckIcon />
                </Select.ItemIndicator>
                <Select.ItemText class="ItemText">Helvetica</Select.ItemText>
              </Select.Item>
              <Select.Item class="Item" value="Arial">
                <Select.ItemIndicator class="ItemIndicator">
                  <CheckIcon />
                </Select.ItemIndicator>
                <Select.ItemText class="ItemText">Arial</Select.ItemText>
              </Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Toolbar.Separator class="Separator" />
      <Toolbar.Link class="Link" href="#">
        Edited 51m ago
      </Toolbar.Link>
    </Toolbar.Root>
  );
}

function CaretUpDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M11 10H5l3 3.5zm0-4H5l3-3.5z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="m2.5 8.5 4 4 7-9" />
    </svg>
  );
}
```

```css
.Toolbar {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 1px;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  padding: 1px;
  width: 37.5rem;
}

.Group {
  display: flex;
  gap: 1px;
}

.Button {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-width: 2rem;
  height: 2rem;
  padding: 0;
  margin: 0;
  border: 0;
  background-color: transparent;
  color: oklch(14.5% 0 0deg);
  user-select: none;
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1;
  white-space: nowrap;
}

@media (hover: hover) {
  .Button:hover:not([data-disabled], [data-pressed]) {
    background-color: oklch(97% 0 0deg);
  }
}

.Button:active:not([data-disabled], [data-pressed]) {
  background-color: oklch(92.2% 0 0deg);
}

.Button[aria-pressed] {
  padding: 0 0.75rem;
}

.Button[data-pressed] {
  background-color: oklch(14.5% 0 0deg);
  color: white;
}

.Button[role="combobox"] {
  min-width: 8rem;
  justify-content: space-between;
  padding: 0 0.5rem;
}

.Button[role="combobox"][data-pressed] {
  background-color: oklch(97% 0 0deg);
  color: oklch(14.5% 0 0deg);
}

.Button:focus-visible {
  outline: 2px solid oklch(14.5% 0 0deg);
  outline-offset: 1px;
}

.Separator {
  width: 1px;
  height: 16px;
  margin: 0.25rem;
  background-color: oklch(14.5% 0 0deg);
}

.Link {
  color: oklch(55.6% 0 0deg);
  font-size: 0.875rem;
  line-height: 1.25rem;
  text-decoration: none;
  margin-inline: auto 0.875rem;
}

.Link:focus-visible {
  outline: 2px solid oklch(14.5% 0 0deg);
}

.Positioner {
  outline: none;
  user-select: none;
  z-index: 10;
}

.Popup {
  box-sizing: border-box;
  outline: 0;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  color: oklch(14.5% 0 0deg);
  min-width: var(--anchor-width);
  transform-origin: var(--transform-origin);
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
  transition:
    transform 100ms ease-out,
    opacity 100ms ease-out;
  overflow-y: auto;
  max-height: var(--available-height);
}

.Popup[data-starting-style],
.Popup[data-ending-style] {
  opacity: 0;
  transform: scale(0.98);
}

.Item {
  box-sizing: border-box;
  outline: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  padding-block: 0.375rem;
  padding-left: 0.625rem;
  padding-right: 1rem;
  display: grid;
  gap: 0.5rem;
  align-items: center;
  grid-template-columns: 1rem 1fr;
  cursor: default;
  user-select: none;
}

.Item[data-highlighted] {
  background-color: oklch(14.5% 0 0deg);
  color: white;
}

.ItemIndicator {
  grid-column-start: 1;
}

.ItemText {
  grid-column-start: 2;
}
```

### Using with Menu

Popup components with a `Trigger` part join a toolbar when you pass the trigger to `<Toolbar.Button>` through `render`.

```tsx
<Toolbar.Root>
  <Menu.Root>
    <Toolbar.Button render={(props) => <Menu.Trigger {...props} />} />
    <Menu.Portal>{/* compose the rest of the menu */}</Menu.Portal>
  </Menu.Root>
</Toolbar.Root>
```

This applies to `AlertDialog`, `Dialog`, `Menu`, `Popover` and `Select`.

### Using with Tooltip

Unlike other popups, the toolbar item goes into the `render` prop of `<Tooltip.Trigger>`.

```tsx
<Toolbar.Root>
  <Tooltip.Root>
    <Tooltip.Trigger render={(props) => <Toolbar.Button {...props} />} />
    <Tooltip.Portal>{/* compose the rest of the tooltip */}</Tooltip.Portal>
  </Tooltip.Root>
</Toolbar.Root>
```

### Using with NumberField

Pass `<NumberField.Input>` to `<Toolbar.Input>` through `render`.

```tsx
<Toolbar.Root>
  <NumberField.Root>
    <NumberField.Group>
      <NumberField.Decrement />
      <Toolbar.Input render={(props) => <NumberField.Input {...props} />} />
      <NumberField.Increment />
    </NumberField.Group>
  </NumberField.Root>
</Toolbar.Root>
```

## Keyboard

The toolbar is one tab stop. Arrow keys along the orientation move focus between items (mirrored in a right to left context). Disabled buttons and inputs stay focusable unless `focusableWhenDisabled` is `false`. Home and End are not handled.

## API reference

### Root

A container for grouping a set of controls, such as buttons, toggle groups or menus. Renders a `<div>` element with `role="toolbar"`.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| loopFocus | `boolean` | `true` | Whether arrow key focus wraps around at the ends. |
| disabled | `boolean` | `false` | Whether every item in the toolbar is disabled. |
| orientation | `"horizontal" \| "vertical"` | `"horizontal"` | The orientation of the toolbar. |
| class | `string \| ((state: Toolbar.Root.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Toolbar.Root.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Toolbar.Root.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. Prefer the function form, it works with SSR. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | `"horizontal"` or `"vertical"`. |
| data-disabled | Present when the toolbar is disabled. |

```ts
type ToolbarRootState = {
  disabled: boolean;
  orientation: "horizontal" | "vertical";
};
```

### Button

A button that can be used as is or as a trigger for other components. Renders a `<button>` element.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| focusableWhenDisabled | `boolean` | `true` | Whether the button stays focusable when disabled. |
| nativeButton | `boolean` | `true` | Set to `false` when `render` produces an element that is not a `<button>`. |
| disabled | `boolean` | `false` | Whether the button is disabled. |
| class | `string \| ((state: Toolbar.Button.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Toolbar.Button.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Toolbar.Button.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | The orientation of the toolbar. |
| data-disabled | Present when the button is disabled. |
| data-focusable | Present when the button stays focusable when disabled. |

```ts
type ToolbarItemState = {
  disabled: boolean;
  orientation: "horizontal" | "vertical";
  focusable: boolean;
};
```

### Link

A link that takes part in the toolbar's keyboard navigation. Renders an `<a>` element.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| class | `string \| ((state: Toolbar.Link.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Toolbar.Link.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Toolbar.Link.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | The orientation of the toolbar. |

```ts
type ToolbarLinkState = { orientation: "horizontal" | "vertical" };
```

### Input

A native input that takes part in the toolbar's keyboard navigation. Renders an `<input>` element.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| focusableWhenDisabled | `boolean` | `true` | Whether the input stays focusable when disabled. |
| disabled | `boolean` | `false` | Whether the input is disabled. It gets `aria-disabled` and ignores edits. |
| class | `string \| ((state: Toolbar.Input.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Toolbar.Input.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Toolbar.Input.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | The orientation of the toolbar. |
| data-disabled | Present when the input is disabled. |
| data-focusable | Present when the input stays focusable when disabled. |

The state is the same as for Button.

### Group

Groups several toolbar items or toggles. Renders a `<div>` element with `role="group"`.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| disabled | `boolean` | `false` | Whether every item in the group is disabled. |
| class | `string \| ((state: Toolbar.Group.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Toolbar.Group.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Toolbar.Group.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | The orientation of the toolbar. |
| data-disabled | Present when the group is disabled. |

The state is the same as for Root.

### Separator

A separator element accessible to screen readers. Renders a `<div>` element with `role="separator"`. It takes the props of [Separator](./separator.md).

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| orientation | `"horizontal" \| "vertical"` | | The orientation of the separator. Defaults to the opposite of the toolbar's orientation. |
| class | `string \| ((state: Separator.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Separator.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Separator.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | The orientation of the separator, perpendicular to the toolbar. |

## Differences from Base UI

- The hero example places `Toggle` directly inside the `ToggleGroup` instead of `<Toolbar.Button render={<Toggle />}>`. A `ToggleGroup` inside a toolbar hands its toggles to the toolbar's focus group, so no wrapper is needed.
- `render` also accepts a JSX element, but that form only works in the browser. The examples use the function form, which works with SSR.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
