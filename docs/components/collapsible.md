# Collapsible

A collapsible panel controlled by a button.

## Example

```tsx
import type { JSX } from "@solidjs/web";
import { Collapsible } from "@werkright/solid-base-ui/collapsible";

export default function ExampleCollapsible() {
  return (
    <Collapsible.Root class="collapsible">
      <Collapsible.Trigger class="collapsible-trigger">
        Recovery keys
        <CaretRightIcon class="collapsible-icon" />
      </Collapsible.Trigger>
      <Collapsible.Panel class="collapsible-panel">
        <div class="collapsible-content">
          <div>alien-bean-pasta</div>
          <div>wild-irish-burrito</div>
          <div>horse-battery-staple</div>
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

function CaretRightIcon(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
      style={{ display: "block" }}
      {...props}
    >
      <path d="M6 12V4l4.5 4z" />
    </svg>
  );
}
```

```css
.collapsible {
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 12rem;
  min-height: 9rem;
  color: light-dark(oklch(14.5% 0 0deg), white);
}

.collapsible-trigger {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  height: 2rem;
  padding: 0 0.5rem 0 0.75rem;
  margin: 0;
  border: 1px solid currentColor;
  border-radius: 0;
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
}

@media (hover: hover) {
  .collapsible-trigger:hover:not([data-disabled]) {
    background-color: light-dark(oklch(97% 0 0deg), oklch(26.9% 0 0deg));
  }
}

.collapsible-trigger:active:not([data-disabled]) {
  background-color: light-dark(oklch(92.2% 0 0deg), oklch(37.1% 0 0deg));
}

.collapsible-trigger:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -1px;
}

.collapsible-trigger[data-disabled] {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.collapsible-icon {
  transition: transform 100ms ease-out;
}

.collapsible-trigger[data-panel-open] .collapsible-icon {
  transform: rotate(90deg);
}

.collapsible-panel {
  display: flex;
  flex-direction: column;
  justify-content: end;
  height: var(--collapsible-panel-height);
  overflow: hidden;
  font-size: 0.875rem;
  line-height: 1.25rem;
  transition: height 150ms ease-out;
}

.collapsible-panel[hidden]:not([hidden="until-found"]) {
  display: none;
}

.collapsible-panel[data-starting-style],
.collapsible-panel[data-ending-style] {
  height: 0;
}

.collapsible-content {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.5rem 0.875rem;
}
```

## Anatomy

Import the component and assemble its parts.

```tsx
import { Collapsible } from "@werkright/solid-base-ui/collapsible";

<Collapsible.Root>
  <Collapsible.Trigger />
  <Collapsible.Panel />
</Collapsible.Root>;
```

## Examples

### Controlled

```tsx
import { createSignal } from "solid-js";

const [open, setOpen] = createSignal(false);

<Collapsible.Root open={open()} onOpenChange={(next) => setOpen(next)}>
  <Collapsible.Trigger>Details</Collapsible.Trigger>
  <Collapsible.Panel>More information.</Collapsible.Panel>
</Collapsible.Root>;
```

### Hidden until found

The `hiddenUntilFound` prop hides the closed panel with [`hidden="until-found"`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/hidden). Find in page (Ctrl+F, or Cmd+F on macOS) can then search its contents and open the panel when it finds a match. The closed panel stays mounted in the DOM, which also makes its contents indexable by search engines.

```tsx
<Collapsible.Root>
  <Collapsible.Trigger>Shipping details</Collapsible.Trigger>
  <Collapsible.Panel hiddenUntilFound>
    Standard shipping takes 3 to 5 business days.
  </Collapsible.Panel>
</Collapsible.Root>
```

See the [Accordion](./accordion.md#hidden-until-found) page for a longer example.

## API reference

Every part also accepts the attributes of the element it renders. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Root

Groups all parts of the collapsible. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| defaultOpen | `boolean` | `false` | Whether the panel is initially open. Use for an uncontrolled collapsible. |
| open | `boolean` | | Whether the panel is open. Use for a controlled collapsible. |
| onOpenChange | `(open: boolean, eventDetails: Collapsible.Root.ChangeEventDetails) => void` | | Called when the panel opens or closes. Calling `eventDetails.cancel()` keeps it as it is. |
| disabled | `boolean` | `false` | Whether the component ignores user interaction. |
| class | `string \| ((state: Collapsible.Root.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Collapsible.Root.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Collapsible.Root.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-open | Present when the collapsible is open. |
| data-closed | Present when the collapsible is closed. |
| data-disabled | Present when the collapsible is disabled. |
| data-starting-style | Present when the panel begins animating in. |
| data-ending-style | Present when the panel is animating out. |

```ts
type CollapsibleRootState = {
  open: boolean;
  disabled: boolean;
  transitionStatus: "starting" | "ending" | undefined;
};

type CollapsibleRootChangeEventDetails = {
  reason: "trigger-press" | "none";
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  isCanceled: boolean;
  isPropagationAllowed: boolean;
};
```

The reason is `"none"` when find in page opens a `hiddenUntilFound` panel.

### Trigger

A button that opens and closes the panel. Renders a `<button>` element with `aria-expanded` and `aria-controls`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| nativeButton | `boolean` | `true` | Whether the rendered element is a native `<button>`. Set to `false` when `render` returns another element, so the part adds `role="button"` and keyboard activation. |
| disabled | `boolean` | root value | Whether the trigger ignores user interaction. |
| class | `string \| ((state: Collapsible.Trigger.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Collapsible.Trigger.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Collapsible.Trigger.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-panel-open | Present when the panel is open. |
| data-disabled | Present when the trigger is disabled. |
| data-starting-style | Present when the panel begins animating in. |
| data-ending-style | Present when the panel is animating out. |

`Collapsible.Trigger.State` is the root state.

### Panel

A panel with the collapsible contents. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| hiddenUntilFound | `boolean` | `false` | Hides the closed panel with `hidden="until-found"` so find in page can open it. Overrides `keepMounted`. |
| keepMounted | `boolean` | `false` | Whether the panel stays in the DOM while closed. Ignored when `hiddenUntilFound` is used. |
| class | `string \| ((state: Collapsible.Panel.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Collapsible.Panel.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Collapsible.Panel.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-open | Present when the panel is open. |
| data-closed | Present when the panel is closed. |
| data-disabled | Present when the collapsible is disabled. |
| data-starting-style | Present when the panel begins animating in. |
| data-ending-style | Present when the panel is animating out. |

| CSS variable | Description |
| :--- | :--- |
| `--collapsible-panel-height` | The panel's height in pixels while it animates, `auto` otherwise. |
| `--collapsible-panel-width` | The panel's width in pixels while it animates, `auto` otherwise. |

`Collapsible.Panel.State` is the root state. A panel that is open on first render skips its CSS animation until it has been closed once.

## Differences from Base UI

- `class` replaces `className`.
- `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- `hidden="until-found"` has no fallback for browsers without support, since the package targets current browsers only.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
