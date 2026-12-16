# Popover

An accessible popup anchored to a button.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Popover } from "@werkright/solid-base-ui/popover";

<Popover.Root>
  <Popover.Trigger />
  <Popover.Portal>
    <Popover.Backdrop />
    <Popover.Positioner>
      <Popover.Popup>
        <Popover.Arrow />
        <Popover.Viewport>
          <Popover.Title />
          <Popover.Description />
          <Popover.Close />
        </Popover.Viewport>
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>;
```

## Examples

### Basic popover

```tsx
import { Popover } from "@werkright/solid-base-ui/popover";

export default function ExamplePopover() {
  return (
    <Popover.Root>
      <Popover.Trigger class="Button">Notifications</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8}>
          <Popover.Popup class="Popup">
            <Popover.Arrow class="Arrow" />
            <Popover.Title class="Title">Notifications</Popover.Title>
            <Popover.Description class="Description">
              You are all caught up. Good job!
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
```

```css
.Button {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  height: 2rem;
  padding: 0 0.75rem;
  margin: 0;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  font: inherit;
  font-size: 0.875rem;
  line-height: 1;
  white-space: nowrap;
  color: oklch(14.5% 0 0deg);
  user-select: none;

  &[data-pressed] {
    background-color: oklch(97% 0 0deg);
  }

  &[data-disabled],
  &:disabled {
    color: oklch(55.6% 0 0deg);
    border-color: oklch(55.6% 0 0deg);
  }

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: -1px;
  }
}

.Popup {
  box-sizing: border-box;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: var(--popup-width, auto);
  height: var(--popup-height, auto);
  max-width: 500px;
  padding: 0.75rem;
  outline: none;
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
    display: block;
    position: absolute;
    bottom: 0;
    left: 50%;
    box-sizing: border-box;
    width: calc(6px * sqrt(2));
    height: calc(6px * sqrt(2));
    background-color: white;
    border: 1px solid oklch(14.5% 0 0deg);
    transform: translate(-50%, 50%) rotate(45deg);
  }
}

.Title {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
}

.Description {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: oklch(43.9% 0 0deg);
}
```

The arrow gets `position: absolute` and its `left` or `top` offset from the component, so the CSS only sets its size and rotation.

### Opening on hover

Set `openOnHover` on the trigger to also open the popover on hover. The `delay` prop sets how long to wait before it opens, in milliseconds. A popover opened by hover closes when the pointer leaves the trigger and the popup. A click on the trigger shortly after it opened by hover keeps it open instead of closing it.

```tsx
<Popover.Root>
  <Popover.Trigger openOnHover delay={200} class="Button">
    Notifications
  </Popover.Trigger>
  <Popover.Portal>
    <Popover.Positioner sideOffset={8}>
      <Popover.Popup class="Popup">
        <Popover.Arrow class="Arrow" />
        <Popover.Title class="Title">Notifications</Popover.Title>
        <Popover.Description class="Description">
          You are all caught up. Good job!
        </Popover.Description>
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>
```

### Detached triggers

A popover can be controlled by a trigger inside or outside `<Popover.Root>`. For simple cases, place `<Popover.Trigger>` inside the root as in the first example.

When the content cannot live next to its trigger, use a detached trigger. Place `<Popover.Trigger>` outside `<Popover.Root>` and link both with a handle from `Popover.createHandle()`.

The handle's methods, such as `open()` and `close()`, need a mounted `<Popover.Root>` that uses the same handle. Calls made while no root is attached are ignored. They are not replayed later, and no open state carries over from a previous mount.

```tsx
const demoPopover = Popover.createHandle();

<Popover.Trigger handle={demoPopover}>Trigger</Popover.Trigger>

<Popover.Root handle={demoPopover}>
  {/* Portal, Positioner, Popup */}
</Popover.Root>
```

### Multiple triggers

One popover can be opened by several triggers. Either give several detached triggers the same handle, or place several `<Popover.Trigger>` parts inside one `<Popover.Root>`.

```tsx
<Popover.Root>
  <Popover.Trigger>Trigger 1</Popover.Trigger>
  <Popover.Trigger>Trigger 2</Popover.Trigger>
  {/* Portal, Positioner, Popup */}
