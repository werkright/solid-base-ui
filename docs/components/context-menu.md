# Context Menu

A menu that appears at the pointer on right click or long press.

## Example

```tsx
import { ContextMenu } from "@werkright/solid-base-ui/context-menu";

export default function ExampleContextMenu() {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger class="context-trigger">
        Right click here
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner class="menu-positioner">
          <ContextMenu.Popup class="menu-popup">
            <ContextMenu.Item class="menu-item">
              Add to Library
            </ContextMenu.Item>
            <ContextMenu.Item class="menu-item">
              Add to Playlist
            </ContextMenu.Item>
            <ContextMenu.Separator class="menu-separator" />
            <ContextMenu.Item class="menu-item">Play Next</ContextMenu.Item>
            <ContextMenu.Item class="menu-item">Play Last</ContextMenu.Item>
            <ContextMenu.Separator class="menu-separator" />
            <ContextMenu.Item class="menu-item">Favorite</ContextMenu.Item>
            <ContextMenu.Item class="menu-item">Share</ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
```

```css
.context-trigger {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 16rem;
  aspect-ratio: 5 / 3;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  font-size: 0.875rem;
  line-height: 1.25rem;
  user-select: none;
  outline: 0;
}
```

The popup, item and separator classes are the ones from the [Menu](./menu.md) example.

## Usage guidelines

Use context menus as an enhancement. Do not make a context menu the only way to reach an action. Users may not discover it or be able to open it, especially on touch devices or with assistive technology. Always provide visible controls for the same actions.

## Anatomy

Import the component and assemble its parts.

```tsx
import { ContextMenu } from "@werkright/solid-base-ui/context-menu";

<ContextMenu.Root>
  <ContextMenu.Trigger />
  <ContextMenu.Portal>
    <ContextMenu.Backdrop />
    <ContextMenu.Positioner>
      <ContextMenu.Popup>
        <ContextMenu.Arrow />
        <ContextMenu.Item />
        <ContextMenu.LinkItem />
        <ContextMenu.Separator />

        <ContextMenu.SubmenuRoot>
          <ContextMenu.SubmenuTrigger />
        </ContextMenu.SubmenuRoot>

        <ContextMenu.Group>
          <ContextMenu.GroupLabel />
        </ContextMenu.Group>

        <ContextMenu.RadioGroup>
          <ContextMenu.RadioItem>
            <ContextMenu.RadioItemIndicator />
          </ContextMenu.RadioItem>
        </ContextMenu.RadioGroup>

        <ContextMenu.CheckboxItem>
          <ContextMenu.CheckboxItemIndicator />
        </ContextMenu.CheckboxItem>
      </ContextMenu.Popup>
    </ContextMenu.Positioner>
  </ContextMenu.Portal>
</ContextMenu.Root>;
```

## Examples

The [Menu](./menu.md) page has more examples, most of which apply to the context menu too.

### Using with Menu

A context menu should supplement a visible way to perform the same actions. This image card exposes its actions through a menu button and reuses them in the context menu for right click and long press users.

```tsx
import { For } from "solid-js";
import { ContextMenu } from "@werkright/solid-base-ui/context-menu";
import { Menu } from "@werkright/solid-base-ui/menu";

const actions = ["Preview", "Download", "Copy link", "Rename"];

export default function ImageCard() {
  return (
    <div class="card">
      <ContextMenu.Root>
        <ContextMenu.Trigger>
          <img
            class="card-image"
            width="512"
            height="288"
            src="/station.jpg"
            alt=""
          />
          <div class="card-body">
            <p class="card-title">Station Hofplein</p>
            <p class="card-meta">JPG, 2.4 MB</p>
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner class="menu-positioner">
            <ContextMenu.Popup class="menu-popup">
              <For each={actions}>
                {(action) => (
                  <ContextMenu.Item class="menu-item">
                    {action}
                  </ContextMenu.Item>
                )}
              </For>
              <ContextMenu.Separator class="menu-separator" />
              <ContextMenu.Item class="menu-item menu-item-danger">
                Delete
              </ContextMenu.Item>
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>

      <Menu.Root>
        <Menu.Trigger class="card-menu-button" aria-label="Image actions">
          <MoreVertIcon />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner class="menu-positioner" align="end" sideOffset={8}>
            <Menu.Popup class="menu-popup">
              <For each={actions}>
                {(action) => <Menu.Item class="menu-item">{action}</Menu.Item>}
              </For>
              <Menu.Separator class="menu-separator" />
              <Menu.Item class="menu-item menu-item-danger">Delete</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}

function MoreVertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <circle cx="8" cy="3" r="1.5" />
      <circle cx="8" cy="8" r="1.5" />
      <circle cx="8" cy="13" r="1.5" />
    </svg>
  );
}
```

