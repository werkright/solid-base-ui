# Dialog

A popup that opens on top of the entire page.

## Example

```tsx
import { Dialog } from "@werkright/solid-base-ui/dialog";

export default function ExampleDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger class="button">View notifications</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop class="backdrop" />
        <Dialog.Popup class="popup">
          <div class="intro">
            <Dialog.Title class="title">Notifications</Dialog.Title>
            <Dialog.Description class="description">
              You are all caught up. Good job!
            </Dialog.Description>
          </div>
          <div class="actions">
            <Dialog.Close class="button">Close</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

```css
.button {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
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
  position: fixed;
  inset: 0;
  min-height: 100dvh;
  background-color: black;
  opacity: 0.2;
  transition: opacity 150ms;
}

@media (prefers-color-scheme: dark) {
  .backdrop {
    opacity: 0.5;
  }
}

.backdrop[data-starting-style],
.backdrop[data-ending-style] {
  opacity: 0;
}

.popup {
  box-sizing: border-box;
  position: fixed;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 24rem;
  max-width: calc(100vw - 3rem);
  margin-top: -2rem;
  padding: 1rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  transform: translate(-50%, -50%);
  transition:
    transform 100ms ease-out,
    opacity 100ms ease-out;
}

.popup[data-starting-style],
.popup[data-ending-style] {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.98);
}

