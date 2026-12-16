# Scroll Area

A native scroll container with custom scrollbars.

## Anatomy

Import the component and assemble its parts.

```tsx
import { ScrollArea } from "@werkright/solid-base-ui/scroll-area";

<ScrollArea.Root>
  <ScrollArea.Viewport>
    <ScrollArea.Content />
  </ScrollArea.Viewport>
  <ScrollArea.Scrollbar>
    <ScrollArea.Thumb />
  </ScrollArea.Scrollbar>
  <ScrollArea.Corner />
</ScrollArea.Root>;
```

## Examples

### Gradient scroll fade

The viewport sets the overflow CSS variables. Use them to drive a CSS mask that fades in as the user scrolls away from an edge.

```tsx
import { ScrollArea } from "@werkright/solid-base-ui/scroll-area";
import "./scroll-area.css";

export default function ExampleScrollArea() {
  return (
    <ScrollArea.Root class="ScrollArea">
      <ScrollArea.Viewport class="Viewport">
        <ScrollArea.Content class="Content">
          <p class="Paragraph">
            Vernacular architecture is building done outside any academic tradition, and without
            professional guidance. It is not a particular architectural movement or style, but
            rather a broad category, encompassing a wide range and variety of building types.
          </p>
          <p class="Paragraph">
            This type of architecture usually serves immediate, local needs, is constrained by the
            materials available in its particular region and reflects local traditions and cultural
            practices.
          </p>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar class="Scrollbar">
        <ScrollArea.Thumb class="Thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
```

```css
.ScrollArea {
  box-sizing: border-box;
  width: 24rem;
  height: 12rem;
  max-width: calc(100vw - 8rem);
  background-color: oklch(97% 0 0deg);

  &:has(.Viewport:focus-visible) {
    outline: 2px solid oklch(14.5% 0 0deg);
  }
}

.Viewport {
  --fade-size: 40px;
  height: 100%;
  outline: none;
  mask-image: linear-gradient(
    to bottom,
    transparent 0,
    black min(var(--fade-size), var(--scroll-area-overflow-y-start)),
    black calc(100% - min(var(--fade-size), var(--scroll-area-overflow-y-end, var(--fade-size)))),
    transparent 100%
  );
  mask-repeat: no-repeat;
}

.Content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 0.5rem 1.25rem 0.5rem 0.75rem;
}

.Paragraph {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.375rem;
}

.Scrollbar {
  display: flex;
  justify-content: center;
  width: 1rem;
  margin: 1px;
  background-color: rgb(0 0 0 / 8%);
  opacity: 0;
  transition: opacity 150ms;
  pointer-events: none;

  &[data-scrolling] {
    transition-duration: 0ms;
  }

  &[data-hovering],
  &[data-scrolling] {
    opacity: 1;
    pointer-events: auto;
  }
}

.Thumb {
  width: 100%;
  background-color: oklch(14.5% 0 0deg);
}
```

For SSR, give the end side `var()` call a fallback, as in `var(--scroll-area-overflow-y-end, 40px)`, so the mask shows before the variables are measured.

The overflow variables are registered with `inherits: false`, so nested scroll areas never read their parent's edges. A child of the viewport that needs them opts in with `inherit`.

```css
.Child {
  --scroll-area-overflow-y-start: inherit;
  --scroll-area-overflow-y-end: inherit;
}
```

### Both scrollbars

Use `<ScrollArea.Corner>` to keep the two scrollbars from intersecting.

```tsx
import { For } from "solid-js";
import { ScrollArea } from "@werkright/solid-base-ui/scroll-area";
import "./scroll-area-both.css";

export default function ExampleScrollAreaBoth() {
  const items = Array.from({ length: 100 }, (_, i) => i + 1);
  return (
    <ScrollArea.Root class="ScrollArea">
      <ScrollArea.Viewport class="Viewport">
        <ScrollArea.Content class="Content">
          <ul class="Grid">
            <For each={items}>{(item) => <li class="Item">{item}</li>}</For>
          </ul>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar class="Scrollbar">
        <ScrollArea.Thumb class="Thumb" />
      </ScrollArea.Scrollbar>
      <ScrollArea.Scrollbar class="Scrollbar" orientation="horizontal">
        <ScrollArea.Thumb class="Thumb" />
      </ScrollArea.Scrollbar>
      <ScrollArea.Corner />
    </ScrollArea.Root>
  );
}
```