```css
.card {
  position: relative;
  width: 100%;
  max-width: 16rem;
  overflow: hidden;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  user-select: none;
}

.card-image {
  display: block;
  width: 100%;
  height: 9rem;
  object-fit: cover;
}

.card-body {
  padding: 0.5rem;
}

.card-title {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.card-meta {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1rem;
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.card-menu-button {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: inherit;
  opacity: 0;
}

.card:hover .card-menu-button,
.card-menu-button[data-pressed],
.card-menu-button:focus-visible {
  opacity: 1;
}

@media (any-pointer: coarse) {
  .card-menu-button {
    opacity: 1;
  }
}

.menu-item-danger {
  color: light-dark(oklch(50.5% 0.213 27.518deg), oklch(70.4% 0.191 22.216deg));
}
```

### Nested menu

Create a `<ContextMenu.SubmenuRoot>` inside the context menu. `<ContextMenu.SubmenuTrigger>` is the item that opens it.

```tsx
<ContextMenu.Root>
  <ContextMenu.Trigger class="context-trigger">
    Right click here
  </ContextMenu.Trigger>
  <ContextMenu.Portal>
    <ContextMenu.Positioner class="menu-positioner">
      <ContextMenu.Popup class="menu-popup">
        <ContextMenu.Item class="menu-item">Add to Library</ContextMenu.Item>
        <ContextMenu.SubmenuRoot>
          <ContextMenu.SubmenuTrigger class="menu-item menu-submenu-trigger">
            Add to Playlist
            <CaretRightIcon />
          </ContextMenu.SubmenuTrigger>
          <ContextMenu.Portal>
            <ContextMenu.Positioner
              class="menu-positioner"
              sideOffset={-4}
              alignOffset={-4}
            >
              <ContextMenu.Popup class="menu-popup">
                <ContextMenu.Item class="menu-item">Get Up!</ContextMenu.Item>
                <ContextMenu.Item class="menu-item">
                  Inside Out
                </ContextMenu.Item>
                <ContextMenu.Item class="menu-item">
                  Night Beats
                </ContextMenu.Item>
                <ContextMenu.Separator class="menu-separator" />
                <ContextMenu.Item class="menu-item">
                  New playlist
                </ContextMenu.Item>
              </ContextMenu.Popup>
            </ContextMenu.Positioner>
          </ContextMenu.Portal>
        </ContextMenu.SubmenuRoot>
        <ContextMenu.Separator class="menu-separator" />
        <ContextMenu.Item class="menu-item">Play Next</ContextMenu.Item>
        <ContextMenu.Item class="menu-item">Share</ContextMenu.Item>
      </ContextMenu.Popup>
    </ContextMenu.Positioner>
  </ContextMenu.Portal>
</ContextMenu.Root>
```

`CaretRightIcon` and the `menu-submenu-trigger` class are the ones from the nested menu example on the [Menu](./menu.md) page.

## Behavior

- A right click on the trigger opens the menu at the pointer. On touch devices a press held for 500 ms opens it, and moving the finger more than 10 px cancels the press.
- On macOS, pressing the right button, moving to an item and releasing activates the item, like native menus. Releasing the button outside the popup more than 500 ms after opening closes the menu with the `"cancel-open"` reason.
- The menu is modal while open. Page scroll is locked and an internal backdrop blocks pointer interaction with the rest of the page, and a right click on it does not open the native context menu.

