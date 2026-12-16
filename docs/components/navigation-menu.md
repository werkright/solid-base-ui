# Navigation Menu

A collection of links and menus for website navigation.

## Anatomy

Import the component and assemble its parts.

```tsx
import { NavigationMenu } from "@werkright/solid-base-ui/navigation-menu";

<NavigationMenu.Root>
  <NavigationMenu.List>
    <NavigationMenu.Item>
      <NavigationMenu.Trigger>
        <NavigationMenu.Icon />
      </NavigationMenu.Trigger>
      <NavigationMenu.Content>
        <NavigationMenu.Link />
      </NavigationMenu.Content>
    </NavigationMenu.Item>
  </NavigationMenu.List>

  <NavigationMenu.Portal>
    <NavigationMenu.Backdrop />
    <NavigationMenu.Positioner>
      <NavigationMenu.Popup>
        <NavigationMenu.Arrow />
        <NavigationMenu.Viewport />
      </NavigationMenu.Popup>
    </NavigationMenu.Positioner>
  </NavigationMenu.Portal>
</NavigationMenu.Root>;
```

Each `Content` is moved into the `Viewport` while its item is open. The popup is anchored to the trigger of the open item and moves between triggers as another item opens.

## Examples

### Site navigation

```tsx
import { For } from "solid-js";
import { NavigationMenu } from "@werkright/solid-base-ui/navigation-menu";

const overviewLinks = [
  {
    href: "/docs/quick-start",
    title: "Quick Start",
    description: "Install and assemble your first component.",
  },
  {
    href: "/docs/accessibility",
    title: "Accessibility",
    description: "Learn how the components stay accessible.",
  },
  {
    href: "/docs/releases",
    title: "Releases",
    description: "See what is new in the latest versions.",
  },
  {
    href: "/docs/about",
    title: "About",
    description: "Learn more about the project.",
  },
];

const handbookLinks = [
  {
    href: "/docs/styling",
    title: "Styling",
    description: "Style the parts with plain CSS, Tailwind or CSS Modules.",
  },
  {
    href: "/docs/animation",
    title: "Animation",
    description: "Animate the parts with CSS transitions or animations.",
  },
  {
    href: "/docs/composition",
    title: "Composition",
    description: "Replace and compose parts with your own components.",
  },
];

export default function ExampleNavigationMenu() {
  return (
    <NavigationMenu.Root class="Root">
      <NavigationMenu.List class="List">
        <NavigationMenu.Item>
          <NavigationMenu.Trigger class="Trigger">
            Overview
            <NavigationMenu.Icon class="Icon">
              <CaretDownIcon />
            </NavigationMenu.Icon>
          </NavigationMenu.Trigger>
          <NavigationMenu.Content class="Content">
            <ul class="GridLinkList">
              <For each={overviewLinks}>
                {(item) => (
                  <li>
                    <NavigationMenu.Link class="LinkCard" href={item.href}>
                      <h3 class="LinkTitle">{item.title}</h3>
                      <p class="LinkDescription">{item.description}</p>
                    </NavigationMenu.Link>
                  </li>
                )}
              </For>
            </ul>
          </NavigationMenu.Content>
        </NavigationMenu.Item>

        <NavigationMenu.Item>
          <NavigationMenu.Trigger class="Trigger">
            Handbook
            <NavigationMenu.Icon class="Icon">
              <CaretDownIcon />
            </NavigationMenu.Icon>
          </NavigationMenu.Trigger>
          <NavigationMenu.Content class="Content">
            <ul class="FlexLinkList">
              <For each={handbookLinks}>
                {(item) => (
                  <li>
                    <NavigationMenu.Link class="LinkCard" href={item.href}>
                      <h3 class="LinkTitle">{item.title}</h3>
                      <p class="LinkDescription">{item.description}</p>
                    </NavigationMenu.Link>
                  </li>
                )}
              </For>
            </ul>
          </NavigationMenu.Content>
        </NavigationMenu.Item>

        <NavigationMenu.Item>
          <NavigationMenu.Link
            class="Trigger"
            href="https://github.com/werkright/solid-base-ui"
          >
            GitHub
          </NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>

      <NavigationMenu.Portal>
        <NavigationMenu.Positioner
          class="Positioner"
          sideOffset={10}
          collisionAvoidance={{ side: "none" }}
        >
          <NavigationMenu.Popup class="Popup">
            <NavigationMenu.Arrow class="Arrow" />
            <NavigationMenu.Viewport class="Viewport" />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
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
.Root {
  box-sizing: border-box;
  min-width: max-content;
  color: oklch(14.5% 0 0deg);
}

.List {
  display: flex;
  position: relative;
  gap: 1px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.Trigger {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  height: 2rem;
  padding: 0 0.75rem;
  margin: 0;
  outline: 0;
  border: 0;
  background-color: transparent;
  font: inherit;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: oklch(14.5% 0 0deg);
  user-select: none;
  text-decoration: none;

  &:hover,
  &[data-popup-open] {
    background-color: oklch(97% 0 0deg);
  }

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: -1px;
  }
}

.Icon {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s ease;

  &[data-popup-open] {
    transform: rotate(180deg);
  }
}

.Positioner {
  --easing: cubic-bezier(0.22, 1, 0.36, 1);
  --duration: 0.35s;
  box-sizing: border-box;
  /* The duration and easing also drive the slide between triggers. */
  transition-property: top, left, right, bottom;
  transition-duration: var(--duration);
  transition-timing-function: var(--easing);
  width: var(--positioner-width);
  height: var(--positioner-height);
  max-width: var(--available-width);

  /* Bridges the gap to the trigger, so the pointer can cross it. */
  &::before {
    content: "";
    position: absolute;
  }

  &[data-side="bottom"]::before {
    left: 0;
    right: 0;
    top: -10px;
    height: 10px;
  }

  &[data-side="top"]::before {
    left: 0;
    right: 0;
    bottom: -10px;
    height: 10px;
  }

  &[data-instant] {
    transition: none;
  }
}

.Popup {
  position: relative;
  overflow: visible;
  box-sizing: border-box;
  outline: 0;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  color: oklch(14.5% 0 0deg);
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
  transform-origin: var(--transform-origin);
  transition-property: opacity, transform, width, height;
  transition-duration: var(--duration);
  transition-timing-function: var(--easing);
  width: var(--popup-width);
  height: var(--popup-height);

  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
    transform: scale(0.9);
  }

  &[data-ending-style] {
    transition-timing-function: ease;
    transition-duration: 0.15s;
  }
}

.Content {
  box-sizing: border-box;
  padding: 0.5rem;
  width: calc(100vw - 40px);
  height: 100%;
  transition:
    opacity calc(var(--duration) * 0.5) ease,
    transform var(--duration) var(--easing);

  @media (min-width: 500px) {
    width: max-content;
    max-width: 400px;
  }

  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
  }

  &[data-starting-style][data-activation-direction="left"],
  &[data-ending-style][data-activation-direction="right"] {
    transform: translateX(-50%);
  }

  &[data-starting-style][data-activation-direction="right"],
  &[data-ending-style][data-activation-direction="left"] {
    transform: translateX(50%);
  }
}

.Viewport {
  position: relative;
  overflow: hidden;
  width: 100%;
  height: 100%;
}

.GridLinkList {
  display: grid;
  grid-template-columns: 1fr 1fr;
  list-style: none;
  padding: 0;
  margin: 0;
}

.FlexLinkList {
  display: flex;
  flex-direction: column;
  max-width: 400px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.LinkCard {
  box-sizing: border-box;
  display: block;
  padding: 0.5rem;
  text-decoration: none;
  color: inherit;

  &:hover {
    background-color: oklch(97% 0 0deg);
  }

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: -1px;
  }
}

.LinkTitle {
  margin: 0 0 4px;
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1rem;
}

.LinkDescription {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: oklch(55.6% 0 0deg);
}

.Arrow {
  display: block;
  width: 12px;
  height: 6px;
  overflow: clip;
  transition: left var(--duration) var(--easing);

  &[data-side="top"] {
    bottom: -6px;
    rotate: 180deg;
  }

  &[data-side="bottom"] {
    top: -6px;
  }

  &::before {
    content: "";
    display: block;
    position: absolute;
    bottom: 0;
    left: 50%;
    box-sizing: border-box;
    width: calc(6px * sqrt(2));
    height: calc(6px * sqrt(2));
    border: 1px solid oklch(14.5% 0 0deg);
    background-color: white;
    transform: translate(-50%, 50%) rotate(45deg);
  }
}
```

