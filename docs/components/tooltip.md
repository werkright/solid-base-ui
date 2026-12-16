# Tooltip

A popup that appears when an element is hovered or focused, showing a hint for sighted users.

## Usage guidelines

- **Prefer using tooltips as visual labels only.** Tooltips are supplementary visual labels for sighted mouse and keyboard users. Tooltips alone are not accessible to touch or screen reader users. See [Alternatives to tooltips](#alternatives-to-tooltips).
- **Provide an accessible name for the trigger.** A tooltip is visual only and does not label its trigger. Give the trigger an `aria-label` that closely matches the tooltip's content, so screen reader users hear the same thing.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Tooltip } from "@werkright/solid-base-ui/tooltip";

<Tooltip.Provider>
  <Tooltip.Root>
    <Tooltip.Trigger />
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup>
          <Tooltip.Arrow />
          <Tooltip.Viewport />
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
</Tooltip.Provider>;
```

## Alternatives to tooltips

Tooltips should be supplementary popups that add non-essential clarity in dense interfaces. A user should not miss critical information if they never see a tooltip.

Tooltips do not work well with touch input. On a touch device there is no discoverable way to reveal a tooltip before tapping its trigger. For this reason tooltips ignore touch pointers.

### Infotips

Popups that open when hovering an info icon should use [Popover](./popover.md) with the `openOnHover` prop on the trigger instead of a tooltip. That way touch users and screen reader users can reach the content too.

To decide between the two, consider the purpose of the trigger. If the trigger exists to open the popup, it is a popover. If the trigger does something unrelated to the popup, it is a tooltip.

### Description text

If a description is important to understanding the element, do not hide it in a tooltip. Use inline text, or a [Popover](./popover.md) if space is limited, so everyone can read it.

Icon-only triggers should communicate their purpose through the icon itself, especially on mobile where the tooltip is never shown.

### Contextual feedback messages

Use [Toast](./toast.md) for feedback messages. It announces the message to screen readers and supports complex content.

## Examples

### Toolbar with tooltips

A `Tooltip.Provider` around several tooltips shares their delays. Once one tooltip is open, moving to the next trigger opens its tooltip at once.

```tsx
import { For } from "solid-js";
import { Tooltip } from "@werkright/solid-base-ui/tooltip";

const actions = [
  { label: "Bold", glyph: "B" },
  { label: "Italic", glyph: "I" },
  { label: "Underline", glyph: "U" },
];

export default function ExampleTooltip() {
  return (
    <Tooltip.Provider>
      <div class="Panel">
        <For each={actions}>
          {(action) => (
            <Tooltip.Root>
              <Tooltip.Trigger class="Button" aria-label={action.label}>
                <span aria-hidden="true">{action.glyph}</span>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Positioner sideOffset={11}>
                  <Tooltip.Popup class="Popup">
                    <Tooltip.Arrow class="Arrow" />
                    {action.label}
                  </Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>
          )}
        </For>
      </div>
    </Tooltip.Provider>
  );
}
```

```css
.Panel {
  display: flex;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
}

.Button {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  margin: 0;
  border: 0;
  background-color: transparent;
  color: oklch(14.5% 0 0deg);
  user-select: none;

  &[data-popup-open] {
    background-color: oklch(97% 0 0deg);
  }

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    position: relative;
    z-index: 1;
  }
}