## API reference

Every part also accepts the attributes of the element it renders. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

`Portal`, `Backdrop`, `Popup`, `Arrow`, `Item`, `LinkItem`, `SubmenuRoot`, `SubmenuTrigger`, `Group`, `GroupLabel`, `RadioGroup`, `RadioItem`, `RadioItemIndicator`, `CheckboxItem`, `CheckboxItemIndicator` and `Separator` are the same parts as in [Menu](./menu.md#api-reference), with the same props and attributes.

### Root

Groups all parts of the context menu. Renders no element.

| Prop                 | Type                                                                                 | Default      | Description                                                                                 |
| :------------------- | :----------------------------------------------------------------------------------- | :----------- | :------------------------------------------------------------------------------------------ |
| defaultOpen          | `boolean`                                                                            | `false`      | Whether the menu is initially open.                                                         |
| open                 | `boolean`                                                                            |              | Whether the menu is open, for controlled use.                                               |
| onOpenChange         | `(open: boolean, details: ContextMenu.Root.ChangeEventDetails) => void`              |              | Called when the menu opens or closes.                                                       |
| onOpenChangeComplete | `(open: boolean) => void`                                                            |              | Called after the open or close animation ends.                                              |
| onItemHighlighted    | `(item: HTMLElement \| undefined, details: Menu.Root.HighlightEventDetails) => void` |              | Called when the highlighted item changes.                                                   |
| highlightItemOnHover | `boolean`                                                                            | `true`       | Whether moving the pointer over an item highlights it.                                      |
| loopFocus            | `boolean`                                                                            | `true`       | Whether keyboard focus wraps around at the ends of the list.                                |
| disabled             | `boolean`                                                                            | `false`      | Whether the context menu is disabled. A disabled menu leaves the native context menu alone. |
| orientation          | `"vertical" \| "horizontal"`                                                         | `"vertical"` | The visual orientation, which decides the arrow keys.                                       |
| closeParentOnEsc     | `boolean`                                                                            | `false`      | Deprecated. Accepted for compatibility, has no effect on a context menu.                    |
| actionsRef           | `{ current: ContextMenu.Root.Actions \| null }`                                      |              | Receives `close()` and `unmount()` for imperative control.                                  |
| children             | `JSX.Element`                                                                        |              |                                                                                             |

`ContextMenu.Root.ChangeEventDetails` is the same as `Menu.Root.ChangeEventDetails`.

### Trigger

The area that opens the context menu. Renders a `<div>` element.

| Attribute       | Description                            |
| :-------------- | :------------------------------------- |
| data-popup-open | Present when the context menu is open. |
| data-pressed    | Present when the context menu is open. |

State is `{ open: boolean }`.

### Positioner

Positions the popup at the pointer. Renders a `<div popover="manual">` element. Takes the props of `Menu.Positioner`, with these defaults.

| Prop        | Type                                                                       | Default    | Description                                                                                                       |
| :---------- | :------------------------------------------------------------------------- | :--------- | :---------------------------------------------------------------------------------------------------------------- |
| side        | `"top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"` | `"bottom"` | The side of the pointer to place the popup on. Submenus default to `"inline-end"`.                                |
| align       | `"start" \| "center" \| "end"`                                             | `"start"`  | Alignment along the side.                                                                                         |
| sideOffset  | `number`                                                                   | `-5`       | Distance from the pointer in pixels. The default makes the popup overlap the pointer slightly, like native menus. |
| alignOffset | `number`                                                                   | `2`        | Offset along the alignment axis in pixels.                                                                        |

The data attributes and CSS variables are the ones of `Menu.Positioner`.

## Differences from Base UI

- `class` replaces `className`. `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- The pointer position is an invisible fixed `<div>` that the popup is anchored to with CSS anchor positioning. `positionMethod` is always `"fixed"`.
- The default `sideOffset` of `-5` and `alignOffset` of `2` only apply while `side` is not set and `align` is not `"center"`. Otherwise both default to `0`.
- The differences listed on the [Menu](./menu.md) page apply to the shared parts.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
