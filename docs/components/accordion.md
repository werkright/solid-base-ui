# Accordion

A set of collapsible panels with headings.

## Example

```tsx
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import { Accordion } from "@werkright/solid-base-ui/accordion";

const items = [
  {
    question: "What is solid-base-ui?",
    answer: "A library of unstyled Solid components for design systems and web apps.",
  },
  {
    question: "How do I get started?",
    answer: "Install the package and import the parts you need from their own entry point.",
  },
  {
    question: "Can I use it for my project?",
    answer: "Yes. It is free and open source under the MIT license.",
  },
];

export default function ExampleAccordion() {
  return (
    <Accordion.Root class="accordion">
      <For each={items}>
        {(item) => (
          <Accordion.Item class="accordion-item">
            <Accordion.Header class="accordion-header">
              <Accordion.Trigger class="accordion-trigger">
                {item.question}
                <PlusIcon class="accordion-icon" />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel class="accordion-panel">
              <div class="accordion-content">{item.answer}</div>
            </Accordion.Panel>
          </Accordion.Item>
        )}
      </For>
    </Accordion.Root>
  );
}

function PlusIcon(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-linecap="square"
      stroke-linejoin="round"
      style={{ display: "block" }}
      {...props}
    >
      <path d="M1.5 8h13M8 14.5v-13" />
    </svg>
  );
}
```

```css
.accordion {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 20rem;
  border: 1px solid currentColor;
  color: light-dark(oklch(14.5% 0 0deg), white);
}

.accordion-item + .accordion-item {
  border-top: 1px solid currentColor;
}

.accordion-header {
  margin: 0;
}

.accordion-trigger {
  box-sizing: border-box;
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.5rem 0.75rem;
  margin: 0;
  border: none;
  background-color: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  line-height: 1.25rem;
  text-align: left;
  user-select: none;
}

@media (hover: hover) {
  .accordion-trigger:hover:not([data-disabled]) {
    background-color: light-dark(oklch(97% 0 0deg), oklch(26.9% 0 0deg));
  }
}

.accordion-trigger:focus-visible {
  position: relative;
  z-index: 1;
  outline: 2px solid currentColor;
}

.accordion-icon {
  transition: transform 100ms ease-out;
}

.accordion-trigger[data-panel-open] > .accordion-icon {
  transform: rotate(45deg);
}

.accordion-panel {
  box-sizing: border-box;
  height: var(--accordion-panel-height);
  overflow: hidden;
  font-size: 0.875rem;
  line-height: 1.25rem;
  transition: height 150ms ease-out;
}

.accordion-panel[data-starting-style],
.accordion-panel[data-ending-style] {
  height: 0;
}

.accordion-content {
  padding: 0.5rem 0.75rem;
}
```

## Anatomy

Import the component and assemble its parts.

```tsx
import { Accordion } from "@werkright/solid-base-ui/accordion";

<Accordion.Root>
  <Accordion.Item>
    <Accordion.Header>
      <Accordion.Trigger />
    </Accordion.Header>
    <Accordion.Panel />
  </Accordion.Item>
</Accordion.Root>;
```

## Examples

### Open multiple panels

Set `multiple` on the root to let more than one panel be open at the same time.

```tsx
<Accordion.Root class="accordion" multiple>
  {/* items as in the example above */}
</Accordion.Root>
```

### Controlled

Pass `value` and `onValueChange` to own the open items. Each item is identified by its `value` prop.

```tsx
import { createSignal } from "solid-js";

const [value, setValue] = createSignal<unknown[]>(["shipping"]);

<Accordion.Root value={value()} onValueChange={(next) => setValue(next)}>
  <Accordion.Item value="shipping">{/* ... */}</Accordion.Item>
  <Accordion.Item value="returns">{/* ... */}</Accordion.Item>
</Accordion.Root>;
```

### Hidden until found

The `hiddenUntilFound` prop hides closed panels with [`hidden="until-found"`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/hidden). The browser can then search their contents and open the matching panel. Set it on each `Accordion.Panel`, or once on `Accordion.Root` for all panels.

Press Ctrl+F (Cmd+F on macOS) and search for "restocking". The browser opens the closed panel that contains the match. Closed panels stay mounted in the DOM, which also makes their contents indexable by search engines.

```tsx
<Accordion.Root class="accordion" hiddenUntilFound>
  <Accordion.Item class="accordion-item">
    <Accordion.Header class="accordion-header">
      <Accordion.Trigger class="accordion-trigger">
        How long does shipping take?
        <PlusIcon class="accordion-icon" />
      </Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel class="accordion-panel">
      <div class="accordion-content">
        Standard shipping takes 3 to 5 business days. Express delivery arrives in 1 to 2 business days.
      </div>
    </Accordion.Panel>
  </Accordion.Item>
  <Accordion.Item class="accordion-item">
    <Accordion.Header class="accordion-header">
      <Accordion.Trigger class="accordion-trigger">
        What is your return policy?
        <PlusIcon class="accordion-icon" />
      </Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel class="accordion-panel">
      <div class="accordion-content">
        Unused items can be returned within 30 days. A restocking fee applies to opened electronics.
      </div>
    </Accordion.Panel>
  </Accordion.Item>
</Accordion.Root>
```

## API reference