When the popup moves to another trigger, the component animates the positioner from its old place with a `translate` animation. It takes the duration and the first easing from the positioner's computed `transition-duration` and `transition-timing-function`, so a CSS transition on the positioner is enough to enable it. Size changes run through `--popup-width`, `--popup-height`, `--positioner-width` and `--positioner-height`.

### Nested submenus

A `<NavigationMenu.Root>` can be nested inside a `<NavigationMenu.Content>` to build a multi level menu. A nested root renders a `<div>` instead of a `<nav>`, and its own portal opens a second popup next to its trigger.

```tsx
<NavigationMenu.Content class="Content">
  <ul class="GridLinkList">
    {/* first level links */}
    <li>
      <NavigationMenu.Root orientation="vertical">
        <NavigationMenu.List>
          <NavigationMenu.Item>
            <NavigationMenu.Trigger class="LinkCard">
              <span class="LinkTitle">Handbook</span>
              <p class="LinkDescription">
                How to use the components effectively.
              </p>
            </NavigationMenu.Trigger>
            <NavigationMenu.Content class="Content">
              <ul class="FlexLinkList">{/* second level links */}</ul>
            </NavigationMenu.Content>
          </NavigationMenu.Item>
        </NavigationMenu.List>

        <NavigationMenu.Portal>
          <NavigationMenu.Positioner
            class="Positioner"
            side="right"
            align="end"
            sideOffset={8}
            alignOffset={-8}
          >
            <NavigationMenu.Popup class="Popup">
              <NavigationMenu.Viewport class="Viewport" />
            </NavigationMenu.Popup>
          </NavigationMenu.Positioner>
        </NavigationMenu.Portal>
      </NavigationMenu.Root>
    </li>
  </ul>
</NavigationMenu.Content>
```

