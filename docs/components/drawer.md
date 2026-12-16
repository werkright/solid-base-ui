# Drawer

A panel that slides in from the edge of the screen.

## Example

```tsx
import { Drawer } from "@werkright/solid-base-ui/drawer";

export default function ExampleDrawer() {
  return (
    <Drawer.Root swipeDirection="right">
      <Drawer.Trigger class="button">Open drawer</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop class="backdrop" />
        <Drawer.Viewport class="viewport-right">
          <Drawer.Popup class="popup-right">
            <Drawer.Content class="content">
              <Drawer.Title class="title">Drawer</Drawer.Title>
              <Drawer.Description class="description">
                This is a drawer that slides in from the side. You can swipe to
                dismiss it.
              </Drawer.Description>
              <div class="actions">
                <Drawer.Close class="button">Close</Drawer.Close>
              </div>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
```

```css
.button {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 2rem;
  padding: 0 0.75rem;
  margin: 0;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  font: inherit;
  font-size: 0.875rem;
  line-height: 1;
  white-space: nowrap;
  color: light-dark(oklch(14.5% 0 0deg), white);
  user-select: none;
}

.button:hover:not([data-disabled]) {
  background-color: light-dark(oklch(97% 0 0deg), oklch(26.9% 0 0deg));
}

.button:focus-visible {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}

.backdrop {
  --backdrop-opacity: 0.2;
  position: fixed;
  inset: 0;
  min-height: 100dvh;
  background-color: black;
  opacity: calc(var(--backdrop-opacity) * (1 - var(--drawer-swipe-progress)));
  transition: opacity 450ms cubic-bezier(0.32, 0.72, 0, 1);
}

@media (prefers-color-scheme: dark) {
  .backdrop {
    --backdrop-opacity: 0.7;
  }
}

.backdrop[data-starting-style],
.backdrop[data-ending-style] {
  opacity: 0;
}

.backdrop[data-swiping] {
  transition-duration: 0ms;
}

.backdrop[data-ending-style] {
  transition-duration: calc(var(--drawer-swipe-strength) * 400ms);
}

.viewport-right {
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: flex-end;
}

.popup-right {
  --bleed: 3rem;
  box-sizing: border-box;
  width: calc(20rem + var(--bleed));
  max-width: calc(100vw - 3rem + var(--bleed));
  height: 100%;
  padding: 1.5rem;
  padding-right: calc(1.5rem + var(--bleed));
  margin-right: calc(-1 * var(--bleed));
  border-left: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  outline: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  transform: translateX(var(--drawer-swipe-movement-x));
  transition: transform 450ms cubic-bezier(0.32, 0.72, 0, 1);
  will-change: transform;
}

.popup-right[data-starting-style],
.popup-right[data-ending-style] {
  transform: translateX(calc(100% - var(--bleed) + 2px));
}

.popup-right[data-ending-style] {
  transition-duration: calc(var(--drawer-swipe-strength) * 400ms);
}

.content {
  width: 100%;
  max-width: 32rem;
  margin: 0 auto;
}

.title {
  margin: 0 0 0.25rem;
  font-size: 1rem;
  line-height: 1.5rem;
  font-weight: 700;
}

.description {
  margin: 0 0 1.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: light-dark(oklch(43.9% 0 0deg), oklch(70.8% 0 0deg));
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}
```

The colors use `light-dark()`, so set `color-scheme: light dark` on the page. The other examples on this page reuse these classes.

## Usage guidelines

Drawer extends [Dialog](./dialog.md) with swipe gestures, snap points and indent effects. If you need none of these, use Dialog. A panel that slides in from the edge without gestures is a positioned Dialog.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Drawer } from "@werkright/solid-base-ui/drawer";

<Drawer.Provider>
  <Drawer.IndentBackground />
  <Drawer.Indent>
    <Drawer.Root>
      <Drawer.Trigger />
      <Drawer.SwipeArea />
      <Drawer.Portal>
        <Drawer.Backdrop />
        <Drawer.Viewport>
          <Drawer.Popup>
            <Drawer.Content>
              <Drawer.Title />
              <Drawer.Description />
              <Drawer.Close />
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </Drawer.Indent>
</Drawer.Provider>;
```

The drawer is dismissed by swiping in `swipeDirection`. With a mouse, a swipe never starts on buttons, links, form controls, labels or inside `<Drawer.Content>`, so text in the content stays selectable. Add `data-base-ui-swipe-ignore` to any descendant to opt it out of swipe dismissal for all input types. While a touch starts inside a scrollable element, the drawer only follows the finger once that element is scrolled to its edge.

Use `<Drawer.VirtualKeyboardProvider>` when a bottom sheet contains form fields and you want the drawer to keep the focused field above the software keyboard. Drawers without it are unaffected.

## Examples

### State

By default Drawer is uncontrolled and manages its own state. Use `open` and `onOpenChange` to read or control it.

```tsx
import { createSignal } from "solid-js";
import { Drawer } from "@werkright/solid-base-ui/drawer";

