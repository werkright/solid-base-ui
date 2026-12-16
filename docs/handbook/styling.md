# Styling

How to style the components with your preferred styling approach.

The components are unstyled, ship no CSS and work with Tailwind, CSS Modules, plain CSS or any other approach. You keep full control of your styling layer.

## Style hooks

### CSS classes

Every part that renders an HTML element accepts a `class` prop.

```tsx
<Switch.Thumb class="switch-thumb" />
```

`class` also accepts a function that receives the part's state.

```tsx
<Switch.Thumb class={(state) => (state.checked ? "checked" : "unchecked")} />
```

Solid's own class forms work too. A string, an object of class names to booleans, or an array of both are all valid, and the state function may return any of them.

```tsx
<Switch.Thumb class={["switch-thumb", { "is-large": large() }]} />
```

### Data attributes

Parts render data attributes for their states. For example, [Switch](../components/switch.md) renders `data-checked` and `data-unchecked`, among others.

```css
.switch-thumb[data-checked] {
  background-color: green;
}
```

With Tailwind 4 the same attributes work as variants, such as `data-checked:bg-green-600`.

### CSS variables

Some parts set CSS variables, usually numbers you need for sizing or transforms. A Positioner sets `--available-height`, `--available-width`, `--anchor-width`, `--anchor-height`, `--positioner-width`, `--positioner-height` and `--transform-origin`, measured after the browser placed it.

```css
.popup {
  max-height: var(--available-height);
  transform-origin: var(--transform-origin);
}
```

Each component page lists its data attributes and CSS variables in its API reference.

### Style prop

Parts accept a `style` prop. Solid styles use CSS property names in kebab case, as an object or a string.

```tsx
<Switch.Thumb style={{ height: "100px" }} />
```

`style` also accepts a function of the part's state.

```tsx
<Switch.Thumb style={(state) => ({ color: state.checked ? "red" : "blue" })} />
```

## Tailwind CSS

Put Tailwind classes on each part with `class`.

```tsx
import { Menu } from "@werkright/solid-base-ui/menu";

const item =
  "flex cursor-default py-2 pr-8 pl-4 text-sm leading-4 outline-hidden select-none data-highlighted:bg-neutral-950 data-highlighted:text-white dark:data-highlighted:bg-white dark:data-highlighted:text-neutral-950";

export default function ExampleMenu() {
  return (
    <Menu.Root>
      <Menu.Trigger class="flex h-8 items-center justify-center rounded-md border border-neutral-950 bg-white px-3 text-sm text-neutral-950 select-none hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-neutral-950 data-pressed:bg-neutral-100 dark:border-white dark:bg-neutral-950 dark:text-white dark:hover:bg-neutral-800 dark:data-pressed:bg-neutral-800">
        Song
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner class="outline-hidden" sideOffset={8}>
          <Menu.Popup class="origin-(--transform-origin) border border-neutral-950 bg-white py-1 text-neutral-950 outline-hidden transition data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 dark:border-white dark:bg-neutral-950 dark:text-white">
            <Menu.Item class={item}>Add to Library</Menu.Item>
            <Menu.Item class={item}>Add to Playlist</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
```

There is no class merging inside the library. When you build wrappers on top of the parts, keep two classes for the same CSS property from meeting on one element, or add `tailwind-merge` yourself.

## CSS Modules

Put module classes on each part with `class`, then style them in the module file.

```tsx
import { Menu } from "@werkright/solid-base-ui/menu";
import styles from "./menu.module.css";

export default function ExampleMenu() {
  return (
    <Menu.Root>
      <Menu.Trigger class={styles.Button}>Song</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner class={styles.Positioner} sideOffset={8}>
          <Menu.Popup class={styles.Popup}>
            <Menu.Item class={styles.Item}>Add to Library</Menu.Item>
            <Menu.Item class={styles.Item}>Add to Playlist</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
```

```css
.Popup {
  max-height: var(--available-height);
  transform-origin: var(--transform-origin);
}

.Item[data-highlighted] {
  outline: 1px solid currentColor;
}
```

## Plain CSS

Global class names in a plain stylesheet work the same way. Attribute selectors on the data attributes keep state styling in CSS, with no state read in JSX.

## Differences from Base UI

- The prop is `class`, not `className`. It accepts Solid's string, object and array forms, and a function of state that returns any of them.
- `style` objects use kebab case CSS property names (`"max-height"`), as everywhere in Solid.
- Base UI exports enums of data attribute and CSS variable names (such as `MenuItemDataAttributes`) for CSS in JS libraries. These enums are not exported here. Use the attribute and variable names from each component page.
- Base UI's CSS in JS section uses `@emotion/styled`, which targets React. It is not covered here.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