```css
.ScrollArea {
  box-sizing: border-box;
  width: 20rem;
  height: 20rem;
  max-width: calc(100vw - 8rem);
}

.Viewport {
  box-sizing: border-box;
  height: 100%;
  border: 1px solid oklch(14.5% 0 0deg);

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: -1px;
  }
}

.Content {
  padding: 0.75rem 1.5rem 1.5rem 0.75rem;
}

.Grid {
  display: grid;
  grid-template-columns: repeat(10, 6.25rem);
  grid-template-rows: repeat(10, 6.25rem);
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.Item {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.875rem;
  font-weight: 700;
  background-color: oklch(92.2% 0 0deg);
}

.Scrollbar {
  display: flex;
  position: relative;
  margin: 1px;
  background-color: rgb(0 0 0 / 12%);
  opacity: 0;
  transition: opacity 150ms;
  pointer-events: none;

  &[data-scrolling] {
    transition-duration: 0ms;
  }

  &[data-hovering],
  &[data-scrolling] {
    opacity: 1;
    pointer-events: auto;
  }

  &[data-orientation="vertical"] {
    width: 1rem;
  }

  &[data-orientation="horizontal"] {
    height: 1rem;
  }
}

.Thumb {
  width: 100%;
  background-color: oklch(14.5% 0 0deg);
}
```

### Combining with Tabs

Render `<Tabs.List>` as `<ScrollArea.Viewport>` when the tab list itself needs the overflow values for a mask fade. The scroll state then lands on the same element as the mask.

```tsx
<Tabs.Root defaultValue="overview">
  <ScrollArea.Root>
    <Tabs.List render={(props) => <ScrollArea.Viewport {...props} />}>
      <Tabs.Tab value="overview">Overview</Tabs.Tab>
      <Tabs.Indicator />
    </Tabs.List>
  </ScrollArea.Root>
  <Tabs.Panel value="overview">Overview content</Tabs.Panel>
</Tabs.Root>
```

## API reference

Every part accepts `class`, `style` and `render`. `class` and `style` take a value or a function of the part's state. `render` takes `(props, state) => JSX.Element`, a tag name or a JSX element. They are left out of the tables below.

### Root

Groups all parts of the scroll area. Renders a `<div>` element with `role="presentation"` and `position: relative`.

| Prop                  | Type                                                                              | Default | Description                                                                                                  |
| :-------------------- | :-------------------------------------------------------------------------------- | :------ | :----------------------------------------------------------------------------------------------------------- |
| overflowEdgeThreshold | `number \| Partial<{ xStart: number; xEnd: number; yStart: number; yEnd: number }>` | `0`     | Pixels that must be scrolled past before the overflow edge attributes apply. One number for all edges, or per edge. |

| Data attribute        | Type | Description                                                       |
| :-------------------- | :--- | :---------------------------------------------------------------- |
| data-has-overflow-x   | -    | Present when the content is wider than the viewport.              |
| data-has-overflow-y   | -    | Present when the content is taller than the viewport.             |
| data-overflow-x-start | -    | Present when there is overflow on the horizontal start side.      |
| data-overflow-x-end   | -    | Present when there is overflow on the horizontal end side.        |
| data-overflow-y-start | -    | Present when there is overflow on the vertical start side.        |
| data-overflow-y-end   | -    | Present when there is overflow on the vertical end side.          |
| data-scrolling        | -    | Present while the user scrolls inside the scroll area.            |

| CSS variable                  | Type     | Description                      |
| :---------------------------- | :------- | :------------------------------- |
| `--scroll-area-corner-height` | `number` | The scroll area's corner height. |
| `--scroll-area-corner-width`  | `number` | The scroll area's corner width.  |