.intro {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.title {
  margin: 0;
  font-size: 1rem;
  line-height: 1.5rem;
  font-weight: 700;
}

.description {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: light-dark(oklch(43.9% 0 0deg), oklch(70.8% 0 0deg));
}

.actions {
  display: flex;
  justify-content: end;
  gap: 0.75rem;
}
```

The colors use `light-dark()`, so set `color-scheme: light dark` on the page. The other examples on this page reuse these classes.

## Usage guidelines

Dialog does not support gestures. Use [Drawer](./drawer.md) when you need swipe gestures or snap points. A panel that slides in from the edge of the screen without gestures is a positioned Dialog.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Dialog } from "@werkright/solid-base-ui/dialog";

<Dialog.Root>
  <Dialog.Trigger />
  <Dialog.Portal>
    <Dialog.Backdrop />
    <Dialog.Viewport>
      <Dialog.Popup>
        <Dialog.Title />
        <Dialog.Description />
        <Dialog.Close />
      </Dialog.Popup>
    </Dialog.Viewport>
  </Dialog.Portal>
</Dialog.Root>;
```

## Examples

### State

By default Dialog is uncontrolled and manages its own state.

```tsx
<Dialog.Root>
  <Dialog.Trigger>Open</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Popup>
      <Dialog.Title>Example dialog</Dialog.Title>
      <Dialog.Close>Close</Dialog.Close>
    </Dialog.Popup>
  </Dialog.Portal>
</Dialog.Root>
```

Use `open` and `onOpenChange` to read or control the state, for example to open the dialog from another place in your app or to close it after a form was submitted.

```tsx
import { createSignal } from "solid-js";
import { Dialog } from "@werkright/solid-base-ui/dialog";

export default function ControlledDialog() {
  const [open, setOpen] = createSignal(false);
  return (
    <Dialog.Root open={open()} onOpenChange={(next) => setOpen(next)}>
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              await submitData();
              setOpen(false);
            }}
          >
            {/* fields */}
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

`onOpenChange` is also the place to run code when the dialog opens or closes. Prefer it over an effect that watches the open signal.

```tsx
<Dialog.Root
  open={open()}
  onOpenChange={(next) => {
    if (!next) doStuff();
    setOpen(next);
  }}
>
```

### Open from a menu

To open a dialog from a menu, control the dialog and open it from the `onClick` handler of a menu item.

```tsx
import { createSignal } from "solid-js";
import { Dialog } from "@werkright/solid-base-ui/dialog";
import { Menu } from "@werkright/solid-base-ui/menu";

export default function OpenFromMenu() {
  const [dialogOpen, setDialogOpen] = createSignal(false);
  return (
    <>
      <Menu.Root>
        <Menu.Trigger class="button">Playlist</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={8}>
            <Menu.Popup class="menu">
              <Menu.Item class="menu-item">Play</Menu.Item>
              <Menu.Item class="menu-item">Share</Menu.Item>
              <Menu.Item class="menu-item" onClick={() => setDialogOpen(true)}>
                Details
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Dialog.Root
        open={dialogOpen()}
        onOpenChange={(next) => setDialogOpen(next)}
      >
        <Dialog.Portal>
          <Dialog.Backdrop class="backdrop" />
          <Dialog.Popup class="popup">
            <div class="intro">
              <Dialog.Title class="title">Playlist details</Dialog.Title>
              <Dialog.Description class="description">
                This playlist contains 24 songs and was last updated today.
              </Dialog.Description>
            </div>
            <div class="actions">
              <Dialog.Close class="button">Close</Dialog.Close>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
```

### Nested dialogs

Dialogs nest normally. Use the `[data-nested-dialog-open]` selector and the `--nested-dialogs` CSS variable to style the parent while a child is open. Backdrops of nested dialogs are not rendered (unless `forceRender` is set), so the parent stays visible behind the child.

```tsx
<Dialog.Root>
  <Dialog.Trigger class="button">View notifications</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Backdrop class="backdrop" />
    <Dialog.Popup class="popup stacked">
      <div class="intro">
        <Dialog.Title class="title">Notifications</Dialog.Title>
        <Dialog.Description class="description">
          You are all caught up. Good job!
        </Dialog.Description>
      </div>
      <div class="actions">
        <Dialog.Root>
          <Dialog.Trigger class="button">Customize</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Popup class="popup stacked">
              <div class="intro">
                <Dialog.Title class="title">Customize notifications</Dialog.Title>
                <Dialog.Description class="description">
                  Review your settings here.
                </Dialog.Description>
              </div>
              <div class="actions">
                <Dialog.Close class="button">Close</Dialog.Close>
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </Dialog.Popup>
  </Dialog.Portal>
</Dialog.Root>
```

```css
.popup.stacked {
  transform: none;
  translate: -50% calc(-50% + 1.25rem * var(--nested-dialogs));
  scale: calc(1 - 0.1 * var(--nested-dialogs));
  transition:
    translate 100ms ease-out,
    scale 100ms ease-out,
    opacity 100ms ease-out;
}

.popup.stacked::after {
  content: "";
  position: absolute;
  inset: 0;
  background-color: rgb(0 0 0 / 0.05);
  opacity: 0;
  pointer-events: none;
  transition: opacity 100ms ease-out;
}

.popup.stacked[data-nested-dialog-open]::after {
  opacity: 1;
}

.popup.stacked[data-starting-style],
.popup.stacked[data-ending-style] {
  opacity: 0;
  transform: none;
  translate: -50% calc(-50% + 0.25rem + 1.25rem * var(--nested-dialogs));
  scale: 0.96;
}
```

### Close confirmation

A nested confirmation dialog opens when text in the parent dialog would be discarded. Both dialogs are controlled. The confirmation opens when the parent's `onOpenChange` receives a close request, so it appears for a backdrop click, the Esc key and the close button alike.

```tsx
import { createSignal } from "solid-js";
import { AlertDialog } from "@werkright/solid-base-ui/alert-dialog";
import { Dialog } from "@werkright/solid-base-ui/dialog";

export default function CloseConfirmation() {
  const [dialogOpen, setDialogOpen] = createSignal(false);
  const [confirmationOpen, setConfirmationOpen] = createSignal(false);
  const [text, setText] = createSignal("");

  return (
    <Dialog.Root
      open={dialogOpen()}
      onOpenChange={(next) => {
        if (!next && text()) {
          setConfirmationOpen(true);
        } else {
          setText("");
          setDialogOpen(next);
        }
      }}
    >
      <Dialog.Trigger class="button">New post</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop class="backdrop" />
        <Dialog.Popup class="popup stacked">
          <Dialog.Title id="new-post-title" class="title">
            New post
          </Dialog.Title>
          <form
            class="intro"
            onSubmit={(event) => {
              event.preventDefault();
              setDialogOpen(false);
            }}
          >
            <textarea
              aria-labelledby="new-post-title"
              required
              class="textarea"
              placeholder="What's on your mind?"
              value={text()}
              onInput={(event) => setText(event.currentTarget.value)}
            />
            <div class="actions">
              <Dialog.Close class="button">Cancel</Dialog.Close>
              <button type="submit" class="button">
                Post
              </button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>

      <AlertDialog.Root
        open={confirmationOpen()}
        onOpenChange={(next) => setConfirmationOpen(next)}
      >
        <AlertDialog.Portal>
          <AlertDialog.Popup class="popup stacked">
            <div class="intro">
              <AlertDialog.Title class="title">Discard post?</AlertDialog.Title>
              <AlertDialog.Description class="description">
                Your post will be lost.
              </AlertDialog.Description>
            </div>
            <div class="actions">
              <AlertDialog.Close class="button">Go back</AlertDialog.Close>
              <button
                type="button"
                class="button"
                onClick={() => {
                  setConfirmationOpen(false);
                  setDialogOpen(false);
                }}
              >
                Discard
              </button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </Dialog.Root>
  );
}
```

```css
.textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 8rem;
  padding: 0.5rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  border-radius: 0;
  font: inherit;
  font-size: 0.875rem;
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: inherit;
}
```

### Custom focus management

`initialFocus` and `finalFocus` on `<Dialog.Popup>` choose where focus goes when the dialog opens and closes. Pass an element, a `{ current }` ref object, `false` to leave focus where it is, or a function that receives the interaction type (`"mouse"`, `"touch"`, `"pen"` or `"keyboard"`) and returns one of these.

```tsx
import { createSignal } from "solid-js";
import { Dialog } from "@werkright/solid-base-ui/dialog";

export default function FocusManagement() {
  const [feedback, setFeedback] = createSignal<HTMLInputElement>();
  const [after, setAfter] = createSignal<HTMLButtonElement>();

  return (
    <div class="actions">
      <Dialog.Root>
        <Dialog.Trigger class="button">Open feedback</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop class="backdrop" />
          <Dialog.Popup
            class="popup"
            initialFocus={feedback()}
            finalFocus={after()}
          >
            <Dialog.Title class="title">Feedback form</Dialog.Title>
            <label>
              Full name
              <input placeholder="Enter your name" />
            </label>
            <label>
              Feedback
              <input ref={setFeedback} required placeholder="Enter your feedback" />
            </label>
            <div class="actions">
              <Dialog.Close class="button">Close</Dialog.Close>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <button ref={setAfter} type="button" class="button">
        Final focus
      </button>
    </div>
  );
}
```

Without `initialFocus` focus moves to the first tabbable element in the popup, or to the popup itself when the dialog was opened by touch. Without `finalFocus` focus returns to the trigger.

### Outside scroll dialog

Use `<Dialog.Viewport>` as a scrollable container around `<Dialog.Popup>` when the popup may grow past the bottom of the screen.

```tsx
<Dialog.Root>
  <Dialog.Trigger class="button">Open long dialog</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Backdrop class="backdrop" />
    <Dialog.Viewport class="scroll-viewport">
      <Dialog.Popup class="scroll-popup">
        <Dialog.Title class="title">Terms</Dialog.Title>
        {/* long content */}
        <Dialog.Close class="button">Close</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Viewport>
  </Dialog.Portal>
</Dialog.Root>
```

```css
.scroll-viewport {
  position: fixed;
  inset: 0;
  overflow-y: auto;
  display: flex;
  justify-content: center;
  padding: 3rem 1rem;
}

.scroll-popup {
  box-sizing: border-box;
  width: 100%;
  max-width: 40rem;
  height: max-content;
  padding: 1.5rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  transition: opacity 150ms;
}

.scroll-popup[data-starting-style],
.scroll-popup[data-ending-style] {
  opacity: 0;
}
```

### Placing elements outside the popup

To show elements that look like they sit outside the colored popup area (such as a close button above it), keep them inside `<Dialog.Popup>` and give a child element the popup styles. They stay in the tab order and are announced correctly. Give the popup `pointer-events: none` and the inner content `pointer-events: auto`, so clicks on the backdrop still dismiss.

```tsx
<Dialog.Root>
  <Dialog.Trigger class="button">Open dialog</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Backdrop class="backdrop" />
    <Dialog.Viewport class="uncontained-viewport">
      <Dialog.Popup class="uncontained-popup">
        <Dialog.Close class="button floating-close" aria-label="Close">
          X
        </Dialog.Close>
        <div class="uncontained-panel" />
      </Dialog.Popup>
    </Dialog.Viewport>
  </Dialog.Portal>
</Dialog.Root>
```

```css
.uncontained-viewport {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 3rem 1rem;
}

.uncontained-popup {
  position: relative;
  display: flex;
  justify-content: center;
  width: 100%;
  height: 100%;
  max-width: 70rem;
  pointer-events: none;
  transition: opacity 150ms;
}

.uncontained-popup[data-starting-style],
.uncontained-popup[data-ending-style] {
  opacity: 0;
}

.floating-close {
  position: absolute;
  top: -2.5rem;
  right: 0;
  pointer-events: auto;
}

.uncontained-panel {
  width: 100%;
  height: 100%;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  pointer-events: auto;
}
```

### Detached triggers

A trigger can live inside or outside `<Dialog.Root>`. When defining the dialog next to its trigger is not practical, create a handle with `Dialog.createHandle()` and pass it to the root and to every trigger.

The handle's methods (`open()`, `openWithPayload()`, `close()`) only work while a `<Dialog.Root>` with that handle is mounted. Calls made before a root attaches or after it unmounts are ignored, and a root always mounts with fresh state.

```tsx
const demoDialog = Dialog.createHandle();

<Dialog.Trigger handle={demoDialog}>Open</Dialog.Trigger>

<Dialog.Root handle={demoDialog}>
  {/* ... */}
</Dialog.Root>
```

### Multiple triggers

One dialog can be opened by several triggers, either several `<Dialog.Trigger>` parts inside the root or several detached triggers sharing a handle.

```tsx
<Dialog.Root>
  <Dialog.Trigger>Trigger 1</Dialog.Trigger>
  <Dialog.Trigger>Trigger 2</Dialog.Trigger>
  {/* ... */}
</Dialog.Root>
```

A trigger can pass a `payload`. Give `<Dialog.Root>` a function as its child to render content from the payload of the trigger that opened it. Type the payload through the handle's type argument. Read `context.payload` inside JSX so it stays reactive.

```tsx
import { Show } from "solid-js";
import { Dialog } from "@werkright/solid-base-ui/dialog";

const demoDialog = Dialog.createHandle<{ text: string }>();

export default function PayloadDialog() {
  return (
    <>
      <Dialog.Trigger handle={demoDialog} payload={{ text: "Trigger 1" }}>
        Trigger 1
      </Dialog.Trigger>
      <Dialog.Trigger handle={demoDialog} payload={{ text: "Trigger 2" }}>
        Trigger 2
      </Dialog.Trigger>

      <Dialog.Root handle={demoDialog}>
        {(context) => (
          <Dialog.Portal>
            <Dialog.Popup>
              <Dialog.Title>Dialog</Dialog.Title>
              <Show when={context.payload}>
                {(payload) => (
                  <Dialog.Description>
                    This has been opened by {payload().text}
                  </Dialog.Description>
                )}
              </Show>
            </Dialog.Popup>
          </Dialog.Portal>
        )}
      </Dialog.Root>
    </>
  );
}
```

### Controlled mode with multiple triggers

With `open` and `onOpenChange` on the root, track the active trigger with the `triggerId` prop on the root and the `id` prop on each trigger. There is no `onTriggerIdChange`. The second argument of `onOpenChange` carries the `trigger` element that caused the change.

```tsx
import { Show, createSignal } from "solid-js";
import { Dialog } from "@werkright/solid-base-ui/dialog";

const demoDialog = Dialog.createHandle<number>();

export default function ControlledTriggers() {
  const [open, setOpen] = createSignal(false);
  const [triggerId, setTriggerId] = createSignal<string | null>(null);

  return (
    <>
      <div class="actions">
        <Dialog.Trigger class="button" handle={demoDialog} id="trigger-1" payload={1}>
          Open 1
        </Dialog.Trigger>
        <Dialog.Trigger class="button" handle={demoDialog} id="trigger-2" payload={2}>
          Open 2
        </Dialog.Trigger>
        <button
          type="button"
          class="button"
          onClick={() => {
            setTriggerId("trigger-2");
            setOpen(true);
          }}
        >
          Open programmatically
        </button>
      </div>

      <Dialog.Root
        handle={demoDialog}
        open={open()}
        triggerId={triggerId()}
        onOpenChange={(next, details) => {
          setOpen(next);
          setTriggerId(details.trigger?.id ?? null);
        }}
      >
        {(context) => (
          <Dialog.Portal>
            <Dialog.Backdrop class="backdrop" />
            <Dialog.Popup class="popup">
              <Show when={context.payload !== undefined}>
                <Dialog.Title class="title">Dialog {context.payload}</Dialog.Title>
              </Show>
              <div class="actions">
                <Dialog.Close class="button">Close</Dialog.Close>
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        )}
      </Dialog.Root>
    </>
  );
}
```

## API reference

Every part that renders an element also accepts the attributes of that element. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Root

Groups all parts of the dialog. Does not render its own element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| defaultOpen | `boolean` | `false` | Whether the dialog is initially open. Use `open` for a controlled dialog. |
| open | `boolean` | | Whether the dialog is currently open. |
| onOpenChange | `(open: boolean, eventDetails: Dialog.Root.ChangeEventDetails) => void` | | Called when the dialog is opened or closed. |
| onOpenChangeComplete | `(open: boolean) => void` | | Called after the open or close animations finished. |
| modal | `boolean \| "trap-focus"` | `true` | `true` traps focus, locks page scroll and makes the rest of the page inert. `false` allows interaction with the rest of the page. `"trap-focus"` traps focus but keeps page scroll and outside pointer interaction. |
| disablePointerDismissal | `boolean` | `false` | Prevents closing on outside presses. For non modal dialogs it also prevents closing when focus moves outside. |
| actionsRef | `{ current: Dialog.Root.Actions \| null }` | | Receives imperative actions. `close()` closes the dialog. `unmount()` ends the closing phase after an externally controlled exit animation (call `eventDetails.preventUnmountOnClose()` in `onOpenChange` first). |
| handle | `Dialog.Handle<Payload>` | | Connects detached triggers. Create it with `Dialog.createHandle()`. |
| triggerId | `string \| null` | | ID of the active trigger in a controlled dialog. Not needed when uncontrolled. |
| defaultTriggerId | `string \| null` | | ID of the initially active trigger, used with `defaultOpen`. |
| children | `JSX.Element \| ((context: { payload: Payload \| undefined }) => JSX.Element)` | | The content, or a function that receives the payload of the active trigger. |

`Dialog.Root.Actions` is `{ unmount: () => void; close: () => void }`.

`Dialog.Root.ChangeEventReason` is one of `"trigger-press"`, `"outside-press"`, `"escape-key"`, `"close-press"`, `"focus-out"`, `"imperative-action"` or `"none"`.

`Dialog.Root.ChangeEventDetails` has these fields.

| Field | Type | Description |
| :--- | :--- | :--- |
| reason | `Dialog.Root.ChangeEventReason` | What caused the change. |
| event | `Event` | The DOM event behind the change. |
| trigger | `Element \| undefined` | The trigger element involved, if any. |
| cancel | `() => void` | Cancels the change. The dialog keeps its current state. |
| isCanceled | `boolean` | Whether `cancel()` was called. |
| allowPropagation | `() => void` | Allows the event to propagate where it would be stopped. |
| isPropagationAllowed | `boolean` | Whether `allowPropagation()` was called. |
| preventUnmountOnClose | `() => void` | Keeps the popup mounted until `actionsRef.current.unmount()` is called. |

### Trigger

A button that opens the dialog. Renders a `<button>` element with `aria-haspopup="dialog"`, `aria-expanded` and, while open, `aria-controls`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| handle | `Dialog.Handle<Payload>` | | Connects a trigger rendered outside the root. |
| payload | `Payload` | | A value passed to the dialog when this trigger opens it. |
| id | `string` | generated | ID of the trigger, also used as the active trigger ID with the root's `triggerId`. |
| disabled | `boolean` | `false` | Whether the trigger is disabled. |
| nativeButton | `boolean` | `true` | Set to `false` when `render` replaces the button with a non button element. |

| Data attribute | Description |
| :--- | :--- |
| `data-popup-open` | Present when the dialog is open and was opened by this trigger. |
| `data-disabled` | Present when the trigger is disabled. |

`Dialog.Trigger.State` is `{ disabled: boolean; open: boolean }`.

### Portal

Moves the popup into the top layer. Renders a `<dialog>` element appended to `<body>`, shown with `showModal()` for a modal dialog and `show()` otherwise. Accepts `class` and `style` but not `render`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| container | `HTMLElement \| ShadowRoot \| { current: HTMLElement \| ShadowRoot \| null } \| null` | `document.body` | A parent element to render the portal into. |
| keepMounted | `boolean` | `false` | Whether to keep the portal in the DOM while the dialog is closed. |

### Backdrop

An overlay displayed beneath the popup. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| forceRender | `boolean` | `false` | Renders the backdrop even when the dialog is nested in another dialog. |

| Data attribute | Description |
| :--- | :--- |
| `data-open` | Present when the dialog is open. |
| `data-closed` | Present when the dialog is closed. |
| `data-starting-style` | Present when the dialog begins animating in. |
| `data-ending-style` | Present when the dialog is animating out. |

`Dialog.Backdrop.State` is `{ open: boolean; transitionStatus: "starting" | "ending" | undefined }`.

### Viewport

A positioning container for the popup that can be made scrollable. Renders a `<div>` element. Has `pointer-events: none` while the dialog is closed.

| Data attribute | Description |
| :--- | :--- |
| `data-open` | Present when the dialog is open. |
| `data-closed` | Present when the dialog is closed. |
| `data-nested` | Present when the dialog is nested within another dialog. |
| `data-nested-dialog-open` | Present when the dialog has other open dialogs nested within it. |
| `data-starting-style` | Present when the dialog begins animating in. |
| `data-ending-style` | Present when the dialog is animating out. |

`Dialog.Viewport.State` is the same as `Dialog.Popup.State`.

### Popup

A container for the dialog contents. Renders a `<div>` element with `role="dialog"`, `aria-modal` when modal, and `aria-labelledby` and `aria-describedby` pointing at the title and description.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| initialFocus | `boolean \| HTMLElement \| { current: HTMLElement \| null } \| ((openType: InteractionType) => boolean \| HTMLElement \| null \| void)` | | The element to focus when the dialog opens. `true` or unset uses the default (first tabbable element, or the popup when opened by touch). `false` leaves focus alone. |
| finalFocus | `boolean \| HTMLElement \| { current: HTMLElement \| null } \| ((closeType: InteractionType) => boolean \| HTMLElement \| null \| void)` | | The element to focus when the dialog closes. `true` or unset returns focus to the trigger. `false` leaves focus alone. |

`InteractionType` is `"mouse" | "touch" | "pen" | "keyboard"`.

| Data attribute | Description |
| :--- | :--- |
| `data-open` | Present when the dialog is open. |
| `data-closed` | Present when the dialog is closed. |
| `data-nested` | Present when the dialog is nested within another dialog. |
| `data-nested-dialog-open` | Present when the dialog has other open dialogs nested within it. |
| `data-starting-style` | Present when the dialog begins animating in. |
| `data-ending-style` | Present when the dialog is animating out. |

| CSS variable | Type | Description |
| :--- | :--- | :--- |
| `--nested-dialogs` | `number` | How many dialogs are open nested within this one. |

`Dialog.Popup.State` is `{ open: boolean; transitionStatus: "starting" | "ending" | undefined; nested: boolean; nestedDialogOpen: boolean }`.

### Title

A heading that labels the dialog. Renders an `<h2>` element. Its `id` (given or generated) becomes the popup's `aria-labelledby`. Accepts `class`, `style` and `render`.

### Description

A paragraph with additional information about the dialog. Renders a `<p>` element. Its `id` (given or generated) becomes the popup's `aria-describedby`. Accepts `class`, `style` and `render`.

### Close

A button that closes the dialog. Renders a `<button>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| disabled | `boolean` | `false` | Whether the button is disabled. |
| nativeButton | `boolean` | `true` | Set to `false` when `render` replaces the button with a non button element. |

| Data attribute | Description |
| :--- | :--- |
| `data-disabled` | Present when the button is disabled. |

`Dialog.Close.State` is `{ disabled: boolean }`.

### createHandle

`Dialog.createHandle<Payload>()` returns a new `Dialog.Handle<Payload>` that connects a `Dialog.Root` with detached `Dialog.Trigger` parts.

### Handle

Controls a dialog imperatively. Pass it to the `handle` prop of the root and of triggers rendered outside it. Methods only take effect while a root with this handle is mounted. Call them from event handlers, not while rendering.

| Member | Type | Description |
| :--- | :--- | :--- |
| isOpen | `boolean` (read only) | Whether the dialog is open. `false` while no root is attached. |
| open | `(triggerId: string \| null) => void` | Opens the dialog, optionally on behalf of the trigger with this ID. |
| openWithPayload | `(payload: Payload) => void` | Opens the dialog with a payload, without an associated trigger. |
| close | `() => void` | Closes the dialog. |

## Differences from Base UI

- `class` replaces `className`. `render` also accepts a tag name, and its JSX element form only works in the browser. Use the function form for server rendered parts.
- `Dialog.Portal` renders a `<dialog>` element in the top layer instead of a `<div>`. A modal dialog uses `showModal()`, so the browser makes the rest of the page inert and traps focus. Popups opened inside the dialog (menus, selects) mount into the same `<dialog>`. The portal does not accept `render`.
- Esc and the Android back gesture are handled through the native `cancel` event and `CloseWatcher`. Both report the reason `"escape-key"`.
- `actionsRef`, `container`, `initialFocus` and `finalFocus` take a plain `{ current }` object instead of a React ref. `initialFocus` and `finalFocus` also accept an element directly.
- `InteractionType` has no empty string member.
- The render function child of `Dialog.Root` receives a context object. Read `context.payload` inside JSX instead of destructuring it, so it stays reactive.
- Popup content is not rendered on the server, as in Base UI.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