### Nested inline submenus

For second level navigation that stays in the same panel, leave out the nested `<NavigationMenu.Portal>` and render only a `List` and a `Viewport`, with a `defaultValue` so one submenu is shown from the start. Moving the pointer away keeps the shown submenu instead of closing it.

```tsx
import { For } from "solid-js";
import { NavigationMenu } from "@werkright/solid-base-ui/navigation-menu";

const audiences = [
  {
    value: "developers",
    label: "Developers",
    title: "Build product UI without giving up control",
  },
  {
    value: "systems",
    label: "Design Systems",
    title: "Turn shared standards into working components",
  },
];

<NavigationMenu.Item>
  <NavigationMenu.Trigger class="Trigger">Product</NavigationMenu.Trigger>
  <NavigationMenu.Content class="Content">
    <NavigationMenu.Root
      class="SubmenuRoot"
      orientation="vertical"
      defaultValue="developers"
    >
      <div class="SubmenuLayout">
        <NavigationMenu.List class="SubmenuList">
          <For each={audiences}>
            {(menu) => (
              <NavigationMenu.Item value={menu.value}>
                <NavigationMenu.Trigger class="SubmenuTrigger">
                  {menu.label}
                </NavigationMenu.Trigger>
                <NavigationMenu.Content class="SubmenuContent">
                  <h4>{menu.title}</h4>
                </NavigationMenu.Content>
              </NavigationMenu.Item>
            )}
          </For>
        </NavigationMenu.List>
        <NavigationMenu.Viewport class="SubmenuViewport" />
      </div>
    </NavigationMenu.Root>
  </NavigationMenu.Content>
</NavigationMenu.Item>;
```

```css
.SubmenuLayout {
  display: grid;
  grid-template-columns: 12rem 1fr;
  gap: 0.5rem;
}

.SubmenuList {
  display: flex;
  flex-direction: column;
  list-style: none;
  padding: 0;
  margin: 0;
}

.SubmenuTrigger {
  text-align: left;
  border: 0;
  background: transparent;
  padding: 0.5rem;
  font: inherit;

  &[data-popup-open] {
    background-color: oklch(97% 0 0deg);
  }
}

.SubmenuViewport {
  position: relative;
}
```

### Custom links

`<NavigationMenu.Link>` can render the link component of your router through the `render` prop, which keeps client side navigation.

```tsx
import { A } from "@solidjs/router";
import { NavigationMenu } from "@werkright/solid-base-ui/navigation-menu";

function Link(props: NavigationMenu.Link.Props & { href: string }) {
  return (
    <NavigationMenu.Link
      {...props}
      render={(linkProps) => <A {...linkProps} href={props.href} />}
    />
  );
}
```

