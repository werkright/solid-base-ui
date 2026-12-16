# Menu

A list of actions in a dropdown, enhanced with keyboard navigation.

## Example

```tsx
import { Menu } from "@werkright/solid-base-ui/menu";

export default function ExampleMenu() {
  return (
    <Menu.Root>
      <Menu.Trigger class="menu-button">
        Song <CaretDownIcon />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner class="menu-positioner" sideOffset={8} align="start">
          <Menu.Popup class="menu-popup">
            <Menu.Item class="menu-item">Add to Library</Menu.Item>
            <Menu.Item class="menu-item">Add to Playlist</Menu.Item>
            <Menu.Separator class="menu-separator" />
            <Menu.Item class="menu-item">Play Next</Menu.Item>
            <Menu.Item class="menu-item">Play Last</Menu.Item>
            <Menu.Separator class="menu-separator" />
            <Menu.Item class="menu-item">Favorite</Menu.Item>
            <Menu.Item class="menu-item">Share</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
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
.menu-button {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  height: 2rem;
  padding: 0 0.5rem 0 0.75rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  font: inherit;
  font-size: 0.875rem;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  outline: 0;
}

.menu-button:hover:not([data-disabled]),
.menu-button[data-pressed] {
  background-color: light-dark(oklch(97% 0 0deg), oklch(26.9% 0 0deg));
}

.menu-button:focus-visible {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}

.menu-positioner {
  outline: 0;
}

.menu-popup {
  box-sizing: border-box;
  position: relative;
  padding-block: 0.25rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
  outline: 0;
  transform-origin: var(--transform-origin);
  transition:
    transform 100ms ease-out,
    opacity 100ms ease-out;
}

.menu-popup[data-starting-style],
.menu-popup[data-ending-style] {
  opacity: 0;
  transform: scale(0.98);
}

.menu-popup[data-instant] {
  transition: none;
}

.menu-item {
  display: flex;
  padding-block: 0.5rem;
  padding-inline: 1rem 2rem;
  font-size: 0.875rem;
  line-height: 1rem;
  cursor: default;
  user-select: none;
  outline: 0;
}

.menu-item[data-highlighted] {
  position: relative;
  z-index: 0;
  color: light-dark(white, oklch(14.5% 0 0deg));
}

.menu-item[data-highlighted]::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset-block: 0;
  inset-inline: 0.25rem;
  background-color: light-dark(oklch(14.5% 0 0deg), white);
}

.menu-item[data-disabled] {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.menu-separator {
  margin: 0.25rem;
  height: 1px;
  background-color: light-dark(oklch(14.5% 0 0deg), white);
}
```

The examples below reuse these classes.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Menu } from "@werkright/solid-base-ui/menu";

<Menu.FilterProvider>
  <Menu.Root>
    <Menu.Trigger />
    <Menu.Portal>
      <Menu.Backdrop />
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Arrow />
          <Menu.Input />
          <Menu.Clear />
          <Menu.Empty />

          <Menu.List>
            <Menu.Item />
            <Menu.LinkItem />
            <Menu.Separator />

            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger />
            </Menu.SubmenuRoot>

            <Menu.Group>
              <Menu.GroupLabel />
            </Menu.Group>

            <Menu.RadioGroup>
              <Menu.GroupLabel />
              <Menu.RadioItem>
                <Menu.RadioItemIndicator />
              </Menu.RadioItem>
            </Menu.RadioGroup>

            <Menu.CheckboxItem>
              <Menu.CheckboxItemIndicator />
            </Menu.CheckboxItem>
          </Menu.List>

          <Menu.Viewport />
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</Menu.FilterProvider>;
```

`Menu.FilterProvider`, `Menu.Input`, `Menu.Clear`, `Menu.Empty` and `Menu.List` are only needed for a filterable menu.

## Examples

### Open on hover

Add the `openOnHover` prop to `<Menu.Trigger>` to open the menu on hover. The `delay` prop sets how quickly it opens, and `closeDelay` how long it waits before closing.

```tsx
<Menu.Root>
  <Menu.Trigger openOnHover class="menu-button">
    Add to playlist <CaretDownIcon />
  </Menu.Trigger>
  <Menu.Portal>
    <Menu.Positioner class="menu-positioner" sideOffset={8} align="start">
      <Menu.Popup class="menu-popup">
        <Menu.Item class="menu-item">Get Up!</Menu.Item>
        <Menu.Item class="menu-item">Inside Out</Menu.Item>
        <Menu.Item class="menu-item">Night Beats</Menu.Item>
        <Menu.Separator class="menu-separator" />
        <Menu.Item class="menu-item">New playlist</Menu.Item>
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>
```

### Checkbox and radio items with group labels

`<Menu.CheckboxItem>` toggles a setting on or off. `<Menu.RadioGroup>` with `<Menu.RadioItem>` parts works like a set of radio buttons. `<Menu.GroupLabel>` labels a `<Menu.Group>` or `<Menu.RadioGroup>`.

```tsx
import { createSignal } from "solid-js";
import { Menu } from "@werkright/solid-base-ui/menu";

