# Menubar

A menu bar providing commands and options for your application.

## Example

```tsx
import { Menu } from "@werkright/solid-base-ui/menu";
import { Menubar } from "@werkright/solid-base-ui/menubar";

export default function ExampleMenubar() {
  return (
    <Menubar class="menubar">
      <Menu.Root>
        <Menu.Trigger class="menubar-trigger">File</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner class="menu-positioner" sideOffset={4}>
            <Menu.Popup class="menu-popup">
              <Menu.Item class="menu-item" onClick={handleClick}>
                New
              </Menu.Item>
              <Menu.Item class="menu-item" onClick={handleClick}>
                Open
              </Menu.Item>
              <Menu.Item class="menu-item" onClick={handleClick}>
                Save
              </Menu.Item>

              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger class="menu-item menu-submenu-trigger">
                  Export
                  <CaretRightIcon />
                </Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner
                    class="menu-positioner"
                    sideOffset={-4}
                    alignOffset={-4}
                  >
                    <Menu.Popup class="menu-popup">
                      <Menu.Item class="menu-item" onClick={handleClick}>
                        PDF
                      </Menu.Item>
                      <Menu.Item class="menu-item" onClick={handleClick}>
                        PNG
                      </Menu.Item>
                      <Menu.Item class="menu-item" onClick={handleClick}>
                        SVG
                      </Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.SubmenuRoot>

              <Menu.Separator class="menu-separator" />
              <Menu.Item class="menu-item" onClick={handleClick}>
                Print
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Menu.Root>
        <Menu.Trigger class="menubar-trigger">Edit</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner class="menu-positioner" sideOffset={4}>
            <Menu.Popup class="menu-popup">
              <Menu.Item class="menu-item" onClick={handleClick}>
                Cut
              </Menu.Item>
              <Menu.Item class="menu-item" onClick={handleClick}>
                Copy
              </Menu.Item>
              <Menu.Item class="menu-item" onClick={handleClick}>
                Paste
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Menu.Root>
        <Menu.Trigger class="menubar-trigger">View</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner class="menu-positioner" sideOffset={4}>
            <Menu.Popup class="menu-popup">
              <Menu.Item class="menu-item" onClick={handleClick}>
                Zoom In
              </Menu.Item>
              <Menu.Item class="menu-item" onClick={handleClick}>
                Zoom Out
              </Menu.Item>
              <Menu.Separator class="menu-separator" />
              <Menu.Item class="menu-item" onClick={handleClick}>
                Full Screen
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Menu.Root disabled>
        <Menu.Trigger class="menubar-trigger">Help</Menu.Trigger>
      </Menu.Root>
    </Menubar>
  );
}

function handleClick(event: MouseEvent) {
  if (event.currentTarget instanceof HTMLElement)
    console.log(`${event.currentTarget.textContent} clicked`);
}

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
.menubar {
  display: flex;
  align-items: center;
}

.menubar-trigger {
  box-sizing: border-box;
  height: 2rem;
  padding: 0 0.75rem;
  border: 0;
  background-color: transparent;
  color: light-dark(oklch(14.5% 0 0deg), white);
  font: inherit;
  font-size: 0.875rem;
  line-height: 1.25rem;
  user-select: none;
  outline: 0;
}

.menubar-trigger:hover:not([data-disabled]),
.menubar-trigger[data-pressed],
.menubar-trigger:focus-visible {
  background-color: light-dark(oklch(97% 0 0deg), oklch(26.9% 0 0deg));
}

.menubar-trigger:focus-visible {
  position: relative;
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}

.menubar-trigger[data-disabled] {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}
```

The popup, item, submenu trigger and separator classes are the ones from the [Menu](./menu.md) example. Popups in a menubar open and close instantly when focus moves between menus, so add `[data-instant] { transition: none; }` to the popup styles.

## Anatomy

Import the components and assemble their parts. Every `Menu.Root` inside `Menubar` joins the bar.

```tsx
import { Menu } from "@werkright/solid-base-ui/menu";
import { Menubar } from "@werkright/solid-base-ui/menubar";

<Menubar>
  <Menu.Root>
    <Menu.Trigger />
    <Menu.Portal>
      <Menu.Backdrop />
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Arrow />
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
            <Menu.RadioItem>
              <Menu.RadioItemIndicator />
            </Menu.RadioItem>
          </Menu.RadioGroup>

          <Menu.CheckboxItem>
            <Menu.CheckboxItemIndicator />
          </Menu.CheckboxItem>

          <Menu.Viewport />
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</Menubar>;
```

## Keyboard and pointer behavior

- Only one trigger is in the tab order at a time. The arrow keys along the bar's orientation move between triggers, Home and End jump to the first and last one.
- The arrow key across the bar (Down in a horizontal bar) opens the focused menu on its first item.
- While a menu is open, the arrow keys along the bar close it and open the neighbouring menu on its first item. Hovering or focusing another trigger switches to its menu.
- Menus in a horizontal bar open below their trigger aligned to its start, menus in a vertical bar open at its inline end.

## API reference

`Menubar` also accepts the attributes of the `<div>` it renders. `class` and `style` take a value or a function of the state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Menubar

The container for the menus. Renders a `<div>` element with `role="menubar"`.

| Prop        | Type                         | Default        | Description                                                                                                                                                                                 |
| :---------- | :--------------------------- | :------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| loopFocus   | `boolean`                    | `true`         | Whether focus wraps around from the last trigger to the first with the arrow keys.                                                                                                          |
| modal       | `boolean`                    | `true`         | Whether the menus are modal while open. Page scroll is locked and an internal backdrop blocks pointer interaction outside the popup, except on the menubar. Overrides `modal` of each menu. |
| disabled    | `boolean`                    | `false`        | Whether the whole menubar is disabled.                                                                                                                                                      |
| orientation | `"horizontal" \| "vertical"` | `"horizontal"` | The orientation of the menubar.                                                                                                                                                             |

| Attribute             | Description                                                     |
| :-------------------- | :-------------------------------------------------------------- |
| data-orientation      | The orientation of the menubar, `"horizontal"` or `"vertical"`. |
| data-has-submenu-open | Present when any menu in the bar is open.                       |
| data-modal            | Present when the menubar is modal.                              |

`Menubar.State` is `{ orientation: "horizontal" | "vertical"; modal: boolean; hasSubmenuOpen: boolean }`.

For the props of the menus themselves, see [Menu](./menu.md). Inside a menubar, `Menu.Trigger` gets `role="menuitem"` and its `openOnHover` defaults to switching menus only while one is already open.

## Differences from Base UI

- `class` replaces `className`. `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- The differences listed on the [Menu](./menu.md) page apply to the menus inside the bar.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