### Large menus

When the content does not always fit in the viewport, there are two options.

Compress the content. If the layout is flexible, cap the height and let the content shrink.

```css
.Content,
.Popup {
  max-height: var(--available-height);
}
```

Make the content scrollable.

```css
.Content,
.Popup {
  max-height: var(--available-height);
}

.Content {
  overflow-y: auto;
}
```

Native scrollbars are visible while content transitions. The [Scroll Area](./scroll-area.md) component keeps them hidden.

## Keyboard interaction

- Arrow keys move focus between the triggers and links of a list (left and right when horizontal, up and down when vertical). Home and End jump to the first and last one. Focus does not wrap.
- On a top level trigger, ArrowDown (horizontal) or ArrowRight (vertical) opens its content.
- Tab moves from an open trigger into its content as if the popup sat right after the trigger, then on to the next trigger.
- Escape, a press outside, or focus leaving the menu closes it.

## API reference

### Root

Groups all parts of the navigation menu. Renders a `<nav>` element, or a `<div>` element when nested in another navigation menu.

| Prop                 | Type                                                                             | Default        | Description                                                                                                              |
| :------------------- | :------------------------------------------------------------------------------- | :------------- | :----------------------------------------------------------------------------------------------------------------------- |
| defaultValue         | `unknown`                                                                        | `null`         | The value of the item that is initially open. Use `value` for a controlled menu.                                         |
| value                | `unknown`                                                                        | -              | The value of the item that is open. Any value other than `null` or `undefined` opens the menu.                           |
| onValueChange        | `(value: unknown, eventDetails: NavigationMenu.Root.ChangeEventDetails) => void` | -              | Called when the open item changes. `null` means the menu closed. Call `eventDetails.cancel()` to keep the current state. |
| onOpenChangeComplete | `(open: boolean) => void`                                                        | -              | Called after the open or close animations finish.                                                                        |
| actionsRef           | `{ current: NavigationMenu.Root.Actions \| null }`                               | -              | Receives imperative actions. `close()` closes the menu. `unmount()` does nothing.                                        |
| delay                | `number`                                                                         | `50`           | How long to wait before opening on hover, in milliseconds.                                                               |
| closeDelay           | `number`                                                                         | `50`           | How long to wait before closing on hover out, in milliseconds.                                                           |
| orientation          | `'horizontal' \| 'vertical'`                                                     | `'horizontal'` | The orientation of the menu, used for arrow keys and the activation direction.                                           |
| class                | `string \| ((state: NavigationMenu.Root.State) => string \| undefined)`          | -              | Class for the element, or a function of the state.                                                                       |
| style                | `JSX.CSSProperties \| string \| ((state) => ...)`                                | -              | Style for the element, or a function of the state.                                                                       |
| render               | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element`  | -              | Replaces the rendered element.                                                                                           |

| Attribute   | Description                      |
| :---------- | :------------------------------- |
| data-open   | Present when the menu is open.   |
| data-nested | Present when the menu is nested. |

```ts
type RootState = { open: boolean; nested: boolean };

type ChangeEventDetails = {
  reason:
    | "trigger-press"
    | "trigger-hover"
    | "outside-press"
    | "list-navigation"
    | "focus-out"
    | "escape-key"
    | "link-press"
    | "imperative-action"
    | "none";
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  readonly isCanceled: boolean;
  readonly isPropagationAllowed: boolean;
  /** Does nothing here. The popup always stays mounted. */
  preventUnmountOnClose: () => void;
};

type Actions = { close: () => void; unmount: () => void };
```

### List

Contains the navigation menu items. Renders a `<ul>` element.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: NavigationMenu.List.State) => string \| undefined)`         | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute | Description                    |
| :-------- | :----------------------------- |
| data-open | Present when the menu is open. |

### Item

An individual navigation menu item. Renders a `<li>` element.

| Prop   | Type                                                                            | Default | Description                                                                               |
| :----- | :------------------------------------------------------------------------------ | :------ | :---------------------------------------------------------------------------------------- |
| value  | `unknown`                                                                       | -       | A unique value for the item. Generated when omitted. Needed to control the menu by value. |
| class  | `string \| ((state: {}) => string \| undefined)`                                | -       | Class for the element.                                                                    |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element.                                                                    |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                                                            |

### Trigger