export default function ViewMenu() {
  const [sort, setSort] = createSignal("date");
  const [showMinimap, setShowMinimap] = createSignal(true);
  const [showSearch, setShowSearch] = createSignal(true);

  return (
    <Menu.Root>
      <Menu.Trigger class="menu-button">
        View <CaretDownIcon />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner class="menu-positioner" sideOffset={8} align="start">
          <Menu.Popup class="menu-popup">
            <Menu.RadioGroup
              value={sort()}
              onValueChange={(value) => setSort(String(value))}
            >
              <Menu.GroupLabel class="menu-group-label">Sort</Menu.GroupLabel>
              <Menu.RadioItem class="menu-check-item" value="date">
                <Menu.RadioItemIndicator class="menu-check-indicator">
                  <CheckIcon />
                </Menu.RadioItemIndicator>
                <span class="menu-check-text">Date</span>
              </Menu.RadioItem>
              <Menu.RadioItem class="menu-check-item" value="name">
                <Menu.RadioItemIndicator class="menu-check-indicator">
                  <CheckIcon />
                </Menu.RadioItemIndicator>
                <span class="menu-check-text">Name</span>
              </Menu.RadioItem>
            </Menu.RadioGroup>

            <Menu.Separator class="menu-separator" />

            <Menu.Group>
              <Menu.GroupLabel class="menu-group-label">
                Workspace
              </Menu.GroupLabel>
              <Menu.CheckboxItem
                class="menu-check-item"
                checked={showMinimap()}
                onCheckedChange={(checked) => setShowMinimap(checked)}
              >
                <Menu.CheckboxItemIndicator class="menu-check-indicator">
                  <CheckIcon />
                </Menu.CheckboxItemIndicator>
                <span class="menu-check-text">Minimap</span>
              </Menu.CheckboxItem>
              <Menu.CheckboxItem
                class="menu-check-item"
                checked={showSearch()}
                onCheckedChange={(checked) => setShowSearch(checked)}
              >
                <Menu.CheckboxItemIndicator class="menu-check-indicator">
                  <CheckIcon />
                </Menu.CheckboxItemIndicator>
                <span class="menu-check-text">Search</span>
              </Menu.CheckboxItem>
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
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
```

```css
.menu-check-item {
  display: grid;
  grid-template-columns: 1rem 1fr;
  gap: 0.5rem;
  align-items: center;
  padding-block: 0.5rem;
  padding-inline: 0.625rem 2rem;
  font-size: 0.875rem;
  line-height: 1rem;
  cursor: default;
  user-select: none;
  outline: 0;
}

.menu-check-item[data-highlighted] {
  position: relative;
  z-index: 0;
  color: light-dark(white, oklch(14.5% 0 0deg));
}

.menu-check-item[data-highlighted]::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset-block: 0;
  inset-inline: 0.25rem;
  background-color: light-dark(oklch(14.5% 0 0deg), white);
}

.menu-check-indicator {
  grid-column-start: 1;
}

.menu-check-text {
  grid-column-start: 2;
}

.menu-group-label {
  padding-block: 0.5rem;
  padding-inline: 2.125rem 2rem;
  font-size: 0.875rem;
  line-height: 1rem;
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
  user-select: none;
}
```

The indicator is only rendered while its item is checked. Pass `keepMounted` to keep it in the DOM and style it with `data-checked` and `data-unchecked` instead.

### Close on click

The `closeOnClick` prop changes whether the menu closes when an item is clicked. `Menu.Item` closes by default, checkbox, radio and link items stay open by default.

```tsx
// Close the menu when a checkbox item is clicked
<Menu.CheckboxItem closeOnClick />

// Keep the menu open when an item is clicked
<Menu.Item closeOnClick={false} />
```

### Nested menu

Nest another menu inside the popup with `<Menu.SubmenuRoot>`. `<Menu.SubmenuTrigger>` is the item that opens it. A submenu opens on hover by default, and with the arrow key that points into it.

```tsx
<Menu.Root>
  <Menu.Trigger class="menu-button">
    Song <CaretDownIcon />
  </Menu.Trigger>
  <Menu.Portal>
    <Menu.Positioner class="menu-positioner" sideOffset={8} align="start">
      <Menu.Popup class="menu-popup">
        <Menu.Item class="menu-item">Add to Library</Menu.Item>
        <Menu.SubmenuRoot>
          <Menu.SubmenuTrigger class="menu-item menu-submenu-trigger">
            Add to Playlist
            <CaretRightIcon />
          </Menu.SubmenuTrigger>
          <Menu.Portal>
            <Menu.Positioner
              class="menu-positioner"
              sideOffset={-4}
              alignOffset={-4}
            >
              <Menu.Popup class="menu-popup">
                <Menu.Item class="menu-item">Get Up!</Menu.Item>
                <Menu.Item class="menu-item">Inside Out</Menu.Item>
                <Menu.Item class="menu-item">Night Beats</Menu.Item>
                <Menu.Separator class="menu-separator" />
                <Menu.Item class="menu-item">New playlist</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.SubmenuRoot>
        <Menu.Separator class="menu-separator" />
        <Menu.Item class="menu-item">Play Next</Menu.Item>
        <Menu.Item class="menu-item">Share</Menu.Item>
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>;

function CaretRightIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
      style={{ display: "block" }}
    >
      <path d="M6 12V4l4.5 4z" />
    </svg>
  );
}
```

```css
.menu-submenu-trigger {
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-right: 0.5rem;
}

.menu-submenu-trigger[data-popup-open]:not([data-highlighted]) {
  position: relative;
  z-index: 0;
}