Every part also accepts the attributes of the element it renders. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Root

Groups all parts of the accordion. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| defaultValue | `unknown[]` | `[]` | The values of the items that are initially open. Use for an uncontrolled accordion. |
| value | `unknown[]` | | The values of the items that are open. Use for a controlled accordion. |
| onValueChange | `(value: unknown[], eventDetails: Accordion.Root.ChangeEventDetails) => void` | | Called when an item opens or closes, with the new value. |
| multiple | `boolean` | `false` | Whether multiple items can be open at the same time. |
| disabled | `boolean` | `false` | Whether the component ignores user interaction. |
| hiddenUntilFound | `boolean` | `false` | Hides closed panels with `hidden="until-found"` so find in page can open them. Overrides `keepMounted`. |
| keepMounted | `boolean` | `false` | Whether closed panels stay in the DOM. Ignored when `hiddenUntilFound` is used. |
| orientation | `"horizontal" \| "vertical"` | `"vertical"` | Deprecated. Only sets `data-orientation` and the state field. |
| loopFocus | `boolean` | | Deprecated. Has no effect since arrow key focus between triggers was removed. |
| class | `string \| ((state: Accordion.Root.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Accordion.Root.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Accordion.Root.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-orientation | The orientation of the accordion. |
| data-disabled | Present when the accordion is disabled. |

```ts
type AccordionRootState = {
  value: unknown[];
  disabled: boolean;
  orientation: "horizontal" | "vertical";
};

type AccordionRootChangeEventDetails = {
  reason: "trigger-press" | "none";
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  isCanceled: boolean;
  isPropagationAllowed: boolean;
};
```

Calling `eventDetails.cancel()` inside `onValueChange` keeps the current value.

### Item

Groups an accordion header with the corresponding panel. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| value | `unknown` | generated id | A unique value that identifies this item. Set it when the accordion is controlled. |
| onOpenChange | `(open: boolean, eventDetails: Accordion.Item.ChangeEventDetails) => void` | | Called when the panel opens or closes. Calling `eventDetails.cancel()` keeps it as it is. |
| disabled | `boolean` | `false` | Whether the item ignores user interaction. |
| class | `string \| ((state: Accordion.Item.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Accordion.Item.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Accordion.Item.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-open | Present when the item is open. |
| data-closed | Present when the item is closed. |
| data-disabled | Present when the item is disabled. |
| data-index | The index of the item in document order. |
| data-orientation | The orientation of the accordion. |
| data-hidden | Present when the panel is closed and unmounted or hidden. |

```ts
type AccordionItemState = {
  value: unknown[];
  disabled: boolean;
  orientation: "horizontal" | "vertical";
  open: boolean;
  hidden: boolean;
  index: number;
};
```

### Header

A heading that labels the corresponding panel. Renders an `<h3>` element. Accepts `class`, `style` and `render` with `Accordion.Header.State` (the item state) and carries the same data attributes as the item.

### Trigger

A button that opens and closes the corresponding panel. Renders a `<button>` element with `aria-expanded` and `aria-controls`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| nativeButton | `boolean` | `true` | Whether the rendered element is a native `<button>`. Set to `false` when `render` returns another element, so the part adds `role="button"` and keyboard activation. |
| disabled | `boolean` | `false` | Whether the trigger ignores user interaction. The item and root `disabled` props also apply. |
| class | `string \| ((state: Accordion.Trigger.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Accordion.Trigger.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Accordion.Trigger.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-panel-open | Present when the panel is open. |
| data-disabled | Present when the item is disabled. |
| data-index | The index of the item. |
| data-orientation | The orientation of the accordion. |
| data-hidden | Present when the panel is hidden. |

`Accordion.Trigger.State` is the item state.

### Panel

A collapsible panel with the item contents. Renders a `<div>` element with `role="region"`, labelled by the trigger.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| hiddenUntilFound | `boolean` | root value | Hides the closed panel with `hidden="until-found"` so find in page can open it. Overrides `keepMounted`. |
| keepMounted | `boolean` | root value | Whether the panel stays in the DOM while closed. Ignored when `hiddenUntilFound` is used. |
| class | `string \| ((state: Accordion.Panel.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Accordion.Panel.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Accordion.Panel.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-open | Present when the panel is open. |
| data-closed | Present when the panel is closed. |
| data-disabled | Present when the item is disabled. |
| data-index | The index of the item. |
| data-orientation | The orientation of the accordion. |
| data-hidden | Present when the panel is hidden. |
| data-starting-style | Present when the panel begins animating in. |
| data-ending-style | Present when the panel is animating out. |

| CSS variable | Description |
| :--- | :--- |
| `--accordion-panel-height` | The panel's height in pixels while it animates, `auto` otherwise. |
| `--accordion-panel-width` | The panel's width in pixels while it animates, `auto` otherwise. |

```ts
type AccordionPanelState = AccordionItemState & {
  transitionStatus: "starting" | "ending" | undefined;
};
```

A panel that is open on first render skips its CSS animation until it has been closed once.

## Differences from Base UI

- `class` replaces `className`.
- `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- Values are typed `unknown[]` instead of a generic `Value[]`.
- `hidden="until-found"` has no fallback for browsers without support, since the package targets current browsers only.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