</Popover.Root>
```

The popover can show different content per trigger. Pass a `payload` to each trigger and give `<Popover.Root>` a function as its child. The function receives an object whose `payload` property holds the active trigger's payload. Read `state.payload` inside JSX and do not destructure it, or the content will not update when another trigger opens the popover.

The payload type comes from the type argument of `createHandle()`.

```tsx
const demoPopover = Popover.createHandle<{ text: string }>();

<Popover.Trigger handle={demoPopover} payload={{ text: "Trigger 1" }}>
  Trigger 1
</Popover.Trigger>

<Popover.Trigger handle={demoPopover} payload={{ text: "Trigger 2" }}>
  Trigger 2
</Popover.Trigger>

<Popover.Root handle={demoPopover}>
  {(state) => (
    <Popover.Portal>
      <Popover.Positioner sideOffset={8}>
        <Popover.Popup class="Popup">
          <Popover.Arrow class="Arrow" />
          <Popover.Title class="Title">Popover</Popover.Title>
          <Show when={state.payload}>
            {(payload) => (
              <Popover.Description class="Description">
                This has been opened by {payload().text}
              </Popover.Description>
            )}
          </Show>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  )}
</Popover.Root>
```

### Controlled mode with multiple triggers

Control the open state with the `open` and `onOpenChange` props on `<Popover.Root>`. With several triggers, also control which trigger is active through the `triggerId` prop on the root and the `id` prop on each trigger.

There is no separate `onTriggerIdChange` prop. The second argument of `onOpenChange` carries the `trigger` element that caused the change.

```tsx
import { createSignal } from "solid-js";
import { Popover } from "@werkright/solid-base-ui/popover";

const demoPopover = Popover.createHandle();