.menu-submenu-trigger[data-popup-open]:not([data-highlighted])::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset-block: 0;
  inset-inline: 0.25rem;
  background-color: light-dark(oklch(97% 0 0deg), oklch(26.9% 0 0deg));
}
```

### Navigate to another page

`<Menu.LinkItem>` renders an `<a>` element. Use `render` to swap in a router link.

```tsx
import { A } from "@solidjs/router";

<Menu.LinkItem href="/projects">Go to Projects</Menu.LinkItem>
<Menu.LinkItem render={(props) => <A {...props} href="/settings" />}>Settings</Menu.LinkItem>
```

### Open a dialog

Control the dialog's open state and set it from the item's `onClick` handler.

```tsx
import { createSignal } from "solid-js";
import { Dialog } from "@werkright/solid-base-ui/dialog";
import { Menu } from "@werkright/solid-base-ui/menu";

function ExampleMenu() {
  const [dialogOpen, setDialogOpen] = createSignal(false);

  return (
    <>
      <Menu.Root>
        <Menu.Trigger>Open menu</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Item onClick={() => setDialogOpen(true)}>
                Open dialog
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Dialog.Root
        open={dialogOpen()}
        onOpenChange={(open) => setDialogOpen(open)}
      >
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>{/* Rest of the dialog */}</Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
```

### Detached triggers

A trigger can live outside `<Menu.Root>`. Create a handle with `Menu.createHandle()` and pass it to the trigger and to the root. Only top level menus can have detached triggers. A submenu's trigger always sits inside its `SubmenuRoot`.

The handle's `open()` and `close()` methods only act while a `<Menu.Root>` with the same handle is mounted. Calls made while no root is attached are ignored and not replayed.

```tsx
const demoMenu = Menu.createHandle();

<Menu.Trigger handle={demoMenu}>Actions</Menu.Trigger>

<Menu.Root handle={demoMenu}>
  <Menu.Portal>
    <Menu.Positioner>
      <Menu.Popup>
        <Menu.Item>Edit</Menu.Item>
        <Menu.Item>Share</Menu.Item>
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>
```

### Multiple triggers and payloads

One menu can be opened by several triggers, either several `<Menu.Trigger>` parts inside the same root or several detached triggers on one handle. Give each trigger a `payload` and read it through a function child of `<Menu.Root>`. A type argument on `createHandle()` types the payload. Read `arg.payload` inside JSX and do not destructure the argument, since `payload` is a getter that changes with the active trigger.

```tsx
import { For } from "solid-js";

const menus = {
  file: ["New", "Open", "Save"],
  edit: ["Undo", "Redo", "Cut", "Copy", "Paste"],
};

const demoMenu = Menu.createHandle<{ items: string[] }>();

<Menu.Trigger handle={demoMenu} payload={{ items: menus.file }}>File</Menu.Trigger>
<Menu.Trigger handle={demoMenu} payload={{ items: menus.edit }}>Edit</Menu.Trigger>

<Menu.Root handle={demoMenu}>
  {(arg) => (
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Viewport>
            <For each={arg.payload?.items ?? []}>
              {(item) => <Menu.Item>{item}</Menu.Item>}
            </For>
          </Menu.Viewport>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  )}
</Menu.Root>
```

### Controlled mode with multiple triggers

Control the open state with `open` and `onOpenChange`. With more than one trigger, track the active one with `triggerId` on the root and matching `id` props on the triggers. `onOpenChange` receives event details whose `trigger` is the element that started the change.

```tsx
import { createSignal } from "solid-js";
import { Menu } from "@werkright/solid-base-ui/menu";

const demoMenu = Menu.createHandle();

export default function ControlledMenu() {
  const [open, setOpen] = createSignal(false);
  const [activeTrigger, setActiveTrigger] = createSignal<string | null>(null);

  return (
    <>
      <Menu.Trigger handle={demoMenu} id="menu-trigger-1">
        Library
      </Menu.Trigger>
      <Menu.Trigger handle={demoMenu} id="menu-trigger-2">
        Playback
      </Menu.Trigger>
      <button
        type="button"
        onClick={() => {
          setActiveTrigger("menu-trigger-2");
          setOpen(true);
        }}
      >
        Open playback (controlled)
      </button>

      <Menu.Root
        handle={demoMenu}
        open={open()}
        triggerId={activeTrigger()}
        onOpenChange={(next, details) => {
          setOpen(next);
          if (next) setActiveTrigger(details.trigger?.id ?? null);
        }}
      >
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Item>Play</Menu.Item>
              <Menu.Item>Add to queue</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </>
  );
}
```

### Arrow

`<Menu.Arrow>` inside the popup visually connects the menu to its trigger. Its position is set inline, style its size and shape with CSS and `data-side`.

### Animating between triggers

When one menu is opened by several triggers, it can animate as it moves between them. Transition `left`, `right`, `top` and `bottom` on the positioner for the position, and `width` and `height` on the popup for the size.

For content transitions, wrap the content in `<Menu.Viewport>`. It renders a `<div>` with `data-activation-direction`, holding up to two space separated tokens, a horizontal one (`left` or `right`) and a vertical one (`up` or `down`). Inside it, content is wrapped in `<div>` elements with `data-current` (the visible or incoming content) and `data-previous` (the outgoing content during a transition).

Only use `Viewport` when content differs per trigger and the switch is animated. Then set `width: var(--positioner-width)` and `height: var(--positioner-height)` on the positioner so its box stays frozen during the transition.

### Filtering

Wrap `<Menu.Root>` in `<Menu.FilterProvider>`, add `<Menu.Input>` to the popup, and put the items inside `<Menu.List>`. Label the input with `aria-label`, `aria-labelledby` or a visible `<label>`.

```tsx
<Menu.FilterProvider>
  <Menu.Root>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Input aria-label="Filter actions" />
          <Menu.Clear>Clear</Menu.Clear>
          <Menu.Empty>No results.</Menu.Empty>
          <Menu.List>
            <Menu.Item>Rename</Menu.Item>
            <Menu.Item>Delete</Menu.Item>
          </Menu.List>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</Menu.FilterProvider>
```

Items match their text content by default. Use `label` to match against other text.

```tsx
<Menu.Item label="Move to folder">Move</Menu.Item>
```

Groups with no matching items get the `hidden` attribute and stay mounted. If your styles set `display` on a group, add a `[hidden]` rule so it still hides.

```css
.menu-group {
  display: flex;
}

.menu-group[hidden] {
  display: none;
}
```

`<Menu.Empty>` appears when the query matches no item. `<Menu.Clear>` is only rendered while the input has text.

By default an item matches when its text contains the query, ignoring case, accents and punctuation. The `filter` prop replaces the matching. It receives each item's text and the trimmed query, and keeps the item when it returns `true`. `Menu.useFilter` provides the same locale aware comparisons.

```tsx
const filter = Menu.useFilter();

<Menu.FilterProvider filter={filter.startsWith}>
  <Menu.Root>{/* menu parts */}</Menu.Root>
</Menu.FilterProvider>;
```

For external filtering, pass `filter={null}`, control the query, and render the results yourself, leaving out empty groups.

```tsx
const filter = Menu.useFilter();
const [query, setQuery] = createSignal("");
const results = () =>
  actions.filter((action) => filter.contains(action.label, query()));

<Menu.FilterProvider
  filter={null}
  value={query()}
  onValueChange={(value) => setQuery(value)}
>
  <Menu.Root>{/* render results() */}</Menu.Root>
</Menu.FilterProvider>;
```

The query resets to an empty string when the menu closes, reported with the `"popup-close"` reason.

`autoHighlight` highlights the first match while filtering. `autoHighlight="always"` also does so while the query is empty. The highlighted item gets `data-highlighted`, and `onItemHighlighted` on `<Menu.Root>` reports each change.

Opening the menu with a click or the keyboard focuses the input. Opening it on hover does not. The arrow keys move the highlight while the input keeps focus, Enter activates the highlighted item, and Tab closes the menu. The popup holds the `searchbox` input and the `menu` list.

Wrap each searchable `<Menu.SubmenuRoot>` in its own `<Menu.FilterProvider>`. Submenus without a provider stay unfiltered. With a detached trigger, wrap the root in the provider and keep the trigger outside.

## API reference

Every part also accepts the attributes of the element it renders. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element. These three are not repeated in the tables below.

### FilterProvider

Makes the `Menu.Root` or `Menu.SubmenuRoot` directly inside it filterable. Renders no element.

| Prop          | Type                                                                       | Default        | Description                                                                                                        |
| :------------ | :------------------------------------------------------------------------- | :------------- | :----------------------------------------------------------------------------------------------------------------- |
| defaultValue  | `string`                                                                   | `""`           | The initial query when uncontrolled.                                                                               |
| value         | `string`                                                                   |                | The controlled query.                                                                                              |
| onValueChange | `(value: string, details: Menu.FilterProvider.ChangeEventDetails) => void` |                | Called when the query changes. Reasons are `"input-change"`, `"input-clear"`, `"clear-press"` and `"popup-close"`. |
| autoHighlight | `boolean \| "always"`                                                      | `false`        | Highlights the first match while filtering, or always with `"always"`.                                             |
| filter        | `((text: string, query: string) => boolean) \| null`                       |                | Custom matching. `null` turns built in filtering off.                                                              |
| locale        | `Intl.LocalesArgument`                                                     | runtime locale | The locale for the default matching.                                                                               |
| children      | `JSX.Element`                                                              |                |                                                                                                                    |

### Root

Groups all parts of the menu. Renders no element.

| Prop                 | Type                                                                                 | Default      | Description                                                                                                                                                                                                        |
| :------------------- | :----------------------------------------------------------------------------------- | :----------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| defaultOpen          | `boolean`                                                                            | `false`      | Whether the menu is initially open.                                                                                                                                                                                |
| open                 | `boolean`                                                                            |              | Whether the menu is open, for controlled use.                                                                                                                                                                      |
| onOpenChange         | `(open: boolean, details: Menu.Root.ChangeEventDetails) => void`                     |              | Called when the menu opens or closes.                                                                                                                                                                              |
| onOpenChangeComplete | `(open: boolean) => void`                                                            |              | Called after the open or close animation ends.                                                                                                                                                                     |
| onItemHighlighted    | `(item: HTMLElement \| undefined, details: Menu.Root.HighlightEventDetails) => void` |              | Called when the highlighted item changes.                                                                                                                                                                          |
| highlightItemOnHover | `boolean`                                                                            | `true`       | Whether moving the pointer over an item highlights it.                                                                                                                                                             |
| closeParentOnEsc     | `boolean`                                                                            | `false`      | In a submenu, whether Escape closes the whole menu tree instead of only the submenu.                                                                                                                               |
| loopFocus            | `boolean`                                                                            | `true`       | Whether keyboard focus wraps around at the ends of the list.                                                                                                                                                       |
| modal                | `boolean`                                                                            | `true`       | Whether the menu is modal while open. Page scroll is locked and an internal backdrop under the popup takes every pointer press and hover outside it, except on the trigger. A menu opened on hover is never modal. |
| disabled             | `boolean`                                                                            | `false`      | Whether the menu is disabled.                                                                                                                                                                                      |
| orientation          | `"vertical" \| "horizontal"`                                                         | `"vertical"` | The visual orientation, which decides the arrow keys.                                                                                                                                                              |
| actionsRef           | `{ current: Menu.Root.Actions \| null }`                                             |              | Receives `close()` and `unmount()` for imperative control.                                                                                                                                                         |
| handle               | `Menu.Handle<Payload>`                                                               |              | Connects detached triggers.                                                                                                                                                                                        |
| triggerId            | `string \| null`                                                                     |              | The id of the active trigger, for controlled use.                                                                                                                                                                  |
| defaultTriggerId     | `string \| null`                                                                     |              | The id of the initially active trigger.                                                                                                                                                                            |
| children             | `JSX.Element \| ((arg: { payload: Payload \| undefined }) => JSX.Element)`           |              | Content, or a function of the active trigger's payload.                                                                                                                                                            |

`Menu.Root.ChangeEventDetails` has `reason`, `event`, `trigger`, `cancel()`, `allowPropagation()`, `isCanceled`, `isPropagationAllowed` and `preventUnmountOnClose()`. Reasons are `"trigger-press"`, `"trigger-hover"`, `"trigger-focus"`, `"outside-press"`, `"item-press"`, `"close-press"`, `"focus-out"`, `"escape-key"`, `"list-navigation"`, `"sibling-open"`, `"imperative-action"`, `"cancel-open"`, `"window-resize"` and `"none"`.

`Menu.Root.HighlightEventDetails` has `reason` (`"keyboard"`, `"pointer"` or `"none"`), `event` and `label` (the item's `label` prop or its text).

### Trigger

A button that opens the menu. Renders a `<button>` element.

| Prop         | Type                   | Default | Description                                                                |
| :----------- | :--------------------- | :------ | :------------------------------------------------------------------------- |
| handle       | `Menu.Handle<Payload>` |         | Connects a trigger outside `Menu.Root`.                                    |
| payload      | `Payload`              |         | Data passed to the root's function child while this trigger is active.     |
| openOnHover  | `boolean`              |         | Whether the menu opens when the pointer rests on the trigger.              |
| delay        | `number`               | `100`   | Milliseconds before a hover opens the menu.                                |
| closeDelay   | `number`               | `0`     | Milliseconds before the menu closes after the pointer leaves.              |
| disabled     | `boolean`              | `false` | Whether the trigger ignores interaction.                                   |
| nativeButton | `boolean`              | `true`  | Set to `false` when `render` swaps in an element that is not a `<button>`. |

| Attribute       | Description                           |
| :-------------- | :------------------------------------ |
| data-popup-open | Present when the menu is open.        |
| data-pressed    | Present when the menu is open.        |
| data-disabled   | Present when the trigger is disabled. |

State is `{ open: boolean; disabled: boolean }`.

### Portal

A portal element that moves the popup to a different part of the DOM. By default it is appended to `<body>`. Renders a `<div>` element with `data-base-ui-portal`. Nothing is rendered on the server.

| Prop        | Type                                                                                               | Default         | Description                                                                                 |
| :---------- | :------------------------------------------------------------------------------------------------- | :-------------- | :------------------------------------------------------------------------------------------ |
| container   | `Element \| ShadowRoot \| (() => Element \| ShadowRoot)`                                           | `document.body` | Where to mount the popup instead.                                                           |
| keepMounted | `boolean`                                                                                          | `false`         | Accepted for compatibility. The positioner always stays mounted, see the differences below. |
| class       | `string \| ((state: Menu.Portal.State) => string \| undefined)`                                    |                 | CSS class applied to the element, or a function of the state.                               |
| style       | `JSX.CSSProperties \| ((state: Menu.Portal.State) => JSX.CSSProperties \| undefined)`              |                 | Style applied to the element, or a function of the state.                                   |
| render      | `((props, state: Menu.Portal.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` |                 | Replaces the element.                                                                       |

`Menu.Portal.State` is an empty object.

### Backdrop

An overlay beneath the popup. Renders a `<div>` element.

| Attribute           | Description                                |
| :------------------ | :----------------------------------------- |
| data-open           | Present when the menu is open.             |
| data-closed         | Present when the menu is closed.           |
| data-starting-style | Present when the menu begins animating in. |
| data-ending-style   | Present when the menu is animating out.    |

### Positioner

Positions the popup against the trigger with CSS anchor positioning. Renders a `<div popover="manual">` element.

| Prop                  | Type                                                                                                      | Default                | Description                                                                                                                                                                                        |
| :-------------------- | :-------------------------------------------------------------------------------------------------------- | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| side                  | `"top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"`                                | `"bottom"`             | The side of the anchor to place the popup on. Submenus and menus in a vertical menubar default to `"inline-end"`. May flip on collision.                                                           |
| sideOffset            | `number`                                                                                                  | `0`                    | Distance between the anchor and the popup in pixels.                                                                                                                                               |
| align                 | `"start" \| "center" \| "end"`                                                                            | `"center"`             | Alignment along the side. Submenus and menubar menus default to `"start"`.                                                                                                                         |
| alignOffset           | `number`                                                                                                  | `0`                    | Extra offset along the alignment axis in pixels.                                                                                                                                                   |
| collisionAvoidance    | `{ side?: "flip" \| "shift" \| "none"; align?: "shift" \| "flip" \| "none" } \| "none"`                   |                        | `side` flips to the opposite side (default), shifts along the side axis or does neither. `align` other than `"none"` shifts the popup along the anchor into the boundary. `"none"` turns off both. |
| positionMethod        | `"absolute" \| "fixed"`                                                                                   | `"fixed"`              | The CSS `position` of the positioner.                                                                                                                                                              |
| arrowPadding          | `number`                                                                                                  | `5`                    | Minimum distance between the arrow and the popup's edges in pixels.                                                                                                                                |
| anchor                | `unknown`                                                                                                 |                        | Accepted for compatibility, has no effect.                                                                                                                                                         |
| collisionBoundary     | `Element \| Element[] \| { x: number; y: number; width: number; height: number } \| "clipping-ancestors"` | `"clipping-ancestors"` | The area the popup is shifted into, cut to the viewport.                                                                                                                                           |
| collisionPadding      | `number \| { top?: number; right?: number; bottom?: number; left?: number }`                              | `5`                    | Space kept between the popup and the boundary edges, when shifting and before flipping.                                                                                                            |
| sticky                | `boolean`                                                                                                 | `false`                | Keeps the popup in view after its anchor scrolls out of view. Otherwise it leaves with the anchor.                                                                                                 |
| disableAnchorTracking | `boolean`                                                                                                 | `false`                | Stops measuring again on scroll and element resize. The browser still moves the popup with its anchor, only the shift and the CSS variables keep their last values.                                |

| Attribute          | Description                                                                                                        |
| :----------------- | :----------------------------------------------------------------------------------------------------------------- |
| data-open          | Present when the menu is open.                                                                                     |
| data-closed        | Present when the menu is closed.                                                                                   |
| data-side          | The side the popup is placed on.                                                                                   |
| data-align         | The alignment along the side.                                                                                      |
| data-anchor-hidden | Present when the anchor is scrolled out of view or clipped by an ancestor.                                         |
| data-instant       | Present when animations should be instant, with the value `"click"`, `"dismiss"`, `"group"` or `"trigger-change"`. |

| CSS variable          | Description                                                              |
| :-------------------- | :----------------------------------------------------------------------- |
| `--anchor-width`      | The anchor's width.                                                      |
| `--anchor-height`     | The anchor's height.                                                     |
| `--available-width`   | The width available between the anchor and the edge of the viewport.     |
| `--available-height`  | The height available between the anchor and the edge of the viewport.    |
| `--positioner-width`  | The positioner's width. Use it as `width` when animating size changes.   |
| `--positioner-height` | The positioner's height. Use it as `height` when animating size changes. |
| `--transform-origin`  | The point the popup grows from, for animations.                          |

State is `{ open, side, align, anchorHidden, nested, instant }`. `nested` is `true` in a submenu.

### Popup

The container for the menu items. Renders a `<div>` element with `role="menu"`, or `role="presentation"` when a `Menu.List` holds the items.

| Attribute           | Description                                                |
| :------------------ | :--------------------------------------------------------- |
| data-open           | Present when the menu is open.                             |
| data-closed         | Present when the menu is closed.                           |
| data-side           | The side the popup is placed on.                           |
| data-align          | The alignment along the side.                              |
| data-instant        | Present when animations should be instant, see Positioner. |
| data-starting-style | Present when the menu begins animating in.                 |
| data-ending-style   | Present when the menu is animating out.                    |

State is `{ open, side, align, transitionStatus, nested, instant }`.

### Viewport

Animates between the contents of different triggers. Renders a `<div>` element.

| Attribute                 | Description                                                                                                |
| :------------------------ | :--------------------------------------------------------------------------------------------------------- |
| data-activation-direction | The direction of the new trigger relative to the previous one, such as `"right"`, `"left down"` or `"up"`. |
| data-transitioning        | Present while old and new content transition.                                                              |
| data-instant              | Present when animations should be instant.                                                                 |
| data-current              | On the inner `<div>` with the visible or incoming content.                                                 |
| data-previous             | On the inner `<div>` with the outgoing content.                                                            |

| CSS variable     | Description                                                                      |
| :--------------- | :------------------------------------------------------------------------------- |
| `--popup-width`  | On the previous container, the popup width when the previous content was shown.  |
| `--popup-height` | On the previous container, the popup height when the previous content was shown. |

### Arrow

Points from the popup to the trigger. Renders a `<div>` element with its position set inline.

| Attribute       | Description                                                                                                                  |
| :-------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| data-open       | Present when the menu is open.                                                                                               |
| data-closed     | Present when the menu is closed.                                                                                             |
| data-side       | The side the popup is placed on.                                                                                             |
| data-align      | The alignment along the side.                                                                                                |
| data-uncentered | Present when the arrow cannot point at the center of the anchor, because `arrowPadding` keeps it away from the popup's edge. |

### Input

The filter field of a filterable menu. Renders an `<input>` element with `role="searchbox"`.

| Attribute        | Description                                                                                         |
| :--------------- | :-------------------------------------------------------------------------------------------------- |
| data-highlighted | Present while the input shows its focus ring. Cleared while keyboard navigation highlights an item. |

### Clear

Clears the query. Rendered only while the query is not empty. Renders a `<button>` element.

| Prop         | Type      | Default | Description                                                                |
| :----------- | :-------- | :------ | :------------------------------------------------------------------------- |
| disabled     | `boolean` | `false` | Whether the button is disabled.                                            |
| nativeButton | `boolean` | `true`  | Set to `false` when `render` swaps in an element that is not a `<button>`. |

| Attribute     | Description                          |
| :------------ | :----------------------------------- |
| data-disabled | Present when the button is disabled. |

### Empty

Shown when the query matches no item. Renders a `<div>` element with `role="status"`.

### List

Holds the `menu` role so a filter input can share the popup. Renders a `<div>` element.

### Item

An individual action. Renders a `<div>` element with `role="menuitem"`.

| Prop         | Type                          | Default | Description                                                                       |
| :----------- | :---------------------------- | :------ | :-------------------------------------------------------------------------------- |
| label        | `string`                      |         | Text used for filtering and for `onItemHighlighted`. Defaults to the item's text. |
| onClick      | `(event: MouseEvent) => void` |         | Called when the item is clicked or activated with Enter or Space.                 |
| closeOnClick | `boolean`                     | `true`  | Whether clicking the item closes the menu.                                        |
| disabled     | `boolean`                     | `false` | Whether the item ignores interaction.                                             |

| Attribute        | Description                           |
| :--------------- | :------------------------------------ |
| data-highlighted | Present when the item is highlighted. |
| data-disabled    | Present when the item is disabled.    |

### LinkItem

A link inside the menu. Renders an `<a>` element with `role="menuitem"`.

| Prop         | Type      | Default | Description                                |
| :----------- | :-------- | :------ | :----------------------------------------- |
| label        | `string`  |         | Text used for filtering.                   |
| closeOnClick | `boolean` | `false` | Whether clicking the link closes the menu. |

| Attribute        | Description                           |
| :--------------- | :------------------------------------ |
| data-highlighted | Present when the link is highlighted. |

### SubmenuRoot

Groups the parts of a submenu. Renders no element. Takes the props of `Menu.Root` except `modal`, `handle`, `triggerId` and `defaultTriggerId`.

### SubmenuTrigger

The item that opens a submenu. Renders a `<div>` element with `role="menuitem"`.

| Prop        | Type                          | Default | Description                                                      |
| :---------- | :---------------------------- | :------ | :--------------------------------------------------------------- |
| label       | `string`                      |         | Text used for filtering.                                         |
| onClick     | `(event: MouseEvent) => void` |         | Called when the trigger is clicked.                              |
| openOnHover | `boolean`                     | `true`  | Whether the submenu opens when the pointer rests on the trigger. |
| delay       | `number`                      | `100`   | Milliseconds before a hover opens the submenu.                   |
| closeDelay  | `number`                      | `0`     | Accepted for compatibility.                                      |
| disabled    | `boolean`                     | `false` | Whether the trigger ignores interaction.                         |

| Attribute        | Description                              |
| :--------------- | :--------------------------------------- |
| data-popup-open  | Present when the submenu is open.        |
| data-highlighted | Present when the trigger is highlighted. |
| data-disabled    | Present when the trigger is disabled.    |

### Group

Groups related items. Renders a `<div>` element with `role="group"`, labelled by its `GroupLabel`.

### GroupLabel

The label of a group. Renders a `<div>` element.

### RadioGroup

Groups radio items. Renders a `<div>` element with `role="group"`.

| Prop          | Type                                                                    | Default | Description                                     |
| :------------ | :---------------------------------------------------------------------- | :------ | :---------------------------------------------- |
| defaultValue  | `unknown`                                                               |         | The initially selected value when uncontrolled. |
| value         | `unknown`                                                               |         | The controlled selected value.                  |
| onValueChange | `(value: unknown, details: Menu.RadioGroup.ChangeEventDetails) => void` |         | Called when a radio item is selected.           |
| disabled      | `boolean`                                                               | `false` | Whether every item in the group is disabled.    |

| Attribute     | Description                         |
| :------------ | :---------------------------------- |
| data-disabled | Present when the group is disabled. |

### RadioItem

A menu item that works like a radio button. Renders a `<div>` element with `role="menuitemradio"`.

| Prop             | Type                          | Default | Description                                                 |
| :--------------- | :---------------------------- | :------ | :---------------------------------------------------------- |
| value (required) | `unknown`                     |         | The value selected by this item, compared with `Object.is`. |
| label            | `string`                      |         | Text used for filtering.                                    |
| onClick          | `(event: MouseEvent) => void` |         | Called when the item is clicked.                            |
| closeOnClick     | `boolean`                     | `false` | Whether clicking the item closes the menu.                  |
| disabled         | `boolean`                     | `false` | Whether the item ignores interaction.                       |

| Attribute        | Description                            |
| :--------------- | :------------------------------------- |
| data-checked     | Present when the item is selected.     |
| data-unchecked   | Present when the item is not selected. |
| data-highlighted | Present when the item is highlighted.  |
| data-disabled    | Present when the item is disabled.     |

### RadioItemIndicator

Shows whether the radio item is selected. Renders a `<span>` element.

| Prop        | Type      | Default | Description                                                              |
| :---------- | :-------- | :------ | :----------------------------------------------------------------------- |
| keepMounted | `boolean` | `false` | Whether to keep the indicator in the DOM while the item is not selected. |

| Attribute        | Description                            |
| :--------------- | :------------------------------------- |
| data-checked     | Present when the item is selected.     |
| data-unchecked   | Present when the item is not selected. |
| data-highlighted | Present when the item is highlighted.  |
| data-disabled    | Present when the item is disabled.     |

### CheckboxItem

A menu item that toggles a setting. Renders a `<div>` element with `role="menuitemcheckbox"`.

| Prop            | Type                                                                        | Default | Description                                              |
| :-------------- | :-------------------------------------------------------------------------- | :------ | :------------------------------------------------------- |
| defaultChecked  | `boolean`                                                                   | `false` | Whether the item is initially checked when uncontrolled. |
| checked         | `boolean`                                                                   |         | The controlled checked state.                            |
| onCheckedChange | `(checked: boolean, details: Menu.CheckboxItem.ChangeEventDetails) => void` |         | Called when the item is toggled.                         |
| label           | `string`                                                                    |         | Text used for filtering.                                 |
| onClick         | `(event: MouseEvent) => void`                                               |         | Called when the item is clicked.                         |
| closeOnClick    | `boolean`                                                                   | `false` | Whether clicking the item closes the menu.               |
| disabled        | `boolean`                                                                   | `false` | Whether the item ignores interaction.                    |

| Attribute        | Description                           |
| :--------------- | :------------------------------------ |
| data-checked     | Present when the item is checked.     |
| data-unchecked   | Present when the item is not checked. |
| data-highlighted | Present when the item is highlighted. |
| data-disabled    | Present when the item is disabled.    |

### CheckboxItemIndicator

Shows whether the checkbox item is checked. Renders a `<span>` element. Same props and attributes as `RadioItemIndicator`.

### Separator

A separator between items. Renders a `<div>` element with `role="separator"`.

| Prop        | Type                         | Default        | Description                       |
| :---------- | :--------------------------- | :------------- | :-------------------------------- |
| orientation | `"horizontal" \| "vertical"` | `"horizontal"` | The orientation of the separator. |

| Attribute        | Description                       |
| :--------------- | :-------------------------------- |
| data-orientation | The orientation of the separator. |

## useFilter

`Menu.useFilter(options?)` returns `{ contains, startsWith, endsWith }`, each `(item, query, itemToString?) => boolean`, comparing by the user's locale. `options` takes `Intl.CollatorOptions` plus `locale`. The default comparison ignores case, accents and punctuation. It is a plain function, call it anywhere.

## createHandle

`Menu.createHandle<Payload>()` returns a `Menu.Handle<Payload>` that connects detached triggers with a root and controls it.

| Member | Type                          | Description                                                                            |
| :----- | :---------------------------- | :------------------------------------------------------------------------------------- |
| open   | `(triggerId: string) => void` | Opens the menu anchored to the trigger with this id. Throws if no trigger has that id. |
| close  | `() => void`                  | Closes the menu.                                                                       |
| isOpen | `boolean` (read only)         | Whether the menu is open. `false` while no root is attached.                           |

Call `open()` and `close()` from event handlers or effects, not while rendering.

## Differences from Base UI

- `class` replaces `className`. `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- `Positioner` places the popup with CSS anchor positioning. `sideOffset` and `alignOffset` take numbers only, not functions. The browser flips sides through `position-try-fallbacks`, then a measure pass shifts the popup into `collisionBoundary` less `collisionPadding` like Floating UI's `shift` and `limitShift`, and moves the arrow and `--transform-origin` with it. `collisionAvoidance.align` set to `"flip"` shifts like `"shift"` and only swaps start and end when the browser's inline flip fits, `fallbackAxisSide` is not supported, and `disableAnchorTracking` only pauses the measure pass because the browser always tracks the anchor. `anchor` is accepted but has no effect.
- `Positioner` defaults to `positionMethod="fixed"` instead of `"absolute"`.
- The positioner is a closed popover while the menu is closed and stays in the DOM, so `keepMounted` has no effect. Popup content is not rendered on the server.
- `Popup` accepts `finalFocus` but ignores it.
- `SubmenuTrigger` accepts `closeDelay` but ignores it.
- `nativeButton` on `Item`, `CheckboxItem`, `RadioItem` and `SubmenuTrigger` is accepted and ignored. These always render a `<div>`.
- Indicators unmount immediately when their item is unchecked, so `data-starting-style` and `data-ending-style` never appear on them.
- `RadioGroup` value types are `unknown`. Narrow the value in `onValueChange`.
- The root's function child gets an argument whose `payload` is a getter. Read `arg.payload` in JSX rather than destructuring it.
- Escape and the back gesture close the menu through `CloseWatcher`.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
