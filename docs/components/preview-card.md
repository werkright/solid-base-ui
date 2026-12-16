# Preview Card

A link that shows a preview of its destination without interrupting keyboard or screen reader navigation.

## Usage guidelines

- **Protect the current context of screen reader users.** Exposing every preview to screen readers would force users through its contents before they could continue through the page. Keep the link as the only accessible interface and put all previewed information on the destination page.
- **Keep popup content supplementary.** Do not put unique or essential information in the popup unless it is also on the linked page. Preview card content is not reachable by touch, keyboard or screen reader. It is a visual enhancement for sighted mouse and keyboard users only.

## Anatomy

Import the component and assemble its parts.

```tsx
import { PreviewCard } from "@werkright/solid-base-ui/preview-card";

<PreviewCard.Root>
  <PreviewCard.Trigger />
  <PreviewCard.Portal>
    <PreviewCard.Backdrop />
    <PreviewCard.Positioner>
      <PreviewCard.Popup>
        <PreviewCard.Arrow />
        <PreviewCard.Viewport />
      </PreviewCard.Popup>
    </PreviewCard.Positioner>
  </PreviewCard.Portal>
</PreviewCard.Root>;
```

## Examples

### Link preview

```tsx
import { PreviewCard } from "@werkright/solid-base-ui/preview-card";

export default function ExamplePreviewCard() {
  return (
    <PreviewCard.Root>
      <p class="Paragraph">
        The principles of good{" "}
        <PreviewCard.Trigger
          class="Link"
          href="https://en.wikipedia.org/wiki/Typography"
        >
          typography
        </PreviewCard.Trigger>{" "}
        remain in the digital age.
      </p>

      <PreviewCard.Portal>
        <PreviewCard.Positioner sideOffset={8}>
          <PreviewCard.Popup class="Popup">
            <PreviewCard.Arrow class="Arrow" />
            <div class="PopupContent">
              <img
                width="224"
                height="150"
                class="Image"
                src="https://images.unsplash.com/photo-1619615391095-dfa29e1672ef?q=80&w=448&h=300"
                alt="Station Hofplein signage in Rotterdam, Netherlands"
              />
              <p class="Summary">
                <strong>Typography</strong> is the art and science of arranging
                type to make written language clear, visually appealing, and
                effective in communication.
              </p>
            </div>
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}
```

```css
.Paragraph {
  margin: 0;
  font-size: 1rem;
  line-height: 1.5rem;
  color: oklch(14.5% 0 0deg);
  text-wrap: balance;
}

.Link {
  outline: 0;
  color: oklch(14.5% 0 0deg);
  text-decoration-line: underline;
  text-decoration-thickness: 1px;
  text-decoration-color: color-mix(
    in oklab,
    oklch(14.5% 0 0deg),
    transparent 40%
  );
  text-underline-offset: 2px;

  &:hover,
  &[data-popup-open] {
    text-decoration-color: oklch(14.5% 0 0deg);
  }

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    text-decoration-line: none;
  }
}

.Popup {
  box-sizing: border-box;
  position: relative;
  width: var(--popup-width, auto);
  height: var(--popup-height, auto);
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  color: oklch(14.5% 0 0deg);
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
  transform-origin: var(--transform-origin);
  transition:
    transform 100ms ease-out,
    opacity 100ms ease-out;

  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
    transform: scale(0.98);
  }
}

.Arrow {
  display: block;
  width: 12px;
  height: 6px;
  overflow: clip;

  &[data-side="top"] {
    bottom: -6px;
    rotate: 180deg;
  }

  &[data-side="bottom"] {
    top: -6px;
  }

  &[data-side="left"] {
    right: -9px;
    rotate: 90deg;
  }

  &[data-side="right"] {
    left: -9px;
    rotate: -90deg;
  }

  &::before {
    content: "";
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

.PopupContent {
  box-sizing: border-box;
  width: min-content;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.5rem;
}

.Image {
  display: block;
  max-width: none;
}

.Summary {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
}
```

The arrow gets `position: absolute` and its `left` or `top` offset from the component, so the CSS only sets its size and rotation.

### Detached triggers

A preview card can be controlled by a trigger inside or outside `<PreviewCard.Root>`. For simple cases, place `<PreviewCard.Trigger>` inside the root as in the example above.

