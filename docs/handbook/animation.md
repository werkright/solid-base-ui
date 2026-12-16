# Animation

How to animate the components with CSS transitions, CSS animations or the Web Animations API.

Each component exposes data attributes for its states, plus a few attributes made for animation. When a popup or panel closes, the component waits for every running animation on it before hiding it, so exit animations play in full.

## CSS transitions

Use these attributes to transition a part when it shows or hides.

- `[data-starting-style]` is the style to transition from. It is set for the first frame after the part shows.
- `[data-ending-style]` is the style to transition to. It is set while the part closes.

Transitions are recommended over CSS animations, because a transition can be reversed midway. If the user closes a popup before it finished opening, a transition animates smoothly back to the closed state.

```css
.popup {
  box-sizing: border-box;
  padding: 1rem 1.5rem;
  background-color: canvas;
  transform-origin: var(--transform-origin);
  transition:
    transform 150ms,
    opacity 150ms;

  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
    transform: scale(0.9);
  }
}
```

## CSS animations

Use these attributes for keyframe animations.

- `[data-open]` is set while the part is visible.
- `[data-closed]` is set while the part is hidden or closing.

```css
@keyframes scale-in {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes scale-out {
  from {
    opacity: 1;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(0.9);
  }
}

.popup[data-open] {
  animation: scale-in 250ms ease-out;
}

.popup[data-closed] {
  animation: scale-out 250ms ease-in;
}
```

## Animating height

Collapsible and Accordion panels set `--collapsible-panel-height` and `--accordion-panel-height` (and the matching `-width` variables) to the measured size of their content. Transition `height` to that variable.

```css
.panel {
  overflow: hidden;
  height: var(--collapsible-panel-height);
  transition: height 150ms ease-out;

  &[data-starting-style],
  &[data-ending-style] {
    height: 0;
  }
}
```

`calc-size()` and `interpolate-size` would make the measurement unnecessary, but they ship in Chrome only, so the panels measure in JavaScript.

## JavaScript animations

When a part closes, the component collects `element.getAnimations({ subtree: true })` on it and hides the part once all of them finished. This covers CSS transitions, CSS animations and animations started with the [Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API), on any property. Start an animation with `element.animate()` from `onOpenChange` and the popup stays visible until it ends.

```tsx
import { Popover } from "@werkright/solid-base-ui/popover";

const frames = [
  { opacity: 0, scale: "0.8" },
  { opacity: 1, scale: "1" },
];

export default function AnimatedPopover() {
  let popup: HTMLDivElement | undefined;

  const play = (open: boolean) => {
    if (!popup) return;
    for (const animation of popup.getAnimations()) animation.cancel();
    popup.animate(frames, {
      duration: 150,
      easing: open ? "ease-out" : "ease-in",
      direction: open ? "normal" : "reverse",
      fill: "forwards",
    });
  };

  return (
    <Popover.Root onOpenChange={(open) => play(open)}>
      <Popover.Trigger>Trigger</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8}>
          <Popover.Popup ref={popup}>Popup</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
```

`onOpenChange` runs before the state changes and may be canceled. If you call `eventDetails.cancel()` in the same handler, skip the animation too. Libraries that animate through the Web Animations API are detected the same way. Libraries that animate by writing inline styles every frame are not, so use manual unmounting with them.

### Manual unmounting

Use this when the popup should stay in its closing phase until something other than an animation finishes, such as a request.

Call `eventDetails.preventUnmountOnClose()` in `onOpenChange` when the popup closes. Then call `unmount()` on the `actionsRef` passed to `<Root>` when you are done. That ends the closing phase and `onOpenChangeComplete(false)` runs.

```tsx
import { Popover } from "@werkright/solid-base-ui/popover";

export default function SavingPopover(props: { save: () => Promise<void> }) {
  const actions: { current: Popover.Root.Actions | null } = { current: null };

  return (
    <Popover.Root
      actionsRef={actions}
      onOpenChange={(open, eventDetails) => {
        if (open) return;
        eventDetails.preventUnmountOnClose();
        void props.save().then(() => actions.current?.unmount());
      }}
    >
      <Popover.Trigger>Edit</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup class="popup">Changes are saved when this closes.</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
```

`unmount()` also finishes any animation still running on the popup.

## Enter animations with `@starting-style`

`data-starting-style` works in every supported browser and is the documented hook. Native `@starting-style` also works for the enter half, since popups are shown with `showPopover()` and dialogs with `showModal()`. For the exit half you still need `data-ending-style` or `data-closed`, because Firefox does not transition `display` and the `overlay` property is Chrome only.

## Differences from Base UI

- Base UI detects CSS animations, and Motion animations that include `opacity`. Here every animation from `getAnimations({ subtree: true })` on the closing part holds it open, whatever property it animates. Manual unmounting is therefore needed less often.
- The Base UI page shows Motion for React (`motion.div` in `render`, `<AnimatePresence>`). Motion's React components do not apply to Solid. Use CSS or the Web Animations API as shown above.
- Popover, Menu, Context Menu, Menubar, Navigation Menu, Tooltip and Preview Card keep their Positioner and Popup in the DOM on the client while closed. The closed popover is hidden by the browser's `[popover]` style. `keepMounted` on their Portal is accepted for compatibility and changes nothing. Combobox, Autocomplete, Dialog, AlertDialog and Drawer unmount their popup when closed unless `keepMounted` is set, like Base UI. Select unmounts its popup when closed, and its Portal has no `keepMounted`, as in Base UI.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