export default function ControlledDrawer() {
  const [open, setOpen] = createSignal(false);
  return (
    <Drawer.Root open={open()} onOpenChange={(next) => setOpen(next)}>
      <Drawer.Trigger>Open</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup>
            <Drawer.Content>
              <Drawer.Title>Example drawer</Drawer.Title>
              <Drawer.Close>Close</Drawer.Close>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
```

### Position

Your styles position the drawer. `swipeDirection` defaults to `"down"` for bottom sheets. Use `"up"`, `"left"` or `"right"` for the other edges. This bottom sheet extends below the screen by a bleed, so a fast swipe up never shows a gap.

```tsx
<Drawer.Root>
  <Drawer.Trigger class="button">Open bottom drawer</Drawer.Trigger>
  <Drawer.Portal>
    <Drawer.Backdrop class="backdrop" />
    <Drawer.Viewport class="viewport-bottom">
      <Drawer.Popup class="popup-bottom">
        <div class="handle" />
        <Drawer.Content class="content">
          <Drawer.Title class="title">Notifications</Drawer.Title>
          <Drawer.Description class="description">
            You are all caught up. Good job!
          </Drawer.Description>
          <div class="actions">
            <Drawer.Close class="button">Close</Drawer.Close>
          </div>
        </Drawer.Content>
      </Drawer.Popup>
    </Drawer.Viewport>
  </Drawer.Portal>
</Drawer.Root>
```

```css
.viewport-bottom {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.popup-bottom {
  --bleed: 3rem;
  box-sizing: border-box;
  width: 100%;
  max-height: calc(80vh + var(--bleed));
  margin-bottom: calc(-1 * var(--bleed));
  padding: 1rem 1.5rem calc(1.5rem + env(safe-area-inset-bottom, 0px) + var(--bleed));
  border-top: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  outline: none;
  overflow-y: auto;
  overscroll-behavior: contain;
  transform: translateY(var(--drawer-swipe-movement-y));
  transition: transform 450ms cubic-bezier(0.32, 0.72, 0, 1);
}

.popup-bottom[data-swiping] {
  user-select: none;
}

.popup-bottom[data-starting-style],
.popup-bottom[data-ending-style] {
  transform: translateY(calc(100% - var(--bleed) + 2px));
}

.popup-bottom[data-ending-style] {
  transition-duration: calc(var(--drawer-swipe-strength) * 400ms);
}

.handle {
  width: 3rem;
  height: 0.25rem;
  margin: 0 auto 1rem;
  background-color: light-dark(oklch(87% 0 0deg), oklch(37.1% 0 0deg));
}
```

### Snap points

`snapPoints` snaps a bottom sheet to preset heights. Numbers from 0 to 1 are fractions of the viewport height, numbers above 1 are pixels, and strings take `px` or `rem` units (`"148px"`, `"30rem"`). The first snap point is active by default.

```tsx
import { createSignal } from "solid-js";
import { Drawer } from "@werkright/solid-base-ui/drawer";

const snapPoints = ["31rem", 1];

export default function SnapPointsDrawer() {
  const [snapPoint, setSnapPoint] = createSignal<Drawer.Root.SnapPoint | null>(
    snapPoints[0],
  );
  return (
    <Drawer.Root
      snapPoints={snapPoints}
      snapPoint={snapPoint()}
      onSnapPointChange={(next) => setSnapPoint(next)}
    >
      <Drawer.Trigger class="button">Open snap drawer</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop class="backdrop" />
        <Drawer.Viewport class="viewport-bottom">
          <Drawer.Popup class="popup-snap">
            <div class="snap-header">
              <div class="handle" />
              <Drawer.Title class="title">Snap points</Drawer.Title>
            </div>
            <Drawer.Content class="snap-body">
              <Drawer.Description class="description">
                Drag the sheet to snap between a compact peek and a near full
                height view.
              </Drawer.Description>
              {/* long content */}
              <Drawer.Close class="button">Close</Drawer.Close>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
```

Apply the snap point offset in your styles for vertical drawers.

```css
.popup-snap {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: calc(100dvh - 1rem);
  min-height: 0;
  border-top: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  outline: none;
  touch-action: none;
  padding-bottom: max(
    0px,
    calc(var(--drawer-snap-point-offset) + var(--drawer-swipe-movement-y))
  );
  transform: translateY(
    calc(var(--drawer-snap-point-offset) + var(--drawer-swipe-movement-y))
  );
  transition: transform 450ms cubic-bezier(0.32, 0.72, 0, 1);
}

.popup-snap[data-starting-style],
.popup-snap[data-ending-style] {
  padding-bottom: 0;
  transform: translateY(calc(100% + 2px));
}

.snap-header {
  flex-shrink: 0;
  padding: 0.875rem 1.5rem 1rem;
  text-align: center;
  touch-action: none;
  user-select: none;
}

.snap-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: auto;
  padding: 1rem 1.5rem calc(1.5rem + env(safe-area-inset-bottom, 0px));
}
```

By default a fast swipe can skip snap points. Set `snapToSequentialPoints` to turn off this velocity based skipping, so drag distance alone picks the target (a long drag can still pass several points).

### Nested drawers

Drawers nest like dialogs. Use the `[data-nested-drawer-open]` selector and the `--nested-drawers` CSS variable to style a drawer while a nested drawer is open. `--drawer-height` and `--drawer-frontmost-height` help when stacked drawers have different heights. See [Stacking and animations](#stacking-and-animations) for the CSS.

### Virtual keyboard aware

Wrap the contents of a bottom sheet with form fields in `<Drawer.VirtualKeyboardProvider>`. When the software keyboard opens, the provider measures it through the visual viewport, scrolls so the focused field stays visible, and sets `--drawer-keyboard-inset` on the Viewport.

- Keep the popup frame stable. Place header and footer content outside a plain scrollable body.
- To lift a footer that holds its own input, reserve a footer slot below the scroll area and offset it by `var(--drawer-keyboard-inset, 0px)`.
- Always include the `0px` fallback. The variable is only set while the keyboard is open.

```tsx
<Drawer.Root>
  <Drawer.VirtualKeyboardProvider>
    <Drawer.Trigger>Add comment</Drawer.Trigger>
    <Drawer.Portal>{/* ... */}</Drawer.Portal>
  </Drawer.VirtualKeyboardProvider>
</Drawer.Root>
```

### Indent effect

Wrap your app in `<Drawer.Provider>` and put `<Drawer.IndentBackground>` and `<Drawer.Indent>` at the top of your tree to scale the page down while any drawer is open. Every `<Drawer.Root>` inside the provider reports its open state, and the indent parts get `data-active` while one is open.

```tsx
import { createSignal } from "solid-js";
import { Drawer } from "@werkright/solid-base-ui/drawer";

export default function IndentDrawer() {
  const [container, setContainer] = createSignal<HTMLDivElement>();
  return (
    <Drawer.Provider>
      <div ref={setContainer} class="indent-frame">
        <Drawer.IndentBackground class="indent-background" />
        <Drawer.Indent class="indent">
          <Drawer.Root modal={false}>
            <Drawer.Trigger class="button">Open drawer</Drawer.Trigger>
            <Drawer.Portal container={container()}>
              <Drawer.Backdrop class="backdrop" />
              <Drawer.Viewport class="viewport-bottom">
                <Drawer.Popup class="popup-bottom">
                  <Drawer.Content class="content">
                    <Drawer.Title class="title">Notifications</Drawer.Title>
                    <Drawer.Close class="button">Close</Drawer.Close>
                  </Drawer.Content>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Indent>
      </div>
    </Drawer.Provider>
  );
}
```

```css
.indent-frame {
  position: relative;
  overflow: hidden;
}

.indent-background {
  position: absolute;
  inset: 0;
  background-color: black;
}

.indent {
  position: relative;
  min-height: 20rem;
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  transform-origin: center top;
  transition:
    transform 400ms cubic-bezier(0.32, 0.72, 0, 1),
    border-radius 250ms cubic-bezier(0.32, 0.72, 0, 1);
}

.indent[data-active] {
  border-radius: calc(1rem * (1 - var(--drawer-swipe-progress)))
    calc(1rem * (1 - var(--drawer-swipe-progress))) 0 0;
  transform: scale(calc(0.98 + 0.02 * var(--drawer-swipe-progress)))
    translateY(calc(0.5rem * (1 - var(--drawer-swipe-progress))));
}
```

The demo portals into its own frame and uses `position: absolute` there, so it works inside a page. In an app, leave out `container` and use `position: fixed` like the other examples.

### Non modal

Set `modal={false}` to opt out of focus trapping and page scroll locking, and `disablePointerDismissal` to keep the drawer open on outside clicks.

```tsx
<Drawer.Root modal={false} disablePointerDismissal>
  {/* ... */}
</Drawer.Root>
```

### Swipe to open

Place `<Drawer.SwipeArea>` along the edge of the viewport to open the drawer with a swipe. It swipes in the direction opposite to the root's `swipeDirection` unless you set its own `swipeDirection`.

```tsx
<Drawer.Root swipeDirection="right" modal={false}>
  <Drawer.SwipeArea class="swipe-area" />
  <Drawer.Portal>
    <Drawer.Backdrop class="backdrop" />
    <Drawer.Viewport class="viewport-right">
      <Drawer.Popup class="popup-right">
        <Drawer.Content class="content">
          <Drawer.Title class="title">Library</Drawer.Title>
          <Drawer.Close class="button">Close</Drawer.Close>
        </Drawer.Content>
      </Drawer.Popup>
    </Drawer.Viewport>
  </Drawer.Portal>
</Drawer.Root>
```

```css
.swipe-area {
  position: fixed;
  inset-block: 0;
  right: 0;
  width: 2.5rem;
}
```

### Close confirmation

A confirmation dialog opens when text in the drawer would be discarded. Both are controlled. Call `eventDetails.cancel()` in `onOpenChange` to keep the drawer open while the confirmation shows. This covers backdrop clicks, the Esc key, close buttons and swipe dismissal alike.

```tsx
import { createSignal } from "solid-js";
import { AlertDialog } from "@werkright/solid-base-ui/alert-dialog";
import { Drawer } from "@werkright/solid-base-ui/drawer";

export default function DrawerCloseConfirmation() {
  const [drawerOpen, setDrawerOpen] = createSignal(false);
  const [confirmationOpen, setConfirmationOpen] = createSignal(false);
  const [text, setText] = createSignal("");

  return (
    <Drawer.Root
      swipeDirection="right"
      open={drawerOpen()}
      onOpenChange={(next, eventDetails) => {
        if (!next && text()) {
          eventDetails.cancel();
          setConfirmationOpen(true);
          return;
        }
        if (!next) setText("");
        setDrawerOpen(next);
      }}
    >
      <Drawer.Trigger class="button">New post</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop class="backdrop" />
        <Drawer.Viewport class="viewport-right">
          <Drawer.Popup class="popup-right">
            <Drawer.Content class="content">
              <Drawer.Title id="drawer-post-title" class="title">
                New post
              </Drawer.Title>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  setText("");
                  setDrawerOpen(false);
                }}
              >
                <textarea
                  aria-labelledby="drawer-post-title"
                  required
                  value={text()}
                  onInput={(event) => setText(event.currentTarget.value)}
                />
                <div class="actions">
                  <Drawer.Close class="button">Cancel</Drawer.Close>
                  <button type="submit" class="button">
                    Post
                  </button>
                </div>
              </form>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>

      <AlertDialog.Root
        open={confirmationOpen()}
        onOpenChange={(next) => setConfirmationOpen(next)}
      >
        <AlertDialog.Portal>
          <AlertDialog.Popup class="alert-popup">
            <AlertDialog.Title class="title">Discard post?</AlertDialog.Title>
            <AlertDialog.Description class="description">
              Your post will be lost.
            </AlertDialog.Description>
            <div class="actions">
              <AlertDialog.Close class="button">Go back</AlertDialog.Close>
              <button
                type="button"
                class="button"
                onClick={() => {
                  setConfirmationOpen(false);
                  setText("");
                  setDrawerOpen(false);
                }}
              >
                Discard
              </button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </Drawer.Root>
  );
}
```

### Detached triggers

A trigger can live inside or outside `<Drawer.Root>`. Create a handle with `Drawer.createHandle()` and pass it to the root and every trigger. The handle's methods (`open()`, `openWithPayload()`, `close()`) only work while a root with that handle is mounted. Calls made before a root attaches or after it unmounts are ignored, and a root always mounts with fresh state.

A trigger can pass a `payload`, and a function child of the root renders content from it. Read `context.payload` inside JSX.

```tsx
const demoDrawer = Drawer.createHandle<{ title: string }>();

<Drawer.Trigger handle={demoDrawer} payload={{ title: "Profile" }}>
  Profile
</Drawer.Trigger>
<Drawer.Trigger handle={demoDrawer} payload={{ title: "Settings" }}>
  Settings
</Drawer.Trigger>

<Drawer.Root handle={demoDrawer}>
  {(context) => (
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup>
          <Drawer.Content>
            <Drawer.Title>{context.payload?.title}</Drawer.Title>
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  )}
</Drawer.Root>
```

### Stacking and animations

Animate opening, closing, swiping and nested stacking with CSS transitions or animations. `data-starting-style` is set when a drawer starts to open and `data-ending-style` when it starts to close.

`--nested-drawers` gives the stack depth. The frontmost drawer has `0`.

```css
.popup-bottom {
  --stack-step: 0.05;
  --stack-scale: calc(1 - (var(--nested-drawers) * var(--stack-step)));
  transform: translateY(var(--drawer-swipe-movement-y)) scale(var(--stack-scale));
}
```

When stacked drawers have different heights, `--drawer-height` and `--drawer-frontmost-height` keep collapsed drawers aligned with the frontmost one.

```css
.popup-bottom {
  --bleed: 3rem;
  --stack-height: max(
    0px,
    calc(var(--drawer-frontmost-height, var(--drawer-height)) - var(--bleed))
  );
  height: var(--drawer-height, auto);
}

.popup-bottom[data-nested-drawer-open] {
  height: calc(var(--stack-height) + var(--bleed));
  overflow: hidden;
}
```

`data-nested-drawer-open` marks drawers behind the frontmost one. Combine it with `data-nested-drawer-swiping` to hide parent content but keep it visible while the nested drawer is swiped.

```css
.content {
  transition: opacity 300ms;
}

.popup-bottom[data-nested-drawer-open] .content {
  opacity: 0;
}

.popup-bottom[data-nested-drawer-open][data-nested-drawer-swiping] .content {
  opacity: 1;
}
```

`--drawer-swipe-movement-x`, `--drawer-swipe-movement-y` and `--drawer-snap-point-offset` give smooth drag and snap offsets. `data-swipe-direction` with `data-ending-style` animates the dismissal direction.

```css
.popup[data-swipe-direction="right"] {
  transform: translateX(var(--drawer-swipe-movement-x));
}

.popup[data-swipe-direction="down"] {
  transform: translateY(
    calc(var(--drawer-snap-point-offset) + var(--drawer-swipe-movement-y))
  );
}

.popup[data-ending-style][data-swipe-direction="right"] {
  transform: translateX(100%);
}

.popup[data-ending-style][data-swipe-direction="down"] {
  transform: translateY(100%);
}
```

`--drawer-swipe-progress` fades the backdrop during a swipe, and `--drawer-swipe-strength` scales the release transition by swipe velocity.

```css
.backdrop {
  --backdrop-opacity: 0.2;
  opacity: calc(var(--backdrop-opacity) * (1 - var(--drawer-swipe-progress)));
}

.popup[data-ending-style],
.backdrop[data-ending-style] {
  transition-duration: calc(var(--drawer-swipe-strength) * 400ms);
}

.popup[data-swiping],
.backdrop[data-swiping] {
  transition-duration: 0ms;
}
```

The swipe variables are registered with `CSS.registerProperty` (not inherited, with `0px`, `0` or `1` as initial value), so a transform that uses them is valid before the first swipe.

## API reference

Every part that renders an element also accepts the attributes of that element. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Provider

Shares whether any drawer inside it is open, for the indent parts. Does not render its own element. Takes only `children`.

### IndentBackground

A background layer placed before `<Drawer.Indent>`. Renders a `<div>` element.

| Data attribute | Description |
| :--- | :--- |
| `data-active` | Present when a drawer inside the nearest `Drawer.Provider` is open. |
| `data-inactive` | Present when no drawer inside the provider is open. |

`Drawer.IndentBackground.State` is `{ active: boolean }`.

### Indent

A wrapper for your app's main UI. Renders a `<div>` element with the same data attributes and state as IndentBackground.

| CSS variable | Type | Description |
| :--- | :--- | :--- |
| `--drawer-swipe-progress` | `number` | Swipe progress of the open drawer, from `0` to `1`. |
| `--drawer-height` | `length` | Height of the frontmost open drawer, set while one is measured. |

### Root

Groups all parts of the drawer. Does not render its own element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| defaultOpen | `boolean` | `false` | Whether the drawer is initially open. Use `open` for a controlled drawer. |
| open | `boolean` | | Whether the drawer is currently open. |
| onOpenChange | `(open: boolean, eventDetails: Drawer.Root.ChangeEventDetails) => void` | | Called when the drawer is opened or closed. |
| onOpenChangeComplete | `(open: boolean) => void` | | Called after the open or close animations finished. |
| swipeDirection | `"up" \| "down" \| "left" \| "right"` | `"down"` | The swipe direction that dismisses the drawer. |
| snapPoints | `Drawer.Root.SnapPoint[]` | | Heights a bottom sheet snaps to. Numbers from 0 to 1 are viewport fractions, larger numbers are pixels, strings take `px` or `rem`. |
| defaultSnapPoint | `Drawer.Root.SnapPoint \| null` | first snap point | The initial snap point when uncontrolled. |
| snapPoint | `Drawer.Root.SnapPoint \| null` | | The active snap point, for a controlled snap point. |
| onSnapPointChange | `(snapPoint: Drawer.Root.SnapPoint \| null, eventDetails: Drawer.Root.SnapPointChangeEventDetails) => void` | | Called when the snap point changes. Closing resets it to the default snap point. |
| snapToSequentialPoints | `boolean` | `false` | Turns off velocity based snap skipping, so drag distance picks the next snap point. |
| modal | `boolean \| "trap-focus"` | `true` | `true` traps focus, locks page scroll and makes the rest of the page inert. `false` allows interaction with the rest of the page. `"trap-focus"` traps focus but keeps page scroll and outside pointer interaction. |
| disablePointerDismissal | `boolean` | `false` | Prevents closing on outside presses. For non modal drawers it also prevents closing when focus moves outside. |
| actionsRef | `{ current: Drawer.Root.Actions \| null }` | | Receives imperative actions. `close()` closes the drawer. `unmount()` ends the closing phase after an externally controlled exit animation (call `eventDetails.preventUnmountOnClose()` in `onOpenChange` first). |
| handle | `Drawer.Handle<Payload>` | | Connects detached triggers. Create it with `Drawer.createHandle()`. |
| triggerId | `string \| null` | | ID of the active trigger in a controlled drawer. |
| defaultTriggerId | `string \| null` | | ID of the initially active trigger, used with `defaultOpen`. |
| children | `JSX.Element \| ((context: { payload: Payload \| undefined }) => JSX.Element)` | | The content, or a function that receives the payload of the active trigger. |

`Drawer.Root.SnapPoint` is `number | string`. `Drawer.Root.Actions` is `{ unmount: () => void; close: () => void }`.

`Drawer.Root.ChangeEventReason` is one of `"trigger-press"`, `"outside-press"`, `"escape-key"`, `"close-watcher"`, `"close-press"`, `"focus-out"`, `"imperative-action"`, `"swipe"` or `"none"`. `"close-watcher"` is a close request without an Esc press, such as the Android back gesture. `Drawer.Root.SnapPointChangeEventReason` is the same union.

`Drawer.Root.ChangeEventDetails` has the fields `reason`, `event`, `trigger`, `cancel()`, `isCanceled`, `allowPropagation()`, `isPropagationAllowed` and `preventUnmountOnClose()`, described on the [Dialog](./dialog.md#root) page. `Drawer.Root.SnapPointChangeEventDetails` has the same fields without `preventUnmountOnClose()`.

### Trigger

A button that opens the drawer. Renders a `<button>` element. It is the same part as `Dialog.Trigger`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| handle | `Drawer.Handle<Payload>` | | Connects a trigger rendered outside the root. |
| payload | `Payload` | | A value passed to the drawer when this trigger opens it. |
| id | `string` | generated | ID of the trigger, also used with the root's `triggerId`. |
| disabled | `boolean` | `false` | Whether the trigger is disabled. |
| nativeButton | `boolean` | `true` | Set to `false` when `render` replaces the button with a non button element. |

| Data attribute | Description |
| :--- | :--- |
| `data-popup-open` | Present when the drawer is open and was opened by this trigger. |
| `data-disabled` | Present when the trigger is disabled. |

### SwipeArea

An invisible area that opens the drawer with a swipe. Renders a `<div>` element with `aria-hidden="true"` and a `touch-action` across the swipe axis.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| swipeDirection | `"up" \| "down" \| "left" \| "right"` | opposite of the root's | The swipe direction that opens the drawer. |
| disabled | `boolean` | `false` | Whether the swipe area is disabled. |

| Data attribute | Description |
| :--- | :--- |
| `data-open` | Present when the drawer is open. |
| `data-closed` | Present when the drawer is closed. |
| `data-swiping` | Present while the area is being swiped. |
| `data-swipe-direction` | The swipe direction that opens the drawer. |
| `data-disabled` | Present when the swipe area is disabled. |

`Drawer.SwipeArea.State` is `{ open: boolean; swiping: boolean; swipeDirection: "up" | "down" | "left" | "right"; disabled: boolean }`.

### VirtualKeyboardProvider

Keeps a focused field of a bottom drawer above the software keyboard. Place it inside `Drawer.Root`. Does not render its own element. Takes only `children`.

### Portal

Moves the drawer into the top layer. Renders a `<dialog>` element appended to `<body>`, shown with `showModal()` for a modal drawer and `show()` otherwise. Accepts `class` and `style` but not `render`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| container | `HTMLElement \| ShadowRoot \| { current: HTMLElement \| ShadowRoot \| null } \| null` | `document.body` | A parent element to render the portal into. |
| keepMounted | `boolean` | `false` | Whether to keep the portal in the DOM while the drawer is closed. |

### Backdrop

An overlay displayed beneath the popup. Renders a `<div>` element. Has `pointer-events: none` while the drawer is closed.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| forceRender | `boolean` | `false` | Renders the backdrop even when the drawer is nested. |

| Data attribute | Description |
| :--- | :--- |
| `data-open` | Present when the drawer is open. |
| `data-closed` | Present when the drawer is closed. |
| `data-starting-style` | Present when the drawer begins animating in. |
| `data-ending-style` | Present when the drawer is animating out. |
| `data-swiping` | Present while the drawer is being swiped. |
| `data-swipe-dismiss` | Present when the drawer was dismissed by a swipe. |

| CSS variable | Type | Description |
| :--- | :--- | :--- |
| `--drawer-swipe-progress` | `number` | Swipe progress toward dismissal, from `0` to `1`. |
| `--drawer-swipe-strength` | `number` | Scalar from `0.1` to `1` for the release transition duration. |
| `--drawer-height` | `length` | Height of the frontmost drawer, set during a swipe. |

`Drawer.Backdrop.State` is `{ open: boolean; transitionStatus: "starting" | "ending" | undefined }`.

### Viewport

A positioning container for the popup. It also handles the dismiss swipe. Renders a `<div>` element. Has `pointer-events: none` while the drawer is closed.

| Data attribute | Description |
| :--- | :--- |
| `data-open` | Present when the drawer is open. |
| `data-closed` | Present when the drawer is closed. |
| `data-nested` | Present when the drawer is nested within another drawer or dialog. |
| `data-starting-style` | Present when the drawer begins animating in. |
| `data-ending-style` | Present when the drawer is animating out. |

| CSS variable | Type | Description |
| :--- | :--- | :--- |
| `--drawer-keyboard-inset` | `length` | Software keyboard inset from the bottom of the layout viewport. Only set inside `Drawer.VirtualKeyboardProvider` while the keyboard is open. |

`Drawer.Viewport.State` is `{ open: boolean; transitionStatus: "starting" | "ending" | undefined; nested: boolean; nestedDialogOpen: boolean }`.

### Popup

A container for the drawer contents. Renders a `<div>` element with `role="dialog"`, `aria-modal` when modal, and `aria-labelledby` and `aria-describedby` pointing at the title and description.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| initialFocus | `boolean \| HTMLElement \| { current: HTMLElement \| null } \| ((openType: InteractionType) => boolean \| HTMLElement \| null \| void)` | | The element to focus when the drawer opens. `true` or unset focuses the popup. `false` leaves focus alone. |
| finalFocus | `boolean \| HTMLElement \| { current: HTMLElement \| null } \| ((closeType: InteractionType) => boolean \| HTMLElement \| null \| void)` | | The element to focus when the drawer closes. `true` or unset returns focus to the trigger. `false` leaves focus alone. |

`InteractionType` is `"mouse" | "touch" | "pen" | "keyboard"`.

| Data attribute | Description |
| :--- | :--- |
| `data-open` | Present when the drawer is open. |
| `data-closed` | Present when the drawer is closed. |
| `data-starting-style` | Present when the drawer begins animating in. |
| `data-ending-style` | Present when the drawer is animating out. |
| `data-expanded` | Present when the active snap point is `1` (full height). |
| `data-nested` | Present when the drawer is nested within another drawer or dialog. |
| `data-nested-drawer-open` | Present when a nested drawer is open. |
| `data-nested-drawer-swiping` | Present while a nested drawer is being swiped. |
| `data-swipe-direction` | The dismiss direction, `up`, `down`, `left` or `right`. |
| `data-swiping` | Present while the drawer is being swiped. |
| `data-swipe-dismiss` | Present when the drawer was dismissed by a swipe. |

| CSS variable | Type | Description |
| :--- | :--- | :--- |
| `--nested-drawers` | `number` | Number of nested drawers that are open. |
| `--drawer-height` | `length` | Height of the popup, set while a nested drawer is open or the drawer is closing. |
| `--drawer-frontmost-height` | `length` | Height of the frontmost open drawer in the nested stack. |
| `--drawer-snap-point-offset` | `length` | Offset of the active snap point for translating a vertical drawer. |
| `--drawer-swipe-movement-x` | `length` | Swipe movement on the X axis. |
| `--drawer-swipe-movement-y` | `length` | Swipe movement on the Y axis. |
| `--drawer-swipe-strength` | `number` | Scalar from `0.1` to `1` for the release transition duration. |
| `--drawer-swipe-progress` | `number` | Swipe progress of a nested drawer, from `0` to `1`. |

`Drawer.Popup.State` is `{ open: boolean; transitionStatus: "starting" | "ending" | undefined; expanded: boolean; nested: boolean; nestedDrawerOpen: boolean; nestedDrawerSwiping: boolean; swipeDirection: "up" | "down" | "left" | "right"; swiping: boolean }`.

### Content

A container for the drawer contents. Renders a `<div>` element with `data-drawer-content`. With a mouse, a swipe never starts inside it, so its text stays selectable. Accepts `class`, `style` and `render`.

### Title

A heading that labels the drawer. Renders an `<h2>` element referenced by the popup's `aria-labelledby`. Same part as `Dialog.Title`.

### Description

A paragraph with additional information about the drawer. Renders a `<p>` element referenced by the popup's `aria-describedby`. Same part as `Dialog.Description`.

### Close

A button that closes the drawer. Renders a `<button>` element. Accepts `disabled` and `nativeButton`, and sets `data-disabled` when disabled. Same part as `Dialog.Close`.

### createHandle

`Drawer.createHandle<Payload>()` returns a new `Drawer.Handle<Payload>`.

### Handle

Controls a drawer imperatively. Methods only take effect while a root with this handle is mounted. Call them from event handlers, not while rendering.

| Member | Type | Description |
| :--- | :--- | :--- |
| isOpen | `boolean` (read only) | Whether the drawer is open. `false` while no root is attached. |
| open | `(triggerId: string \| null) => void` | Opens the drawer, optionally on behalf of the trigger with this ID. |
| openWithPayload | `(payload: Payload) => void` | Opens the drawer with a payload, without an associated trigger. |
| close | `() => void` | Closes the drawer. |

## Differences from Base UI

- `class` replaces `className`. `render` also accepts a tag name, and its JSX element form only works in the browser. Use the function form for server rendered parts.
- `Drawer.Portal` renders a `<dialog>` element in the top layer instead of a `<div>`. A modal drawer uses `showModal()`, so the browser makes the rest of the page inert and traps focus. The portal does not accept `render`.
- Esc arrives through the native `cancel` event (reason `"escape-key"`), the Android back gesture through `CloseWatcher` (reason `"close-watcher"`).
- `data-base-ui-swipe-ignore` opts an element out of swipe dismissal for every axis. The `x` and `y` values that limit it to one touch axis are not supported. `data-swipe-ignore` works as an alias.
- Without `initialFocus`, a drawer focuses its popup on open, never the first tabbable element.
- Extra attributes and variables that Base UI does not document. Backdrop sets `data-swiping`, `data-swipe-dismiss`, `--drawer-swipe-strength` and `--drawer-height`. Popup sets `data-nested` and `--drawer-swipe-progress`. Indent sets `--drawer-swipe-progress` and `--drawer-height`. Indent and IndentBackground set `data-inactive`.
- The swipe CSS variables are registered with `CSS.registerProperty`, so they are not inherited by descendants of the popup.
- `actionsRef`, `container`, `initialFocus` and `finalFocus` take a plain `{ current }` object instead of a React ref. `initialFocus` and `finalFocus` also accept an element directly. `InteractionType` has no empty string member.
- The render function child of `Drawer.Root` receives a context object. Read `context.payload` inside JSX instead of destructuring it.
- Popup content is not rendered on the server, as in Base UI.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