.Popup {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 0.25rem 0.5rem;
  position: relative;
  font-size: 0.875rem;
  line-height: 1.25rem;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  color: oklch(14.5% 0 0deg);
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
  transform-origin: var(--transform-origin);
  transition:
    scale 100ms ease-out,
    opacity 100ms ease-out;

  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
    scale: 0.98;
  }

  &[data-instant] {
    transition: none;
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
```

The arrow gets `position: absolute` and its `left` or `top` offset from the component, so the CSS only sets its size and rotation.

### Detached triggers

A tooltip can be controlled by a trigger inside or outside `<Tooltip.Root>`. For simple cases, place `<Tooltip.Trigger>` inside the root as in the example above.

When the content cannot live next to its trigger, use a detached trigger. Place `<Tooltip.Trigger>` outside `<Tooltip.Root>` and link both with a handle from `Tooltip.createHandle()`.

The handle's methods, such as `open()` and `close()`, need a mounted `<Tooltip.Root>` that uses the same handle. Calls made while no root is attached are ignored. They are not replayed later, and no open state carries over from a previous mount.

```tsx
const demoTooltip = Tooltip.createHandle();

<Tooltip.Trigger handle={demoTooltip}>Button</Tooltip.Trigger>

<Tooltip.Root handle={demoTooltip}>
  {/* Portal, Positioner, Popup */}
</Tooltip.Root>
```

### Multiple triggers

One tooltip can be opened by several triggers. Either give several detached triggers the same handle, or place several `<Tooltip.Trigger>` parts inside one `<Tooltip.Root>`.

```tsx
<Tooltip.Root>
  <Tooltip.Trigger>Trigger 1</Tooltip.Trigger>
  <Tooltip.Trigger>Trigger 2</Tooltip.Trigger>
  {/* Portal, Positioner, Popup */}
</Tooltip.Root>
```

The tooltip can show different content per trigger. Pass a `payload` to each trigger and give `<Tooltip.Root>` a function as its child. The function receives an object whose `payload` property holds the active trigger's payload. Read `state.payload` inside JSX and do not destructure it, or the content will not update when another trigger opens the tooltip.

The payload type comes from the type argument of `createHandle()`.

```tsx
const demoTooltip = Tooltip.createHandle<{ text: string }>();

<Tooltip.Trigger handle={demoTooltip} payload={{ text: "Trigger 1" }}>
  Trigger 1
</Tooltip.Trigger>

<Tooltip.Trigger handle={demoTooltip} payload={{ text: "Trigger 2" }}>
  Trigger 2
</Tooltip.Trigger>

<Tooltip.Root handle={demoTooltip}>
  {(state) => (
    <Tooltip.Portal>
      <Tooltip.Positioner sideOffset={8}>
        <Tooltip.Popup class="Popup">
          <Tooltip.Arrow class="Arrow" />
          <Show when={state.payload}>
            {(payload) => <span>Tooltip opened by {payload().text}</span>}
          </Show>
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  )}
</Tooltip.Root>
```

### Controlled mode with multiple triggers

Control the open state with the `open` and `onOpenChange` props on `<Tooltip.Root>`. With several triggers, also control which trigger is active through the `triggerId` prop on the root and the `id` prop on each trigger.

There is no separate `onTriggerIdChange` prop. The second argument of `onOpenChange` carries the `trigger` element that caused the change.

```tsx
import { createSignal } from "solid-js";
import { Tooltip } from "@werkright/solid-base-ui/tooltip";

const demoTooltip = Tooltip.createHandle();

export default function ControlledTooltip() {
  const [open, setOpen] = createSignal(false);
  const [triggerId, setTriggerId] = createSignal<string | null>(null);

  return (
    <Tooltip.Provider>
      <div class="Container">
        <div class="ButtonGroup">
          <Tooltip.Trigger
            class="IconButton"
            handle={demoTooltip}
            id="trigger-1"
            aria-label="Trigger 1"
          >
            1
          </Tooltip.Trigger>
          <Tooltip.Trigger
            class="IconButton"
            handle={demoTooltip}
            id="trigger-2"
            aria-label="Trigger 2"
          >
            2
          </Tooltip.Trigger>
          <Tooltip.Trigger
            class="IconButton"
            handle={demoTooltip}
            id="trigger-3"
            aria-label="Trigger 3"
          >
            3
          </Tooltip.Trigger>
        </div>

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
      </div>

      <Tooltip.Root
        handle={demoTooltip}
        open={open()}
        triggerId={triggerId()}
        onOpenChange={(isOpen, details) => {
          setOpen(isOpen);
          setTriggerId(details.trigger?.id ?? null);
        }}
      >
        <Tooltip.Portal>
          <Tooltip.Positioner sideOffset={11}>
            <Tooltip.Popup class="Popup">
              <Tooltip.Arrow class="Arrow" />
              Controlled tooltip
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
```

### Animating the tooltip

A tooltip shared by several triggers can animate its size and content as it moves between them.

#### Size

To animate the size, transition `width` and `height` of the popup and bind them to `--popup-width` and `--popup-height`. Set the positioner's `width` and `height` to `--positioner-width` and `--positioner-height`, so its box stays at the measured size while the popup resizes.

#### Content

Wrap the content in `<Tooltip.Viewport>` to animate it. The viewport renders a `div` with a `data-activation-direction` attribute that tells where the new trigger sits relative to the previous one. The value holds up to two space separated tokens, `left` or `right` for the horizontal axis and `up` or `down` for the vertical axis (for example `right down`). Match one token with the `~=` attribute selector, such as `[data-activation-direction~="right"]`.

Inside the viewport the content is wrapped in `div` elements with these attributes.

- `data-current` marks the visible content, or the incoming content during a transition.
- `data-previous` marks the outgoing content during a transition.

```tsx
import { Tooltip } from "@werkright/solid-base-ui/tooltip";

const demoTooltip = Tooltip.createHandle<string>();

export default function AnimatedTooltip() {
  return (
    <Tooltip.Provider>
      <div class="ButtonGroup">
        <Tooltip.Trigger
          class="Button"
          handle={demoTooltip}
          payload="Listen to audio preview"
          aria-label="Listen to audio preview"
        >
          A
        </Tooltip.Trigger>
        <Tooltip.Trigger
          class="Button"
          handle={demoTooltip}
          payload="Set a timer"
          aria-label="Set a timer"
        >
          T
        </Tooltip.Trigger>
        <Tooltip.Trigger
          class="Button"
          handle={demoTooltip}
          payload="Delete. This action cannot be undone"
          aria-label="Delete. This action cannot be undone"
        >
          D
        </Tooltip.Trigger>
      </div>

      <Tooltip.Root handle={demoTooltip}>
        {(state) => (
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={11} class="Positioner">
              <Tooltip.Popup class="Popup">
                <Tooltip.Arrow class="Arrow" />
                <Tooltip.Viewport class="Viewport">
                  {state.payload}
                </Tooltip.Viewport>
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        )}
      </Tooltip.Root>
    </Tooltip.Provider>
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
  box-sizing: border-box;
  position: relative;
  width: var(--popup-width, auto);
  height: var(--popup-height, auto);
  max-width: 500px;
  font-size: 0.875rem;
  line-height: 1.25rem;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  transform-origin: var(--transform-origin);
  transition:
    width 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    scale 0.35s cubic-bezier(0.22, 1, 0.36, 1);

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
  width: 100%;
  height: 100%;
  overflow: clip;
  padding: 0.25rem var(--viewport-inline-padding);

  [data-previous],
  [data-current] {
    width: calc(var(--popup-width) - 2 * var(--viewport-inline-padding));
    translate: 0;
    opacity: 1;
    transition:
      translate 350ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 175ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  &[data-activation-direction~="left"] [data-current][data-starting-style] {
    translate: -50% 0;
    opacity: 0;
  }

  &[data-activation-direction~="right"] [data-current][data-starting-style] {
    translate: 50% 0;
    opacity: 0;
  }

  &[data-activation-direction~="left"] [data-previous][data-ending-style] {
    translate: 50% 0;
    opacity: 0;
  }

  &[data-activation-direction~="right"] [data-previous][data-ending-style] {
    translate: -50% 0;
    opacity: 0;
  }
}
```

## API reference

### Provider

Shares delays between tooltips. Once a tooltip is visible, or was closed less than `timeout` ago, the next tooltip in the same provider opens at once. Renders no element.

| Prop       | Type          | Default | Description                                                                                   |
| :--------- | :------------ | :------ | :-------------------------------------------------------------------------------------------- |
| delay      | `number`      | -       | How long to wait before opening a tooltip on hover, in milliseconds.                          |
| closeDelay | `number`      | -       | How long to wait before closing a tooltip, in milliseconds.                                   |
| timeout    | `number`      | `400`   | Another tooltip opens instantly if the previous one closed within this time, in milliseconds. |
| children   | `JSX.Element` | -       | The tooltips that share the delays.                                                           |

### Root

Groups all parts of the tooltip. Renders no element.

| Prop                  | Type                                                                         | Default  | Description                                                                                                                    |
| :-------------------- | :--------------------------------------------------------------------------- | :------- | :----------------------------------------------------------------------------------------------------------------------------- |
| defaultOpen           | `boolean`                                                                    | `false`  | Whether the tooltip is initially open. Use `open` for a controlled tooltip.                                                    |
| open                  | `boolean`                                                                    | -        | Whether the tooltip is currently open.                                                                                         |
| onOpenChange          | `(open: boolean, eventDetails: Tooltip.Root.ChangeEventDetails) => void`     | -        | Called when the tooltip opens or closes. Call `eventDetails.cancel()` to keep the current state.                               |
| onOpenChangeComplete  | `(open: boolean) => void`                                                    | -        | Called after the open or close animations finish.                                                                              |
| actionsRef            | `{ current: Tooltip.Root.Actions \| null }`                                  | -        | Receives imperative actions. `close()` closes the tooltip. `unmount()` ends a closing phase held by `preventUnmountOnClose()`. |
| defaultTriggerId      | `string \| null`                                                             | -        | ID of the trigger the tooltip is initially associated with. Use with `defaultOpen`.                                            |
| triggerId             | `string \| null`                                                             | -        | ID of the active trigger. Use with `open` for a controlled tooltip.                                                            |
| handle                | `Tooltip.Handle<Payload>`                                                    | -        | Links the root with detached triggers and allows imperative control.                                                           |
| trackCursorAxis       | `'none' \| 'x' \| 'y' \| 'both'`                                             | `'none'` | Which axis the tooltip follows the cursor on.                                                                                  |
| disabled              | `boolean`                                                                    | `false`  | Whether the tooltip is disabled. Disabling an open tooltip closes it.                                                          |
| disableHoverablePopup | `boolean`                                                                    | `false`  | Whether the tooltip closes as soon as the pointer leaves the trigger, instead of staying open over the popup.                  |
| children              | `JSX.Element \| ((state: { payload: Payload \| undefined }) => JSX.Element)` | -        | The tooltip content, or a function that receives the active trigger's payload.                                                 |

#### Root.ChangeEventDetails

```ts
type ChangeEventDetails = {
  reason: Tooltip.Root.ChangeEventReason;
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

The reasons a tooltip emits are `'trigger-hover'`, `'trigger-focus'`, `'trigger-press'`, `'outside-press'`, `'escape-key'`, `'imperative-action'` and `'none'`.

#### Root.Actions

```ts
type Actions = { close: () => void; unmount: () => void };
```

### Trigger

An element to attach the tooltip to. Renders a `<button>` element.

| Prop         | Type                                                                                                          | Default | Description                                                                                     |
| :----------- | :------------------------------------------------------------------------------------------------------------ | :------ | :---------------------------------------------------------------------------------------------- |
| handle       | `Tooltip.Handle<Payload>`                                                                                     | -       | Links a detached trigger with a tooltip.                                                        |
| payload      | `Payload`                                                                                                     | -       | A value passed to the tooltip when this trigger opens it.                                       |
| id           | `string`                                                                                                      | -       | ID of the trigger. Also used to match the root's `triggerId`.                                   |
| closeOnClick | `boolean`                                                                                                     | `true`  | Whether the tooltip closes when this trigger is pressed.                                        |
| disabled     | `boolean`                                                                                                     | `false` | Whether the tooltip ignores this trigger. Does not set the `disabled` attribute on the element. |
| delay        | `number`                                                                                                      | `600`   | How long to wait before opening on hover, in milliseconds.                                      |
| closeDelay   | `number`                                                                                                      | `0`     | How long to wait before closing, in milliseconds.                                               |
| class        | `string \| ((state: Tooltip.Trigger.State) => string \| undefined)`                                           | -       | Class for the element, or a function of the state.                                              |
| style        | `JSX.CSSProperties \| string \| ((state: Tooltip.Trigger.State) => JSX.CSSProperties \| string \| undefined)` | -       | Style for the element, or a function of the state.                                              |
| render       | `((props, state: Tooltip.Trigger.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element`        | -       | Replaces the rendered element. Prefer the function form, which also works with SSR.             |

A delay set on the trigger wins over the provider's delay.

| Attribute             | Description                                                                             |
| :-------------------- | :-------------------------------------------------------------------------------------- |
| data-popup-open       | Present when the tooltip is open and was opened by this trigger.                        |
| data-trigger-disabled | Present when the trigger is disabled, by its own `disabled` prop or by a disabled root. |

```ts
type TriggerState = { open: boolean };
```

### Portal

A portal element that moves the popup into `document.body`, or into `container`. Renders a `<div>` element with `data-base-ui-portal`. A portal inside another portal's content renders its `<div>` in place, since the top layer already lifts the popup. Nothing in the portal is rendered on the server.

| Prop        | Type                                                                            | Default | Description                                                 |
| :---------- | :------------------------------------------------------------------------------ | :------ | :---------------------------------------------------------- |
| container   | `Element \| ShadowRoot \| (() => Element \| ShadowRoot)`                        | -       | Where to mount the portal instead of `document.body`.       |
| keepMounted | `boolean`                                                                       | `false` | Accepted for compatibility. The popup always stays mounted. |
| children    | `JSX.Element`                                                                   | -       | The positioner.                                             |
| class       | `string \| ((state: Tooltip.Portal.State) => string \| undefined)`              | -       | Class for the element.                                      |
| style       | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element.                                      |
| render      | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                              |

### Positioner

Positions the tooltip against the trigger. Renders a `<div>` element with `popover="manual"`, placed in the top layer and positioned with CSS anchor positioning.

| Prop                  | Type                                                                                                      | Default                | Description                                                                                                                                                                                        |
| :-------------------- | :-------------------------------------------------------------------------------------------------------- | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| side                  | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'`                                | `'top'`                | Which side of the trigger to place the popup on. May flip to avoid collisions.                                                                                                                     |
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
| class                 | `string \| ((state: Tooltip.Positioner.State) => string \| undefined)`                                    | -                      | Class for the element, or a function of the state.                                                                                                                                                 |
| style                 | `JSX.CSSProperties \| string \| ((state) => ...)`                                                         | -                      | Style for the element, or a function of the state.                                                                                                                                                 |
| render                | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element`                           | -                      | Replaces the rendered element.                                                                                                                                                                     |

| Attribute          | Type                                                                       | Description                                                                 |
| :----------------- | :------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| data-open          | -                                                                          | Present when the tooltip is open.                                           |
| data-closed        | -                                                                          | Present when the tooltip is closed.                                         |
| data-anchor-hidden | -                                                                          | Present when the trigger is scrolled out of view or clipped by an ancestor. |
| data-side          | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup actually sits on, measured after flipping.               |
| data-align         | `'start' \| 'center' \| 'end'`                                             | The measured alignment relative to the side.                                |
| data-instant       | `'delay' \| 'focus' \| 'dismiss' \| 'trigger-change' \| 'tracking-cursor'` | Present when animations should be skipped.                                  |

| Variable              | Description                                                              |
| :-------------------- | :----------------------------------------------------------------------- |
| `--anchor-width`      | The trigger's width.                                                     |
| `--anchor-height`     | The trigger's height.                                                    |
| `--available-width`   | The width between the trigger and the edge of the viewport.              |
| `--available-height`  | The height between the trigger and the edge of the viewport.             |
| `--positioner-width`  | The positioner's width. Set `width` to it when animating size changes.   |
| `--positioner-height` | The positioner's height. Set `height` to it when animating size changes. |
| `--transform-origin`  | The point the popup is anchored to, for animations and transitions.      |

```ts
type PositionerState = {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  instant: string | undefined;
};
```

### Popup

A container for the tooltip contents. Renders a `<div>` element.

| Prop   | Type                                                                            | Default | Description                                        |
| :----- | :------------------------------------------------------------------------------ | :------ | :------------------------------------------------- |
| class  | `string \| ((state: Tooltip.Popup.State) => string \| undefined)`               | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute           | Type                                                                       | Description                                   |
| :------------------ | :------------------------------------------------------------------------- | :-------------------------------------------- |
| data-open           | -                                                                          | Present when the tooltip is open.             |
| data-closed         | -                                                                          | Present when the tooltip is closed.           |
| data-side           | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup sits on.                   |
| data-align          | `'start' \| 'center' \| 'end'`                                             | The alignment relative to the side.           |
| data-instant        | `'delay' \| 'focus' \| 'dismiss' \| 'trigger-change'`                      | Present when animations should be skipped.    |
| data-starting-style | -                                                                          | Present when the tooltip begins animating in. |
| data-ending-style   | -                                                                          | Present when the tooltip is animating out.    |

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
| class  | `string \| ((state: Tooltip.Arrow.State) => string \| undefined)`               | -       | Class for the element, or a function of the state. |
| style  | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state. |
| render | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                     |

| Attribute       | Type                                                                       | Description                                                                |
| :-------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| data-open       | -                                                                          | Present when the tooltip is open.                                          |
| data-closed     | -                                                                          | Present when the tooltip is closed.                                        |
| data-side       | `'top' \| 'bottom' \| 'left' \| 'right' \| 'inline-start' \| 'inline-end'` | The side the popup sits on.                                                |
| data-align      | `'start' \| 'center' \| 'end'`                                             | The alignment relative to the side.                                        |
| data-uncentered | -                                                                          | Present when `arrowPadding` keeps the arrow from centering on the trigger. |
| data-instant    | `'delay' \| 'focus' \| 'dismiss' \| 'trigger-change'`                      | Present when animations should be skipped.                                 |

```ts
type ArrowState = {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
  instant: string | undefined;
};
```

### Viewport

A container for animating content between triggers. Only needed when one tooltip is opened by several triggers, its content differs per trigger, and the switch is animated. Renders a `<div>` element.

When you use it, set `width: var(--positioner-width)` and `height: var(--positioner-height)` on the positioner, so its box keeps the measured size during the transition.

| Prop     | Type                                                                            | Default | Description                                            |
| :------- | :------------------------------------------------------------------------------ | :------ | :----------------------------------------------------- |
| children | `JSX.Element`                                                                   | -       | The content to render inside the transition container. |
| class    | `string \| ((state: Tooltip.Viewport.State) => string \| undefined)`            | -       | Class for the element, or a function of the state.     |
| style    | `JSX.CSSProperties \| string \| ((state) => ...)`                               | -       | Style for the element, or a function of the state.     |
| render   | `((props, state) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | -       | Replaces the rendered element.                         |

| Attribute                 | Type                                                       | Description                                                                 |
| :------------------------ | :--------------------------------------------------------- | :-------------------------------------------------------------------------- |
| data-activation-direction | `` `${'left' \| 'right' \| ''} ${'up' \| 'down' \| ''}` `` | Where the new trigger sits relative to the previous one.                    |
| data-transitioning        | -                                                          | Present while old and new content are both shown.                           |
| data-instant              | `'delay' \| 'focus' \| 'dismiss' \| 'trigger-change'`      | Present when animations should be skipped.                                  |
| data-current              | -                                                          | On the child that wraps the current or incoming content.                    |
| data-previous             | -                                                          | On the child that holds a copy of the outgoing content during a transition. |

| Variable         | Description                                                                                                         |
| :--------------- | :------------------------------------------------------------------------------------------------------------------ |
| `--popup-width`  | On the `data-previous` child, the popup's width with the previous content. Also set on the popup while it resizes.  |
| `--popup-height` | On the `data-previous` child, the popup's height with the previous content. Also set on the popup while it resizes. |

```ts
type ViewportState = {
  activationDirection: string | undefined;
  transitioning: boolean;
  instant: string | undefined;
};
```

### createHandle

Creates a handle that connects a `Tooltip.Root` with detached `Tooltip.Trigger` parts.

```ts
function createHandle<Payload = unknown>(): Tooltip.Handle<Payload>;
```

### Handle

Controls a tooltip imperatively and links detached triggers with a root. Pass it to the `handle` prop of the root and of every trigger outside it. Its methods only work while a root with this handle is mounted.

| Member            | Type                          | Description                                                                                      |
| :---------------- | :---------------------------- | :----------------------------------------------------------------------------------------------- |
| `open(triggerId)` | `(triggerId: string) => void` | Opens the tooltip anchored to the trigger with this id. Throws if no such trigger is registered. |
| `close()`         | `() => void`                  | Closes the tooltip.                                                                              |
| `isOpen`          | `boolean` (read only)         | Whether the tooltip is open. `false` while no root is attached.                                  |

Call the methods from event handlers or effects, not while rendering.

## Differences from Base UI

- The positioner is a native `popover="manual"` element in the top layer, placed with CSS anchor positioning instead of Floating UI. The browser flips sides through `position-try-fallbacks`, then a measure pass shifts the popup into `collisionBoundary` less `collisionPadding` like Floating UI's `shift` and `limitShift`, and moves the arrow and `--transform-origin` with it. `collisionAvoidance.align` set to `"flip"` shifts like `"shift"` and only swaps start and end when the browser's inline flip fits, `fallbackAxisSide` is not supported, and `disableAnchorTracking` only pauses the measure pass because the browser always tracks the anchor. `anchor` is accepted but has no effect.
- `sideOffset` and `alignOffset` take numbers only. Base UI also accepts a function.
- `positionMethod` defaults to `'fixed'` instead of `'absolute'`.
- The popup stays mounted while closed, as a hidden popover. The `keepMounted` prop of `Portal` has no effect. Nothing in the portal is rendered on the server.
- `container` takes an element or a function returning one. There is no ref object form.
- `data-instant` can also be `'trigger-change'` (popup and viewport) and `'tracking-cursor'` (positioner).
- Disabling an open tooltip closes it with the reason `'none'`. Base UI uses `'disabled'`.
- `Handle.open()` throws when no trigger with the given id is registered.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