Opens the item's content when hovered or pressed. Renders a `<button>` element with `aria-expanded`, plus a visually hidden `<span>` with `aria-owns` pointing at the viewport while the item is open.

| Prop         | Type                                                                            | Default | Description                                                                                                |
| :----------- | :------------------------------------------------------------------------------ | :------ | :--------------------------------------------------------------------------------------------------------- |
| disabled     | `boolean`                                                                       | `false` | Whether the trigger ignores user interaction. A disabled trigger stays focusable with `aria-disabled`.     |
| nativeButton | `boolean`                                                                       | `true`  | Whether the rendered element is a native `<button>`. Set to `false` when `render` returns another element. |
| class        | `string \| ((state: NavigationMenu.Trigger.State) => string \| undefined)`      | -       | Class for the element, or a function of the state.                                                         |
| style        | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state.                                                         |
| render       | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                                                                             |

| Attribute       | Description                               |
| :-------------- | :---------------------------------------- |
| data-popup-open | Present when this trigger's item is open. |
| data-pressed    | Present when this trigger's item is open. |
| data-disabled   | Present when the trigger is disabled.     |

```ts
type TriggerState = { open: boolean; disabled: boolean };
```

### Icon

An icon that shows the trigger opens a menu. Renders a `<span>` element with `aria-hidden="true"`. Without children it renders the character U+25BC (a small down pointing triangle).

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: NavigationMenu.Icon.State) => string \| undefined)`         | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute       | Description                           |
| :-------------- | :------------------------------------ |
| data-popup-open | Present when the icon's item is open. |

### Content

The content of an item. It is moved into the `Viewport` while the item is open or animating. Renders a `<div>` element.

| Prop        | Type                                                                            | Default | Description                                                                                                              |
| :---------- | :------------------------------------------------------------------------------ | :------ | :----------------------------------------------------------------------------------------------------------------------- |
| keepMounted | `boolean`                                                                       | `false` | Whether to keep the content in the DOM, hidden, while the item is closed. Keeps it in server rendered HTML for crawlers. |
| class       | `string \| ((state: NavigationMenu.Content.State) => string \| undefined)`      | -       | Class for the element, or a function of the state.                                                                       |
| style       | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state.                                                                       |
| render      | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                                                                                           |

| Attribute                 | Type                                  | Description                                       |
| :------------------------ | :------------------------------------ | :------------------------------------------------ |
| data-open                 | -                                     | Present when the item is open.                    |
| data-closed               | -                                     | Present when the item is closed.                  |
| data-activation-direction | `'left' \| 'right' \| 'up' \| 'down'` | The direction another trigger was activated from. |
| data-starting-style       | -                                     | Present when the content begins animating in.     |
| data-ending-style         | -                                     | Present when the content is animating out.        |

```ts
type ContentState = {
  open: boolean;
  transitionStatus: "starting" | "ending" | undefined;
  activationDirection: "left" | "right" | "up" | "down" | null;
};
```

### Link

A link in the navigation menu. Renders an `<a>` element, with `aria-current="page"` when `active` is set.

| Prop         | Type                                                                            | Default | Description                                                                  |
| :----------- | :------------------------------------------------------------------------------ | :------ | :--------------------------------------------------------------------------- |
| active       | `boolean`                                                                       | `false` | Whether the link points at the current page.                                 |
| closeOnClick | `boolean`                                                                       | `false` | Whether a click closes the menu. In a nested menu it also closes the parent. |
| class        | `string \| ((state: NavigationMenu.Link.State) => string \| undefined)`         | -       | Class for the element, or a function of the state.                           |
| style        | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state.                           |
| render       | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element, for example with a router link.               |

| Attribute   | Description                                       |
| :---------- | :------------------------------------------------ |
| data-active | Present when the link points at the current page. |

### Portal

A portal element that moves the popup into `document.body`, or into `container`. Renders a `<div>` element with `data-base-ui-portal`. A portal inside another portal's content renders its `<div>` in place, since the top layer already lifts the popup. Nothing in the portal is rendered on the server.

| Prop        | Type                                                                            | Default | Description                                                 |
| :---------- | :------------------------------------------------------------------------------ | :------ | :---------------------------------------------------------- |
| container   | `Element \| ShadowRoot \| (() => Element \| ShadowRoot)`                        | -       | Where to mount the portal instead of `document.body`.       |
| keepMounted | `boolean`                                                                       | `false` | Accepted for compatibility. The popup always stays mounted. |
| children    | `JSX.Element`                                                                   | -       | The backdrop and positioner.                                |
| class       | `string \| ((state: NavigationMenu.Portal.State) => string \| undefined)`       | -       | Class for the element.                                      |
| style       | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element.                                      |
| render      | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                              |

### Backdrop

A backdrop for the popup. Renders a `<div>` element with `role="presentation"`, hidden while the menu is closed.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: NavigationMenu.Backdrop.State) => string \| undefined)`     | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute           | Description                                 |
| :------------------ | :------------------------------------------ |
| data-open           | Present when the menu is open.              |
| data-closed         | Present when the menu is closed.            |
| data-starting-style | Present when the popup begins animating in. |
| data-ending-style   | Present when the popup is animating out.    |