export default function ControlledPopover() {
  const [open, setOpen] = createSignal(false);
  const [triggerId, setTriggerId] = createSignal<string | null>(null);

  return (
    <div class="Container">
      <Popover.Trigger class="Button" handle={demoPopover} id="trigger-1">
        Trigger 1
      </Popover.Trigger>
      <Popover.Trigger class="Button" handle={demoPopover} id="trigger-2">
        Trigger 2
      </Popover.Trigger>
      <Popover.Trigger class="Button" handle={demoPopover} id="trigger-3">
        Trigger 3
      </Popover.Trigger>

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

      <Popover.Root
        handle={demoPopover}
        open={open()}
        triggerId={triggerId()}
        onOpenChange={(isOpen, details) => {
          setOpen(isOpen);
          setTriggerId(details.trigger?.id ?? null);
        }}
      >
        <Popover.Portal>
          <Popover.Positioner sideOffset={8}>
            <Popover.Popup class="Popup">
              <Popover.Arrow class="Arrow" />
              <Popover.Description class="Description">
                Popover opened by {triggerId()}
              </Popover.Description>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
```

### Animating the popover

A popover shared by several triggers can animate its size and content as it moves between them.

#### Size

To animate the size, transition `width` and `height` of the popup and bind them to `--popup-width` and `--popup-height`. Set the positioner's `width` and `height` to `--positioner-width` and `--positioner-height`, so its box stays at the measured size while the popup resizes.

#### Content

Wrap the content in `<Popover.Viewport>` to animate it. The viewport renders a `div` with a `data-activation-direction` attribute that tells where the new trigger sits relative to the previous one. The value holds up to two space separated tokens, `left` or `right` for the horizontal axis and `up` or `down` for the vertical axis (for example `right down`). Match one token with the `~=` attribute selector, such as `[data-activation-direction~="right"]`.

Inside the viewport the content is wrapped in `div` elements with these attributes.

- `data-current` marks the visible content, or the incoming content during a transition.
- `data-previous` marks the outgoing content during a transition.

In this example each trigger's payload is a component, rendered with `Dynamic`.

```tsx
import { Show, type Component } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { Popover } from "@werkright/solid-base-ui/popover";

const demoPopover = Popover.createHandle<Component>();

export default function AnimatedPopover() {
  return (
    <div class="Container">
      <Popover.Trigger
        class="Button"
        handle={demoPopover}
        payload={NotificationsPanel}
      >
        Notifications
      </Popover.Trigger>
      <Popover.Trigger
        class="Button"
        handle={demoPopover}
        payload={ActivityPanel}
      >
        Activity
      </Popover.Trigger>

      <Popover.Root handle={demoPopover}>
        {(state) => (
          <Popover.Portal>
            <Popover.Positioner sideOffset={8} class="Positioner">
              <Popover.Popup class="Popup">
                <Popover.Arrow class="Arrow" />
                <Popover.Viewport class="Viewport">
                  <Show when={state.payload}>
                    {(panel) => <Dynamic component={panel()} />}
                  </Show>
                </Popover.Viewport>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        )}
      </Popover.Root>
    </div>
  );
}

function NotificationsPanel() {
  return (
    <div class="Stack">
      <Popover.Title class="Title">Notifications</Popover.Title>
      <Popover.Description class="Description">
        You are all caught up. Good job!
      </Popover.Description>
    </div>
  );
}

function ActivityPanel() {
  return (
    <div class="Stack">
      <Popover.Title class="Title">Activity</Popover.Title>
      <Popover.Description class="Description">
        Nothing interesting happened recently.
      </Popover.Description>
    </div>
  );
}
```

```css
.Positioner {
  width: var(--positioner-width);
  height: var(--positioner-height);
  max-width: var(--available-width);
}

.Popup {
  --duration: 0.35s;
  --easing: cubic-bezier(0.22, 1, 0.36, 1);
  box-sizing: border-box;
  position: relative;
  width: var(--popup-width, auto);
  height: var(--popup-height, auto);
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  transform-origin: var(--transform-origin);
  transition:
    width var(--duration) var(--easing),
    height var(--duration) var(--easing),
    opacity var(--duration) var(--easing),
    scale var(--duration) var(--easing);

  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
    scale: 0.9;
  }

  &[data-instant] {
    transition: none;
  }
}

.Viewport {
  --viewport-inline-padding: 0.5rem;
  box-sizing: border-box;
  position: relative;
  overflow: clip;
  width: 100%;
  height: 100%;
  padding: 0.5rem var(--viewport-inline-padding);

  [data-previous],
  [data-current] {
    width: calc(var(--popup-width) - 2 * var(--viewport-inline-padding));
    transform: translateX(0);
    opacity: 1;
    transition:
      transform var(--duration) var(--easing),
      opacity calc(var(--duration) / 2) var(--easing);
  }

  &[data-activation-direction~="right"] [data-previous][data-ending-style] {
    transform: translateX(-50%);
    opacity: 0;
  }

  &[data-activation-direction~="right"] [data-current][data-starting-style] {
    transform: translateX(50%);
    opacity: 0;
  }

  &[data-activation-direction~="left"] [data-previous][data-ending-style] {
    transform: translateX(50%);
    opacity: 0;
  }

  &[data-activation-direction~="left"] [data-current][data-starting-style] {
    transform: translateX(-50%);
    opacity: 0;
  }
}

.Stack {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
```

## API reference

### Root

Groups all parts of the popover. Renders no element.

| Prop                 | Type                                                                         | Default | Description                                                                                                                    |
| :------------------- | :--------------------------------------------------------------------------- | :------ | :----------------------------------------------------------------------------------------------------------------------------- |
| defaultOpen          | `boolean`                                                                    | `false` | Whether the popover is initially open. Use `open` for a controlled popover.                                                    |
| open                 | `boolean`                                                                    | -       | Whether the popover is currently open.                                                                                         |
| onOpenChange         | `(open: boolean, eventDetails: Popover.Root.ChangeEventDetails) => void`     | -       | Called when the popover opens or closes. Call `eventDetails.cancel()` to keep the current state.                               |
| onOpenChangeComplete | `(open: boolean) => void`                                                    | -       | Called after the open or close animations finish.                                                                              |
| actionsRef           | `{ current: Popover.Root.Actions \| null }`                                  | -       | Receives imperative actions. `close()` closes the popover. `unmount()` ends a closing phase held by `preventUnmountOnClose()`. |
| defaultTriggerId     | `string \| null`                                                             | -       | ID of the trigger the popover is initially associated with. Use with `defaultOpen`.                                            |
| triggerId            | `string \| null`                                                             | -       | ID of the active trigger. Use with `open` for a controlled popover.                                                            |
| handle               | `Popover.Handle<Payload>`                                                    | -       | Links the root with detached triggers and allows imperative control.                                                           |
| modal                | `boolean \| 'trap-focus'`                                                    | `false` | Whether the popover is modal while open. See below.                                                                            |
| children             | `JSX.Element \| ((state: { payload: Payload \| undefined }) => JSX.Element)` | -       | The popover content, or a function that receives the active trigger's payload.                                                 |

The `modal` prop takes these values.

- `false` leaves the rest of the page interactive.
- `true` locks page scroll and blocks pointer interaction outside the popover (the trigger stays usable). If a `<Popover.Close>` is rendered inside the popup, focus is also trapped and the rest of the page is hidden from assistive technology.
- `'trap-focus'` traps focus inside the popup and hides the rest of the page from assistive technology, but keeps page scroll and outside pointer interaction. Focus is only trapped while a `<Popover.Close>` is rendered inside the popup, so touch screen reader users always have a way out. It can be visually hidden with your own CSS.

A popover opened by hover is never modal.

#### Root.ChangeEventDetails

```ts
type ChangeEventDetails = {
  reason: Popover.Root.ChangeEventReason;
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

The reasons a popover emits are `'trigger-hover'`, `'trigger-press'`, `'outside-press'`, `'escape-key'`, `'close-press'`, `'focus-out'`, `'imperative-action'` and `'none'`.

#### Root.Actions

```ts
type Actions = { close: () => void; unmount: () => void };
```

### Trigger

A button that opens the popover. Renders a `<button>` element with `aria-haspopup="dialog"` and `aria-expanded`.

| Prop         | Type                                                                                                   | Default | Description                                                                                                |
| :----------- | :----------------------------------------------------------------------------------------------------- | :------ | :--------------------------------------------------------------------------------------------------------- |
| handle       | `Popover.Handle<Payload>`                                                                              | -       | Links a detached trigger with a popover.                                                                   |
| payload      | `Payload`                                                                                              | -       | A value passed to the popover when this trigger opens it.                                                  |
| id           | `string`                                                                                               | -       | ID of the trigger. Also used to match the root's `triggerId`.                                              |
| openOnHover  | `boolean`                                                                                              | `false` | Whether the popover also opens when the trigger is hovered.                                                |
| delay        | `number`                                                                                               | `300`   | How long to wait before opening on hover, in milliseconds. Requires `openOnHover`.                         |
| closeDelay   | `number`                                                                                               | `0`     | How long to wait before closing a popover opened by hover, in milliseconds. Requires `openOnHover`.        |
| disabled     | `boolean`                                                                                              | `false` | Whether the trigger ignores user interaction.                                                              |
| nativeButton | `boolean`                                                                                              | `true`  | Whether the rendered element is a native `<button>`. Set to `false` when `render` returns another element. |
| class        | `string \| ((state: Popover.Trigger.State) => string \| undefined)`                                    | -       | Class for the element, or a function of the state.                                                         |
| style        | `JSX.CSSProperties \| string \| ((state) => ...)`                                                      | -       | Style for the element, or a function of the state.                                                         |
| render       | `((props, state: Popover.Trigger.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element. Prefer the function form, which also works with SSR.                        |

| Attribute       | Description                                                               |
| :-------------- | :------------------------------------------------------------------------ |
| data-popup-open | Present when the popover is open and was opened by this trigger.          |
| data-pressed    | Present when the popover is open and was opened by pressing this trigger. |
| data-disabled   | Present when the trigger is disabled.                                     |

```ts
type TriggerState = { disabled: boolean; open: boolean };
```

### Portal

A portal element that moves the popup into `document.body`, or into `container`. Renders a `<div>` element with `data-base-ui-portal`. A portal inside another portal's content renders its `<div>` in place, since the top layer already lifts the popup. Nothing in the portal is rendered on the server.

| Prop        | Type                                                                            | Default | Description                                                 |
| :---------- | :------------------------------------------------------------------------------ | :------ | :---------------------------------------------------------- |
| container   | `Element \| ShadowRoot \| (() => Element \| ShadowRoot)`                        | -       | Where to mount the portal instead of `document.body`.       |
| keepMounted | `boolean`                                                                       | `false` | Accepted for compatibility. The popup always stays mounted. |
| children    | `JSX.Element`                                                                   | -       | The backdrop and positioner.                                |
| class       | `string \| ((state: Popover.Portal.State) => string \| undefined)`              | -       | Class for the element.                                      |
| style       | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element.                                      |
| render      | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                              |

### Backdrop

An overlay displayed beneath the popover. Renders a `<div>` element with `role="presentation"` and `position: fixed; inset: 0`, hidden while the popover is closed.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: Popover.Backdrop.State) => string \| undefined)`            | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute           | Description                                   |
| :------------------ | :-------------------------------------------- |
| data-open           | Present when the popover is open.             |
| data-closed         | Present when the popover is closed.           |
| data-starting-style | Present when the popover begins animating in. |
| data-ending-style   | Present when the popover is animating out.    |

### Positioner

Positions the popover against the trigger. Renders a `<div>` element with `popover="manual"`, placed in the top layer and positioned with CSS anchor positioning.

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
| class                 | `string \| ((state: Popover.Positioner.State) => string \| undefined)`                                    | -                      | Class for the element, or a function of the state.                                                                                                                                                 |
| style                 | `JSX.CSSProperties \| string \| ((state) => ...)`                                                         | -                      | Style for the element, or a function of the state.                                                                                                                                                 |
| render                | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element`                           | -                      | Replaces the rendered element.                                                                                                                                                                     |

| Attribute          | Type                                                                       | Description                                                                 |
| :----------------- | :------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| data-open          | -                                                                          | Present when the popover is open.                                           |
| data-closed        | -                                                                          | Present when the popover is closed.                                         |
| data-anchor-hidden | -                                                                          | Present when the trigger is scrolled out of view or clipped by an ancestor. |
| data-side          | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup actually sits on, measured after flipping.               |
| data-align         | `'start' \| 'center' \| 'end'`                                             | The measured alignment relative to the side.                                |
| data-instant       | `'click' \| 'dismiss' \| 'focus' \| 'trigger-change'`                      | Present when animations should be skipped.                                  |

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

A container for the popover contents. Renders a `<div>` element with `role="dialog"`, labelled by `Popover.Title` and described by `Popover.Description`.

| Prop         | Type                                                                                                         | Default | Description                                              |
| :----------- | :----------------------------------------------------------------------------------------------------------- | :------ | :------------------------------------------------------- |
| initialFocus | `boolean \| HTMLElement \| null \| ((openType: InteractionType) => boolean \| HTMLElement \| null \| void)`  | -       | The element to focus when the popover opens. See below.  |
| finalFocus   | `boolean \| HTMLElement \| null \| ((closeType: InteractionType) => boolean \| HTMLElement \| null \| void)` | -       | The element to focus when the popover closes. See below. |
| class        | `string \| ((state: Popover.Popup.State) => string \| undefined)`                                            | -       | Class for the element, or a function of the state.       |
| style        | `JSX.CSSProperties \| string \| ((state) => ...)`                                                            | -       | Style for the element, or a function of the state.       |
| render       | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element`                              | -       | Replaces the rendered element.                           |

`InteractionType` is `'mouse' | 'touch' | 'pen' | 'keyboard' | ''`.

- By default, opening moves focus to the first tabbable element in the popup, or to the popup itself. When opened by touch, the popup itself gets focus so no virtual keyboard opens. A popover opened by hover does not move focus.
- `initialFocus` set to `false` keeps focus where it is. An element moves focus to that element. `true`, `null` or `undefined` use the default. A function is called with the interaction type and its result is read the same way.
- `finalFocus` decides where focus goes after closing. By default it returns to the trigger if focus was inside the popup. `false` leaves it, an element receives it, and `true`, `null` or `undefined` use the default.

| Attribute           | Type                                                                       | Description                                   |
| :------------------ | :------------------------------------------------------------------------- | :-------------------------------------------- |
| data-open           | -                                                                          | Present when the popover is open.             |
| data-closed         | -                                                                          | Present when the popover is closed.           |
| data-side           | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup sits on.                   |
| data-align          | `'start' \| 'center' \| 'end'`                                             | The alignment relative to the side.           |
| data-instant        | `'click' \| 'dismiss' \| 'focus' \| 'trigger-change'`                      | Present when animations should be skipped.    |
| data-starting-style | -                                                                          | Present when the popover begins animating in. |
| data-ending-style   | -                                                                          | Present when the popover is animating out.    |

| Variable         | Description                                                                                        |
| :--------------- | :------------------------------------------------------------------------------------------------- |
| `--popup-width`  | Set by `Popover.Viewport`. The popup's width while it resizes between triggers, `auto` otherwise.  |
| `--popup-height` | Set by `Popover.Viewport`. The popup's height while it resizes between triggers, `auto` otherwise. |

```ts
type PopupState = {
  open: boolean;
  side: Side;
  align: Align;
  transitionStatus: "starting" | "ending" | undefined;
  instant: string | undefined;
};
```

### Arrow

An element pointing at the trigger. Renders a `<div>` element with `aria-hidden="true"`. Its `position` and its `left` (top or bottom side) or `top` (left or right side) are set inline so it lines up with the trigger's center.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: Popover.Arrow.State) => string \| undefined)`               | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute       | Type                                                                       | Description                                                                |
| :-------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| data-open       | -                                                                          | Present when the popover is open.                                          |
| data-closed     | -                                                                          | Present when the popover is closed.                                        |
| data-side       | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup sits on.                                                |
| data-align      | `'start' \| 'center' \| 'end'`                                             | The alignment relative to the side.                                        |
| data-uncentered | -                                                                          | Present when `arrowPadding` keeps the arrow from centering on the trigger. |

### Title

A heading that labels the popover. Renders an `<h2>` element. Its `id` (given or generated) becomes the popup's `aria-labelledby`.

| Prop   | Type                                                                            | Default | Description                    |
| :----- | :------------------------------------------------------------------------------ | :------ | :----------------------------- |
| class  | `string \| ((state: {}) => string \| undefined)`                                | -       | Class for the element.         |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element.         |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element. |

### Description

A paragraph with additional information about the popover. Renders a `<p>` element. Its `id` (given or generated) becomes the popup's `aria-describedby`.

| Prop   | Type                                                                            | Default | Description                    |
| :----- | :------------------------------------------------------------------------------ | :------ | :----------------------------- |
| class  | `string \| ((state: {}) => string \| undefined)`                                | -       | Class for the element.         |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element.         |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element. |

### Close

A button that closes the popover. Renders a `<button>` element.

| Prop         | Type                                                                            | Default | Description                                                                                                |
| :----------- | :------------------------------------------------------------------------------ | :------ | :--------------------------------------------------------------------------------------------------------- |
| disabled     | `boolean`                                                                       | `false` | Whether the button ignores user interaction.                                                               |
| nativeButton | `boolean`                                                                       | `true`  | Whether the rendered element is a native `<button>`. Set to `false` when `render` returns another element. |
| class        | `string \| ((state: {}) => string \| undefined)`                                | -       | Class for the element.                                                                                     |
| style        | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element.                                                                                     |
| render       | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                                                                             |

### Viewport

A container for animating content between triggers. Only needed when one popover is opened by several triggers, its content differs per trigger, and the switch is animated. Renders a `<div>` element.

| Prop     | Type                                                                            | Default | Description                                            |
| :------- | :------------------------------------------------------------------------------ | :------ | :----------------------------------------------------- |
| children | `JSX.Element`                                                                   | -       | The content to render inside the transition container. |
| class    | `string \| ((state: Popover.Viewport.State) => string \| undefined)`            | -       | Class for the element, or a function of the state.     |
| style    | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state.     |
| render   | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                         |

| Attribute                 | Type                                                       | Description                                                                 |
| :------------------------ | :--------------------------------------------------------- | :-------------------------------------------------------------------------- |
| data-activation-direction | `` `${'left' \| 'right' \| ''} ${'up' \| 'down' \| ''}` `` | Where the new trigger sits relative to the previous one.                    |
| data-transitioning        | -                                                          | Present while old and new content are both shown.                           |
| data-instant              | `'click' \| 'dismiss' \| 'focus' \| 'trigger-change'`      | Present when animations should be skipped.                                  |
| data-current              | -                                                          | On the child that wraps the current or incoming content.                    |
| data-previous             | -                                                          | On the child that holds a copy of the outgoing content during a transition. |

| Variable         | Description                                                                 |
| :--------------- | :-------------------------------------------------------------------------- |
| `--popup-width`  | On the `data-previous` child, the popup's width with the previous content.  |
| `--popup-height` | On the `data-previous` child, the popup's height with the previous content. |

### createHandle

Creates a handle that connects a `Popover.Root` with detached `Popover.Trigger` parts.

```ts
function createHandle<Payload = unknown>(): Popover.Handle<Payload>;
```

### Handle

Controls a popover imperatively and links detached triggers with a root. Pass it to the `handle` prop of the root and of every trigger outside it. Its methods only work while a root with this handle is mounted.

| Member            | Type                          | Description                                                                                      |
| :---------------- | :---------------------------- | :----------------------------------------------------------------------------------------------- |
| `open(triggerId)` | `(triggerId: string) => void` | Opens the popover anchored to the trigger with this id. Throws if no such trigger is registered. |
| `close()`         | `() => void`                  | Closes the popover.                                                                              |
| `isOpen`          | `boolean` (read only)         | Whether the popover is open. `false` while no root is attached.                                  |

Call the methods from event handlers or effects, not while rendering.

## Differences from Base UI

- The positioner is a native `popover="manual"` element in the top layer, placed with CSS anchor positioning instead of Floating UI. The browser flips sides through `position-try-fallbacks`, then a measure pass shifts the popup into `collisionBoundary` less `collisionPadding` like Floating UI's `shift` and `limitShift`, and moves the arrow and `--transform-origin` with it. `collisionAvoidance.align` set to `"flip"` shifts like `"shift"` and only swaps start and end when the browser's inline flip fits, `fallbackAxisSide` is not supported, and `disableAnchorTracking` only pauses the measure pass because the browser always tracks the anchor. `anchor` is accepted but has no effect.
- `sideOffset` and `alignOffset` take numbers only. Base UI also accepts a function.
- `positionMethod` defaults to `'fixed'` instead of `'absolute'`.
- The popup stays mounted while closed, as a hidden popover. The `keepMounted` prop of `Portal` has no effect. Nothing in the portal is rendered on the server.
- `container`, `initialFocus` and `finalFocus` take elements directly. There is no ref object form.
- An `initialFocus` or `finalFocus` function that returns `undefined` falls back to the default behavior. In Base UI it does nothing.
- With `modal="trap-focus"`, focus is only trapped while a `<Popover.Close>` is rendered in the popup, the same rule Base UI applies to `modal` set to `true`.
- `modal` set to `true` always locks page scroll. Base UI leaves the page scrollable on touch devices unless the popup spans nearly the full viewport width.
- The trigger also accepts a `disabled` prop.
- `Handle.open()` throws when no trigger with the given id is registered.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