```ts
type ScrollAreaRootState = {
  scrolling: boolean;
  hasOverflowX: boolean;
  hasOverflowY: boolean;
  overflowXStart: boolean;
  overflowXEnd: boolean;
  overflowYStart: boolean;
  overflowYEnd: boolean;
  cornerHidden: boolean;
};
```

### Viewport

The actual scrollable container. Renders a `<div>` element with `overflow: scroll` and `scrollbar-width: none`, so native scrolling stays and only the scrollbars are replaced. It is focusable (`tabindex="0"`) while the content overflows. State and data attributes are the same as Root.

| CSS variable                     | Type     | Description                                          |
| :------------------------------- | :------- | :--------------------------------------------------- |
| `--scroll-area-overflow-x-start` | `number` | Distance from the horizontal start edge in pixels.   |
| `--scroll-area-overflow-x-end`   | `number` | Distance from the horizontal end edge in pixels.     |
| `--scroll-area-overflow-y-start` | `number` | Distance from the vertical start edge in pixels.     |
| `--scroll-area-overflow-y-end`   | `number` | Distance from the vertical end edge in pixels.       |

### Content

A container for the content. Renders a `<div>` element with `role="presentation"` and `min-width: fit-content`. It remeasures the area when its size changes. State and data attributes are the same as Root.

### Scrollbar

A vertical or horizontal scrollbar. Renders a `<div>` element with `aria-hidden="true"`, absolutely positioned along the matching edge. Clicking the track jumps to that position, and wheel events over it scroll the viewport.

| Prop        | Type                         | Default      | Description                                                         |
| :---------- | :--------------------------- | :----------- | :------------------------------------------------------------------ |
| orientation | `"vertical" \| "horizontal"` | `"vertical"` | Whether the scrollbar controls vertical or horizontal scroll.       |
| keepMounted | `boolean`                    | `false`      | Keep the element in the DOM when the viewport is not scrollable.    |

| Data attribute        | Type                         | Description                                                    |
| :-------------------- | :--------------------------- | :------------------------------------------------------------- |
| data-orientation      | `"horizontal" \| "vertical"` | Indicates the orientation of the scrollbar.                    |
| data-hovering         | -                            | Present when the pointer is over the scroll area.              |
| data-scrolling        | -                            | Present while the user scrolls along this scrollbar's axis.    |
| data-has-overflow-x   | -                            | Present when the content is wider than the viewport.           |
| data-has-overflow-y   | -                            | Present when the content is taller than the viewport.          |
| data-overflow-x-start | -                            | Present when there is overflow on the horizontal start side.   |
| data-overflow-x-end   | -                            | Present when there is overflow on the horizontal end side.     |
| data-overflow-y-start | -                            | Present when there is overflow on the vertical start side.     |
| data-overflow-y-end   | -                            | Present when there is overflow on the vertical end side.       |

| CSS variable                 | Type     | Description                     |
| :--------------------------- | :------- | :------------------------------ |
| `--scroll-area-thumb-height` | `number` | The scroll area thumb's height. |
| `--scroll-area-thumb-width`  | `number` | The scroll area thumb's width.  |

```ts
type ScrollAreaScrollbarState = ScrollAreaRootState & {
  hovering: boolean;
  scrolling: boolean;
  orientation: "vertical" | "horizontal";
};
```

### Thumb

The draggable part of the scrollbar that shows the current scroll position. Renders a `<div>` element sized by `--scroll-area-thumb-height` or `--scroll-area-thumb-width`.

| Data attribute   | Type                         | Description                                            |
| :--------------- | :--------------------------- | :----------------------------------------------------- |
| data-orientation | `"horizontal" \| "vertical"` | Indicates the orientation of the scrollbar.            |
| data-scrolling   | -                            | Present while the user scrolls along this axis.        |

```ts
type ScrollAreaThumbState = {
  scrolling: boolean;
  orientation: "horizontal" | "vertical";
};
```

### Corner

The small area where the horizontal and vertical scrollbars meet. Renders a `<div>` element with `aria-hidden="true"`, only while both axes overflow. Its state is empty.

## Differences from Base UI

- `render` also accepts a tag name. The JSX element form spreads props onto an already created node, so it only works in the browser. Use the function form when rendering on the server, as in the Tabs example.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