### Positioner

Positions the popup against the trigger of the open item. Renders a `<div>` element with `popover="manual"`, placed in the top layer and positioned with CSS anchor positioning.

| Prop                  | Type                                                                                                      | Default                | Description                                                                                                                                                                                        |
| :-------------------- | :-------------------------------------------------------------------------------------------------------- | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| side                  | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'`                                | `'bottom'`             | Which side of the trigger to place the popup on. May flip to avoid collisions.                                                                                                                     |
| sideOffset            | `number`                                                                                                  | `0`                    | Distance between the trigger and the popup in pixels.                                                                                                                                              |
| align                 | `'start' \| 'center' \| 'end'`                                                                            | `'center'`             | How to align the popup relative to the side.                                                                                                                                                       |
| alignOffset           | `number`                                                                                                  | `0`                    | Additional offset along the alignment axis in pixels.                                                                                                                                              |
| collisionAvoidance    | `{ side?: "flip" \| "shift" \| "none"; align?: "shift" \| "flip" \| "none" } \| "none"`                   |                        | `side` flips to the opposite side (default), shifts along the side axis or does neither. `align` other than `"none"` shifts the popup along the anchor into the boundary. `"none"` turns off both. |
| positionMethod        | `'absolute' \| 'fixed'`                                                                                   | `'absolute'`           | The CSS `position` of the positioner.                                                                                                                                                              |
| anchor                | `unknown`                                                                                                 | -                      | Accepted for compatibility, ignored.                                                                                                                                                               |
| collisionBoundary     | `Element \| Element[] \| { x: number; y: number; width: number; height: number } \| "clipping-ancestors"` | `"clipping-ancestors"` | The area the popup is shifted into, cut to the viewport.                                                                                                                                           |
| collisionPadding      | `number \| { top?: number; right?: number; bottom?: number; left?: number }`                              | `5`                    | Space kept between the popup and the boundary edges, when shifting and before flipping.                                                                                                            |
| sticky                | `boolean`                                                                                                 | `false`                | Keeps the popup in view after its anchor scrolls out of view. Otherwise it leaves with the anchor.                                                                                                 |
| arrowPadding          | `number`                                                                                                  | `5`                    | Minimum distance between the arrow and the popup's edges in pixels.                                                                                                                                |
| disableAnchorTracking | `boolean`                                                                                                 | `false`                | Stops measuring again on scroll and element resize. The browser still moves the popup with its anchor, only the shift and the CSS variables keep their last values.                                |
| class                 | `string \| ((state: NavigationMenu.Positioner.State) => string \| undefined)`                             | -                      | Class for the element, or a function of the state.                                                                                                                                                 |
| style                 | `JSX.CSSProperties \| string \| ((state) => ...)`                                                         | -                      | Style for the element, or a function of the state.                                                                                                                                                 |
| render                | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element`                           | -                      | Replaces the rendered element.                                                                                                                                                                     |

| Attribute          | Type                                                                       | Description                                                                 |
| :----------------- | :------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| data-open          | -                                                                          | Present when the menu is open.                                              |
| data-closed        | -                                                                          | Present when the menu is closed.                                            |
| data-side          | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup actually sits on, measured after flipping.               |
| data-align         | `'start' \| 'center' \| 'end'`                                             | The measured alignment relative to the side.                                |
| data-instant       | -                                                                          | Present while the window resizes, when transitions should be off.           |
| data-anchor-hidden | -                                                                          | Present when the trigger is scrolled out of view or clipped by an ancestor. |

| Variable              | Description                                                         |
| :-------------------- | :------------------------------------------------------------------ |
| `--anchor-width`      | The trigger's width.                                                |
| `--anchor-height`     | The trigger's height.                                               |
| `--available-width`   | The width between the trigger and the edge of the viewport.         |
| `--available-height`  | The height between the trigger and the edge of the viewport.        |
| `--positioner-width`  | The fixed width of the positioner while the popup resizes.          |
| `--positioner-height` | The fixed height of the positioner while the popup resizes.         |
| `--transform-origin`  | The point the popup is anchored to, for animations and transitions. |

```ts
type PositionerState = {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  instant: boolean;
};
```

### Popup

A container for the navigation menu contents. Renders a `<nav>` element.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: NavigationMenu.Popup.State) => string \| undefined)`        | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute           | Type                                                                       | Description                                                                 |
| :------------------ | :------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| data-open           | -                                                                          | Present when the menu is open.                                              |
| data-closed         | -                                                                          | Present when the menu is closed.                                            |
| data-side           | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup sits on.                                                 |
| data-align          | `'start' \| 'center' \| 'end'`                                             | The alignment relative to the side.                                         |
| data-anchor-hidden  | -                                                                          | Present when the trigger is scrolled out of view or clipped by an ancestor. |
| data-starting-style | -                                                                          | Present when the popup begins animating in.                                 |
| data-ending-style   | -                                                                          | Present when the popup is animating out.                                    |