When the content cannot live next to its trigger, use a detached trigger. Place `<PreviewCard.Trigger>` outside `<PreviewCard.Root>` and link both with a handle from `PreviewCard.createHandle()`.

The handle's methods, such as `open()` and `close()`, need a mounted `<PreviewCard.Root>` that uses the same handle. Calls made while no root is attached are ignored. They are not replayed later, and no open state carries over from a previous mount.

```tsx
const demoPreviewCard = PreviewCard.createHandle();

<PreviewCard.Trigger handle={demoPreviewCard} href="#">
  Link
</PreviewCard.Trigger>

<PreviewCard.Root handle={demoPreviewCard}>
  {/* Portal, Positioner, Popup */}
</PreviewCard.Root>
```

### Multiple triggers

One preview card can be opened by several triggers. Either give several detached triggers the same handle, or place several `<PreviewCard.Trigger>` parts inside one `<PreviewCard.Root>`.

```tsx
<PreviewCard.Root>
  <PreviewCard.Trigger href="#">Trigger 1</PreviewCard.Trigger>
  <PreviewCard.Trigger href="#">Trigger 2</PreviewCard.Trigger>
  {/* Portal, Positioner, Popup */}
</PreviewCard.Root>
```

The card can show different content per trigger. Pass a `payload` to each trigger and give `<PreviewCard.Root>` a function as its child. The function receives an object whose `payload` property holds the active trigger's payload. Read `state.payload` inside JSX and do not destructure it, or the content will not update when another trigger opens the card.

The payload type comes from the type argument of `createHandle()`.

```tsx
const demoPreviewCard = PreviewCard.createHandle<{ title: string }>();

<PreviewCard.Trigger handle={demoPreviewCard} payload={{ title: "Trigger 1" }} href="#">
  Trigger 1
</PreviewCard.Trigger>

<PreviewCard.Trigger handle={demoPreviewCard} payload={{ title: "Trigger 2" }} href="#">
  Trigger 2
</PreviewCard.Trigger>

<PreviewCard.Root handle={demoPreviewCard}>
  {(state) => (
    <PreviewCard.Portal>
      <PreviewCard.Positioner sideOffset={8}>
        <PreviewCard.Popup class="Popup">
          <Show when={state.payload}>
            {(payload) => <span>Preview card opened by {payload().title}</span>}
          </Show>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  )}
</PreviewCard.Root>
```

### Controlled mode with multiple triggers

Control the open state with the `open` and `onOpenChange` props on `<PreviewCard.Root>`. With several triggers, also control which trigger is active through the `triggerId` prop on the root and the `id` prop on each trigger.

There is no separate `onTriggerIdChange` prop. The second argument of `onOpenChange` carries the `trigger` element that caused the change.

```tsx
import { createSignal } from "solid-js";
import { PreviewCard } from "@werkright/solid-base-ui/preview-card";

const demoPreviewCard = PreviewCard.createHandle();

export default function ControlledPreviewCard() {
  const [open, setOpen] = createSignal(false);
  const [triggerId, setTriggerId] = createSignal<string | null>(null);

  return (
    <div class="Container">
      <p class="Paragraph">
        Read about{" "}
        <PreviewCard.Trigger
          class="Link"
          handle={demoPreviewCard}
          id="trigger-1"
          href="#"
        >
          typography
        </PreviewCard.Trigger>{" "}
        and{" "}
        <PreviewCard.Trigger
          class="Link"
          handle={demoPreviewCard}
          id="trigger-2"
          href="#"
        >
          color
        </PreviewCard.Trigger>
        .
      </p>

      <button
        type="button"
        class="Button"
        onClick={() => {
          setTriggerId("trigger-2");
          setOpen(true);
        }}
      >
        Open programmatically
      </button>

      <PreviewCard.Root
        handle={demoPreviewCard}
        open={open()}
        triggerId={triggerId()}
        onOpenChange={(isOpen, details) => {
          setOpen(isOpen);
          setTriggerId(details.trigger?.id ?? null);
        }}
      >
        <PreviewCard.Portal>
          <PreviewCard.Positioner sideOffset={8}>
            <PreviewCard.Popup class="Popup">
              <PreviewCard.Arrow class="Arrow" />
              <p class="Summary">Opened by {triggerId()}</p>
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>
    </div>
  );
}
```

