# Customization

How to customize the behavior of the components.

## Change events

Change events such as `onOpenChange`, `onValueChange` and `onPressedChange` belong to the components. A DOM event, an effect or an imperative call can cause them.

```ts
onOpenChange: (open, eventDetails) => void
onValueChange: (value, eventDetails) => void
onPressedChange: (pressed, eventDetails) => void
```

The second argument, `eventDetails`, tells you why the change happened and lets you change what happens next.

```ts
interface ChangeEventDetails {
  reason: string;
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  readonly isCanceled: boolean;
  readonly isPropagationAllowed: boolean;
}
```

- `reason` says why the change happened, such as `"trigger-press"`, `"outside-press"` or `"escape-key"`. Each component types its reasons as a union, so your editor completes them after `reason === "`.
- `event` is the DOM event that caused the change. Changes without one carry a placeholder `Event`.
- `trigger` is the trigger element involved, when there is one.
- `cancel()` stops the component from changing its own state.
- `allowPropagation()` lets the DOM event propagate where the component would stop it.
- `isCanceled` and `isPropagationAllowed` report whether those were called.

### Canceling a change

Call `cancel()` to keep the component as it is. This tooltip stays open when its trigger is pressed.

```tsx
<Tooltip.Root
  onOpenChange={(open, eventDetails) => {
    if (eventDetails.reason === "trigger-press") eventDetails.cancel();
  }}
>
  {/* ... */}
</Tooltip.Root>
```

The component stays uncontrolled, since its own state never updates. That is an alternative to controlling it with a signal and guarding each update.

### Allowing propagation

Combobox stops some key events from propagating, so that a parent popup does not react to the same key. `allowPropagation()` lets them through.

```tsx
<Combobox.Root
  onOpenChange={(open, eventDetails) => {
    if (eventDetails.reason === "escape-key") eventDetails.allowPropagation();
  }}
>
  {/* ... */}
</Combobox.Root>
```

Popups and dialogs receive Escape and the Android back gesture through `CloseWatcher`, not through a `keydown` listener. The browser closes only the newest open popup per request, so there is no key event for a parent to see and `allowPropagation()` changes nothing there.

## Preventing a component's own handler

Event handlers you pass to a part run before the part's own handler for the same event. Call `event.preventBaseUIHandler()` to skip the part's handler.

```tsx
<NumberField.Input
  onPaste={(event) => {
    event.preventBaseUIHandler();
  }}
/>
```

This is an escape hatch for cases without a prop to customize the behavior. It does not call `preventDefault()` or `stopPropagation()`. It only reaches handlers that the part merges with yours. Behavior a part wires with its own `addEventListener` is not affected.

## Controlling a component with a signal

Components are uncontrolled by default and manage their own state.

```tsx
<Dialog.Root>
  <Dialog.Trigger>Open</Dialog.Trigger>
</Dialog.Root>
```

To control one, pass the current value to its value prop, such as `open` or `value`, and update your signal from the matching change handler, such as `onOpenChange` or `onValueChange`. Pass the value (`open()`), not the accessor.

This dialog opens one second after the page settles, without a trigger.

```tsx
import { createSignal, onSettled } from "solid-js";
import { Dialog } from "@werkright/solid-base-ui/dialog";

export default function DelayedDialog() {
  const [open, setOpen] = createSignal(false);

  onSettled(() => {
    const timeout = setTimeout(() => setOpen(true), 1000);
    return () => clearTimeout(timeout);
  });

  return (
    <Dialog.Root open={open()} onOpenChange={(next) => setOpen(next)}>
      <Dialog.Portal>
        <Dialog.Popup>No trigger is needed in this case.</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

The signal also lets you read the component's state anywhere outside its root.

## Differences from Base UI

- Solid events are native DOM events, so `event.preventBaseUIHandler()` is added to the native event object. Base UI adds it to React's synthetic event and has no equivalent for native listeners.
- Changes without a DOM event carry a placeholder `Event` of type `base-ui`.
- Escape handling for popups and dialogs goes through `CloseWatcher`, so `allowPropagation()` with the reason `"escape-key"` only matters in Combobox.
- Controlled examples use signals (`open={open()}`) instead of `useState`, and effects use `onSettled` instead of `useEffect`.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