| Variable         | Description                                                                     |
| :--------------- | :------------------------------------------------------------------------------ |
| `--popup-width`  | The fixed width of the popup while it resizes, `auto` once it follows content.  |
| `--popup-height` | The fixed height of the popup while it resizes, `auto` once it follows content. |

```ts
type PopupState = {
  open: boolean;
  transitionStatus: "starting" | "ending" | undefined;
  side: Side;
  align: Align;
  anchorHidden: boolean;
};
```

### Viewport

The clipping container that receives the content of the open item. Renders a `<div>` element.

| Prop   | Type                                                                            | Default | Description                    |
| :----- | :------------------------------------------------------------------------------ | :------ | :----------------------------- |
| class  | `string \| ((state: {}) => string \| undefined)`                                | -       | Class for the element.         |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element.         |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element. |

### Arrow

An element pointing at the trigger of the open item. Renders a `<div>` element with `aria-hidden="true"`. Its `position` and its `left` or `top` offset are set inline.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: NavigationMenu.Arrow.State) => string \| undefined)`        | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute       | Type                                                                       | Description                                                                             |
| :-------------- | :------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------- |
| data-open       | -                                                                          | Present when the menu is open.                                                          |
| data-closed     | -                                                                          | Present when the menu is closed.                                                        |
| data-side       | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup sits on.                                                             |
| data-align      | `'start' \| 'center' \| 'end'`                                             | The alignment relative to the side.                                                     |
| data-uncentered | -                                                                          | Present when `arrowPadding` keeps the arrow from pointing at the center of the trigger. |

## Differences from Base UI

- The positioner is a native `popover="manual"` element in the top layer, anchored to the open trigger through a CSS `anchor-name` and positioned with CSS anchor positioning instead of Floating UI. The browser flips sides through `position-try-fallbacks`, then a measure pass shifts the popup into `collisionBoundary` less `collisionPadding` like Floating UI's `shift` and `limitShift`, and moves the arrow and `--transform-origin` with it. `collisionAvoidance.align` set to `"flip"` shifts like `"shift"` and only swaps start and end when the browser's inline flip fits, `fallbackAxisSide` is not supported, and `disableAnchorTracking` only pauses the measure pass because the browser always tracks the anchor. `anchor` is accepted but has no effect.
- `sideOffset` and `alignOffset` take numbers only. Base UI also accepts a function.
- The slide between triggers is a Web Animations `translate` on the positioner, timed by its computed `transition-duration` and `transition-timing-function`, instead of a transition of `top` and `left`.
- The popup stays mounted while closed, as a hidden popover. `preventUnmountOnClose()` and `actionsRef.current.unmount()` do nothing. The `keepMounted` prop of `Portal` has no effect. Nothing in the portal is rendered on the server.
- `container` takes an element or a function returning one. There is no ref object form.
- `data-pressed` on the trigger is present whenever its item is open, not only after a press.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