### Animating the preview card

A preview card shared by several triggers can animate its size and content as it moves between them. This works the same as in [Popover](./popover.md#animating-the-popover).

To animate the size, transition `width` and `height` of the popup and bind them to `--popup-width` and `--popup-height`. Set the positioner's `width` and `height` to `--positioner-width` and `--positioner-height`.

To animate the content, wrap it in `<PreviewCard.Viewport>`. The viewport carries `data-activation-direction` (for example `right down`) and wraps the content in a `data-current` child, plus a `data-previous` child with a copy of the outgoing content during the switch.

```tsx
const demoPreviewCard = PreviewCard.createHandle<string>();

<PreviewCard.Root handle={demoPreviewCard}>
  {(state) => (
    <PreviewCard.Portal>
      <PreviewCard.Positioner sideOffset={8} class="Positioner">
        <PreviewCard.Popup class="Popup">
          <PreviewCard.Arrow class="Arrow" />
          <PreviewCard.Viewport class="Viewport">
            <p class="Summary">{state.payload}</p>
          </PreviewCard.Viewport>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  )}
</PreviewCard.Root>;
```

```css
.Positioner {
  width: var(--positioner-width);
  height: var(--positioner-height);
  max-width: var(--available-width);
}

.Viewport {
  position: relative;
  overflow: clip;
  width: 100%;
  height: 100%;
  padding: 0.5rem;
  box-sizing: border-box;

  [data-previous],
  [data-current] {
    width: calc(var(--popup-width) - 1rem);
    translate: 0;
    opacity: 1;
    transition:
      translate 350ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 175ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  &[data-activation-direction~="right"] [data-current][data-starting-style],
  &[data-activation-direction~="left"] [data-previous][data-ending-style] {
    translate: 50% 0;
    opacity: 0;
  }

  &[data-activation-direction~="left"] [data-current][data-starting-style],
  &[data-activation-direction~="right"] [data-previous][data-ending-style] {
    translate: -50% 0;
    opacity: 0;
  }
}
```

## API reference

### Root

Groups all parts of the preview card. Renders no element.

| Prop                 | Type                                                                         | Default | Description                                                                                                                 |
| :------------------- | :--------------------------------------------------------------------------- | :------ | :-------------------------------------------------------------------------------------------------------------------------- |
| defaultOpen          | `boolean`                                                                    | `false` | Whether the preview card is initially open. Use `open` for a controlled preview card.                                       |
| open                 | `boolean`                                                                    | -       | Whether the preview card is currently open.                                                                                 |
| onOpenChange         | `(open: boolean, eventDetails: PreviewCard.Root.ChangeEventDetails) => void` | -       | Called when the preview card opens or closes. Call `eventDetails.cancel()` to keep the current state.                       |
| onOpenChangeComplete | `(open: boolean) => void`                                                    | -       | Called after the open or close animations finish.                                                                           |
| actionsRef           | `{ current: PreviewCard.Root.Actions \| null }`                              | -       | Receives imperative actions. `close()` closes the card. `unmount()` ends a closing phase held by `preventUnmountOnClose()`. |
| defaultTriggerId     | `string \| null`                                                             | -       | ID of the trigger the card is initially associated with. Use with `defaultOpen`.                                            |
| triggerId            | `string \| null`                                                             | -       | ID of the active trigger. Use with `open` for a controlled card.                                                            |
| handle               | `PreviewCard.Handle<Payload>`                                                | -       | Links the root with detached triggers and allows imperative control.                                                        |
| children             | `JSX.Element \| ((state: { payload: Payload \| undefined }) => JSX.Element)` | -       | The card content, or a function that receives the active trigger's payload.                                                 |

#### Root.ChangeEventDetails

```ts
type ChangeEventDetails = {
  reason: PreviewCard.Root.ChangeEventReason;
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  readonly isCanceled: boolean;
  readonly isPropagationAllowed: boolean;
  /** Keeps the closing popup visible until `actionsRef.current.unmount()` runs. */
  preventUnmountOnClose: () => void;
};
```

The reasons a preview card emits are `'trigger-hover'`, `'trigger-focus'`, `'outside-press'`, `'escape-key'`, `'imperative-action'` and `'none'`.

#### Root.Actions

```ts
type Actions = { close: () => void; unmount: () => void };
```

### Trigger

A link that opens the preview card on hover, or on keyboard focus after the same delay. Renders an `<a>` element.

| Prop       | Type                                                                                                       | Default | Description                                                                              |
| :--------- | :--------------------------------------------------------------------------------------------------------- | :------ | :--------------------------------------------------------------------------------------- |
| handle     | `PreviewCard.Handle<Payload>`                                                                              | -       | Links a detached trigger with a preview card.                                            |
| payload    | `Payload`                                                                                                  | -       | A value passed to the card when this trigger opens it.                                   |
| id         | `string`                                                                                                   | -       | ID of the trigger. Also used to match the root's `triggerId`.                            |
| delay      | `number`                                                                                                   | `600`   | How long to wait before the card opens, in milliseconds.                                 |
| closeDelay | `number`                                                                                                   | `300`   | How long to wait before the card closes, in milliseconds.                                |
| class      | `string \| ((state: PreviewCard.Trigger.State) => string \| undefined)`                                    | -       | Class for the element, or a function of the state.                                       |
| style      | `JSX.CSSProperties \| string \| ((state) => ...)`                                                          | -       | Style for the element, or a function of the state.                                       |
| render     | `((props, state: PreviewCard.Trigger.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element, for example with a router link. Prefer the function form. |

| Attribute       | Description                                                   |
| :-------------- | :------------------------------------------------------------ |
| data-popup-open | Present when the card is open and was opened by this trigger. |

```ts
type TriggerState = { open: boolean };
```

### Portal

A portal element that moves the popup into `document.body`, or into `container`. Renders a `<div>` element with `data-base-ui-portal`. A portal inside another portal's content renders its `<div>` in place, since the top layer already lifts the popup. Nothing in the portal is rendered on the server.

| Prop        | Type                                                                            | Default | Description                                                 |
| :---------- | :------------------------------------------------------------------------------ | :------ | :---------------------------------------------------------- |
| container   | `Element \| ShadowRoot \| (() => Element \| ShadowRoot)`                        | -       | Where to mount the portal instead of `document.body`.       |
| keepMounted | `boolean`                                                                       | `false` | Accepted for compatibility. The popup always stays mounted. |
| children    | `JSX.Element`                                                                   | -       | The backdrop and positioner.                                |
| class       | `string \| ((state: PreviewCard.Portal.State) => string \| undefined)`          | -       | Class for the element.                                      |
| style       | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element.                                      |
| render      | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                              |

### Backdrop

A presentational overlay beneath the popup. Renders a `<div>` element with `role="presentation"` and `position: fixed; inset: 0`, hidden while the card is closed.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: PreviewCard.Backdrop.State) => string \| undefined)`        | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute           | Description                                        |
| :------------------ | :------------------------------------------------- |
| data-open           | Present when the preview card is open.             |
| data-closed         | Present when the preview card is closed.           |
| data-starting-style | Present when the preview card begins animating in. |
| data-ending-style   | Present when the preview card is animating out.    |

### Positioner

Positions the popup against the trigger. Renders a `<div>` element with `popover="manual"`, placed in the top layer and positioned with CSS anchor positioning.

| Prop                  | Type                                                                                                      | Default                | Description                                                                                                                                                                                        |
| :-------------------- | :-------------------------------------------------------------------------------------------------------- | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| side                  | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'`                                | `'bottom'`             | Which side of the trigger to place the popup on. May flip to avoid collisions.                                                                                                                     |
| sideOffset            | `number`                                                                                                  | `0`                    | Distance between the trigger and the popup in pixels.                                                                                                                                              |
| align                 | `'start' \| 'center' \| 'end'`                                                                            | `'center'`             | How to align the popup relative to the side.                                                                                                                                                       |
| alignOffset           | `number`                                                                                                  | `0`                    | Additional offset along the alignment axis in pixels.                                                                                                                                              |
| collisionAvoidance    | `{ side?: "flip" \| "shift" \| "none"; align?: "shift" \| "flip" \| "none" } \| "none"`                   |                        | `side` flips to the opposite side (default), shifts along the side axis or does neither. `align` other than `"none"` shifts the popup along the anchor into the boundary. `"none"` turns off both. |
| positionMethod        | `'absolute' \| 'fixed'`                                                                                   | `'fixed'`              | The CSS `position` of the positioner.                                                                                                                                                              |
| anchor                | `unknown`                                                                                                 | -                      | Accepted for compatibility, ignored. The popup is anchored to the active trigger.                                                                                                                  |
| collisionBoundary     | `Element \| Element[] \| { x: number; y: number; width: number; height: number } \| "clipping-ancestors"` | `"clipping-ancestors"` | The area the popup is shifted into, cut to the viewport.                                                                                                                                           |
| collisionPadding      | `number \| { top?: number; right?: number; bottom?: number; left?: number }`                              | `5`                    | Space kept between the popup and the boundary edges, when shifting and before flipping.                                                                                                            |
| sticky                | `boolean`                                                                                                 | `false`                | Keeps the popup in view after its anchor scrolls out of view. Otherwise it leaves with the anchor.                                                                                                 |
| arrowPadding          | `number`                                                                                                  | `5`                    | Minimum distance between the arrow and the edges of the popup.                                                                                                                                     |
| disableAnchorTracking | `boolean`                                                                                                 | `false`                | Stops measuring again on scroll and element resize. The browser still moves the popup with its anchor, only the shift and the CSS variables keep their last values.                                |
| class                 | `string \| ((state: PreviewCard.Positioner.State) => string \| undefined)`                                | -                      | Class for the element, or a function of the state.                                                                                                                                                 |
| style                 | `JSX.CSSProperties \| string \| ((state) => ...)`                                                         | -                      | Style for the element, or a function of the state.                                                                                                                                                 |
| render                | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element`                           | -                      | Replaces the rendered element.                                                                                                                                                                     |

| Attribute          | Type                                                                       | Description                                                                 |
| :----------------- | :------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| data-open          | -                                                                          | Present when the preview card is open.                                      |
| data-closed        | -                                                                          | Present when the preview card is closed.                                    |
| data-anchor-hidden | -                                                                          | Present when the trigger is scrolled out of view or clipped by an ancestor. |
| data-side          | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup actually sits on, measured after flipping.               |
| data-align         | `'start' \| 'center' \| 'end'`                                             | The measured alignment relative to the side.                                |
| data-instant       | `'focus' \| 'dismiss' \| 'trigger-change'`                                 | Present when animations should be skipped.                                  |

| Variable              | Description                                                              |
| :-------------------- | :----------------------------------------------------------------------- |
| `--anchor-width`      | The trigger's width.                                                     |
| `--anchor-height`     | The trigger's height.                                                    |
| `--available-width`   | The width between the trigger and the edge of the viewport.              |
| `--available-height`  | The height between the trigger and the edge of the viewport.             |
| `--positioner-width`  | The positioner's width. Set `width` to it when animating size changes.   |
| `--positioner-height` | The positioner's height. Set `height` to it when animating size changes. |
| `--transform-origin`  | The point the popup is anchored to, for animations and transitions.      |

### Popup

A container for the preview card contents. Renders a `<div>` element.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: PreviewCard.Popup.State) => string \| undefined)`           | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute           | Type                                                                       | Description                                        |
| :------------------ | :------------------------------------------------------------------------- | :------------------------------------------------- |
| data-open           | -                                                                          | Present when the preview card is open.             |
| data-closed         | -                                                                          | Present when the preview card is closed.           |
| data-side           | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup sits on.                        |
| data-align          | `'start' \| 'center' \| 'end'`                                             | The alignment relative to the side.                |
| data-instant        | `'focus' \| 'dismiss' \| 'trigger-change'`                                 | Present when animations should be skipped.         |
| data-starting-style | -                                                                          | Present when the preview card begins animating in. |
| data-ending-style   | -                                                                          | Present when the preview card is animating out.    |

### Arrow

An element pointing at the trigger. Renders a `<div>` element with `aria-hidden="true"`. Its `position` and its `left` (top or bottom side) or `top` (left or right side) are set inline so it lines up with the trigger's center.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: PreviewCard.Arrow.State) => string \| undefined)`           | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute       | Type                                                                       | Description                                                                |
| :-------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| data-open       | -                                                                          | Present when the preview card is open.                                     |
| data-closed     | -                                                                          | Present when the preview card is closed.                                   |
| data-side       | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup sits on.                                                |
| data-align      | `'start' \| 'center' \| 'end'`                                             | The alignment relative to the side.                                        |
| data-uncentered | -                                                                          | Present when `arrowPadding` keeps the arrow from centering on the trigger. |

### Viewport

A container for animating content between triggers. Only needed when one card is opened by several triggers, its content differs per trigger, and the switch is animated. Renders a `<div>` element.

| Prop     | Type                                                                            | Default | Description                                            |
| :------- | :------------------------------------------------------------------------------ | :------ | :----------------------------------------------------- |
| children | `JSX.Element`                                                                   | -       | The content to render inside the transition container. |
| class    | `string \| ((state: PreviewCard.Viewport.State) => string \| undefined)`        | -       | Class for the element, or a function of the state.     |
| style    | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state.     |
| render   | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                         |

| Attribute                 | Type                                                       | Description                                                                 |
| :------------------------ | :--------------------------------------------------------- | :-------------------------------------------------------------------------- |
| data-activation-direction | `` `${'left' \| 'right' \| ''} ${'up' \| 'down' \| ''}` `` | Where the new trigger sits relative to the previous one.                    |
| data-transitioning        | -                                                          | Present while old and new content are both shown.                           |
| data-instant              | `'focus' \| 'dismiss' \| 'trigger-change'`                 | Present when animations should be skipped.                                  |
| data-current              | -                                                          | On the child that wraps the current or incoming content.                    |
| data-previous             | -                                                          | On the child that holds a copy of the outgoing content during a transition. |

| Variable         | Description                                                                                                         |
| :--------------- | :------------------------------------------------------------------------------------------------------------------ |
| `--popup-width`  | On the `data-previous` child, the popup's width with the previous content. Also set on the popup while it resizes.  |
| `--popup-height` | On the `data-previous` child, the popup's height with the previous content. Also set on the popup while it resizes. |

### createHandle

Creates a handle that connects a `PreviewCard.Root` with detached `PreviewCard.Trigger` parts.

```ts
function createHandle<Payload = unknown>(): PreviewCard.Handle<Payload>;
```

### Handle

Controls a preview card imperatively and links detached triggers with a root. Pass it to the `handle` prop of the root and of every trigger outside it. Its methods only work while a root with this handle is mounted.

| Member            | Type                          | Description                                                                                   |
| :---------------- | :---------------------------- | :-------------------------------------------------------------------------------------------- |
| `open(triggerId)` | `(triggerId: string) => void` | Opens the card anchored to the trigger with this id. Throws if no such trigger is registered. |
| `close()`         | `() => void`                  | Closes the card.                                                                              |
| `isOpen`          | `boolean` (read only)         | Whether the card is open. `false` while no root is attached.                                  |

Call the methods from event handlers or effects, not while rendering.

## Differences from Base UI

- The positioner is a native `popover="manual"` element in the top layer, placed with CSS anchor positioning instead of Floating UI. The browser flips sides through `position-try-fallbacks`, then a measure pass shifts the popup into `collisionBoundary` less `collisionPadding` like Floating UI's `shift` and `limitShift`, and moves the arrow and `--transform-origin` with it. `collisionAvoidance.align` set to `"flip"` shifts like `"shift"` and only swaps start and end when the browser's inline flip fits, `fallbackAxisSide` is not supported, and `disableAnchorTracking` only pauses the measure pass because the browser always tracks the anchor. `anchor` is accepted but has no effect.
- `sideOffset` and `alignOffset` take numbers only. Base UI also accepts a function.
- `positionMethod` defaults to `'fixed'` instead of `'absolute'`.
- The popup stays mounted while closed, as a hidden popover. The `keepMounted` prop of `Portal` has no effect. Nothing in the portal is rendered on the server.
- `container` takes an element or a function returning one. There is no ref object form.
- The positioner, popup and viewport carry `data-instant` (`'focus'`, `'dismiss'` or `'trigger-change'`).
- `Handle.open()` throws when no trigger with the given id is registered.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
