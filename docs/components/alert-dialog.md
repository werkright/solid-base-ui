# Alert Dialog

A dialog that requires a user response to proceed.

## Example

```tsx
import { AlertDialog } from "@werkright/solid-base-ui/alert-dialog";

export default function ExampleAlertDialog() {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger data-color="red" class="button">
        Discard draft
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop class="backdrop" />
        <AlertDialog.Popup class="popup">
          <div class="intro">
            <AlertDialog.Title class="title">Discard draft?</AlertDialog.Title>
            <AlertDialog.Description class="description">
              You can't undo this action.
            </AlertDialog.Description>
          </div>
          <div class="actions">
            <AlertDialog.Close class="button">Cancel</AlertDialog.Close>
            <AlertDialog.Close data-color="red" class="button">
              Discard
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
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

.button[data-color="red"] {
  color: light-dark(oklch(50.5% 0.213 27.518deg), oklch(70.4% 0.191 22.216deg));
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

An alert dialog is always modal and has `role="alertdialog"`. Clicking outside does not close it. Only the Esc key, a close button or your own code do.

## Anatomy

Import the component and assemble its parts.

```tsx
import { AlertDialog } from "@werkright/solid-base-ui/alert-dialog";

<AlertDialog.Root>
  <AlertDialog.Trigger />
  <AlertDialog.Portal>
    <AlertDialog.Backdrop />
    <AlertDialog.Viewport>
      <AlertDialog.Popup>
        <AlertDialog.Title />
        <AlertDialog.Description />
        <AlertDialog.Close />
      </AlertDialog.Popup>
    </AlertDialog.Viewport>
  </AlertDialog.Portal>
</AlertDialog.Root>;
```

## Examples

### Open from a menu

To open an alert dialog from a menu, control its state and open it from the `onClick` handler of a menu item.

```tsx
import { createSignal } from "solid-js";
import { AlertDialog } from "@werkright/solid-base-ui/alert-dialog";
import { Menu } from "@werkright/solid-base-ui/menu";

export default function OpenFromMenu() {
  const [dialogOpen, setDialogOpen] = createSignal(false);
  return (
    <>
      <Menu.Root>
        <Menu.Trigger class="button">Song</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={8}>
            <Menu.Popup class="menu">
              <Menu.Item class="menu-item">Add to library</Menu.Item>
              <Menu.Item class="menu-item">Add to playlist</Menu.Item>
              <Menu.Item class="menu-item" onClick={() => setDialogOpen(true)}>
                Delete
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <AlertDialog.Root
        open={dialogOpen()}
        onOpenChange={(next) => setDialogOpen(next)}
      >
        <AlertDialog.Portal>
          <AlertDialog.Backdrop class="backdrop" />
          <AlertDialog.Popup class="popup">
            <div class="intro">
              <AlertDialog.Title class="title">Delete song?</AlertDialog.Title>
              <AlertDialog.Description class="description">
                You can't undo this action.
              </AlertDialog.Description>
            </div>
            <div class="actions">
              <AlertDialog.Close class="button">Cancel</AlertDialog.Close>
              <AlertDialog.Close data-color="red" class="button">
                Delete
              </AlertDialog.Close>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
```

### Close confirmation

An alert dialog works well as a confirmation that opens when text in a parent dialog would be discarded. Both dialogs are controlled, and the confirmation opens when the parent's `onOpenChange` receives a close request. See [Dialog close confirmation](./dialog.md#close-confirmation) for the full example.

Use the `[data-nested-dialog-open]` selector and the `--nested-dialogs` CSS variable to style the parent dialog while the confirmation is open. Backdrops of nested dialogs are not rendered, so the parent stays visible behind the one on top.

### Detached triggers

A trigger can live inside or outside `<AlertDialog.Root>`. When defining the alert dialog next to its trigger is not practical, create a handle with `AlertDialog.createHandle()` and pass it to the root and to every trigger.

The handle's methods (`open()`, `openWithPayload()`, `close()`) only work while an `<AlertDialog.Root>` with that handle is mounted. Calls made before a root attaches or after it unmounts are ignored, and a root always mounts with fresh state.

```tsx
const demoAlertDialog = AlertDialog.createHandle();

<AlertDialog.Trigger handle={demoAlertDialog}>Open</AlertDialog.Trigger>

<AlertDialog.Root handle={demoAlertDialog}>
  {/* ... */}
</AlertDialog.Root>
```

### Multiple triggers

One alert dialog can be opened by several triggers, either several `<AlertDialog.Trigger>` parts inside the root or several detached triggers sharing a handle. A trigger can pass a `payload`, and a function child of the root renders content from it. Type the payload through the handle's type argument and read `context.payload` inside JSX.

```tsx
import { Show } from "solid-js";
import { AlertDialog } from "@werkright/solid-base-ui/alert-dialog";

const demoAlertDialog = AlertDialog.createHandle<{ message: string }>();

export default function PayloadAlertDialog() {
  return (
    <>
      <AlertDialog.Trigger handle={demoAlertDialog} payload={{ message: "Trigger 1" }}>
        Trigger 1
      </AlertDialog.Trigger>
      <AlertDialog.Trigger handle={demoAlertDialog} payload={{ message: "Trigger 2" }}>
        Trigger 2
      </AlertDialog.Trigger>

      <AlertDialog.Root handle={demoAlertDialog}>
        {(context) => (
          <AlertDialog.Portal>
            <AlertDialog.Popup>
              <AlertDialog.Title>Alert dialog</AlertDialog.Title>
              <Show when={context.payload}>
                {(payload) => (
                  <AlertDialog.Description>
                    Confirming {payload().message}
                  </AlertDialog.Description>
                )}
              </Show>
              <AlertDialog.Close>Close</AlertDialog.Close>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        )}
      </AlertDialog.Root>
    </>
  );
}
```

### Controlled mode with multiple triggers

With `open` and `onOpenChange` on the root, track the active trigger with the `triggerId` prop on the root and the `id` prop on each trigger. The second argument of `onOpenChange` carries the `trigger` element that caused the change.

```tsx
import { createSignal } from "solid-js";
import { AlertDialog } from "@werkright/solid-base-ui/alert-dialog";

const demoAlertDialog = AlertDialog.createHandle<number>();

export default function ControlledTriggers() {
  const [open, setOpen] = createSignal(false);
  const [triggerId, setTriggerId] = createSignal<string | null>(null);

  return (
    <>
      <AlertDialog.Trigger class="button" handle={demoAlertDialog} id="trigger-1" payload={1}>
        Delete 1
      </AlertDialog.Trigger>
      <AlertDialog.Trigger class="button" handle={demoAlertDialog} id="trigger-2" payload={2}>
        Delete 2
      </AlertDialog.Trigger>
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

      <AlertDialog.Root
        handle={demoAlertDialog}
        open={open()}
        triggerId={triggerId()}
        onOpenChange={(next, details) => {
          setOpen(next);
          setTriggerId(details.trigger?.id ?? null);
        }}
      >
        {(context) => (
          <AlertDialog.Portal>
            <AlertDialog.Backdrop class="backdrop" />
            <AlertDialog.Popup class="popup">
              <AlertDialog.Title class="title">
                Delete item {context.payload}?
              </AlertDialog.Title>
              <div class="actions">
                <AlertDialog.Close class="button">Cancel</AlertDialog.Close>
                <AlertDialog.Close data-color="red" class="button">
                  Delete
                </AlertDialog.Close>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        )}
      </AlertDialog.Root>
    </>
  );
}
```

## API reference

Every part that renders an element also accepts the attributes of that element. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

All parts except Root and the handle are the same components as [Dialog](./dialog.md), so their props, data attributes and CSS variables are listed there in full. The tables below repeat the essentials.

### Root

Groups all parts of the alert dialog. Does not render its own element. Unlike `Dialog.Root` it has no `modal` or `disablePointerDismissal` prop, because an alert dialog is always modal and never closes on outside presses.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| defaultOpen | `boolean` | `false` | Whether the dialog is initially open. Use `open` for a controlled dialog. |
| open | `boolean` | | Whether the dialog is currently open. |
| onOpenChange | `(open: boolean, eventDetails: AlertDialog.Root.ChangeEventDetails) => void` | | Called when the dialog is opened or closed. |
| onOpenChangeComplete | `(open: boolean) => void` | | Called after the open or close animations finished. |
| actionsRef | `{ current: AlertDialog.Root.Actions \| null }` | | Receives imperative actions. `close()` closes the dialog. `unmount()` ends the closing phase after an externally controlled exit animation (call `eventDetails.preventUnmountOnClose()` in `onOpenChange` first). |
| handle | `AlertDialog.Handle<Payload>` | | Connects detached triggers. Create it with `AlertDialog.createHandle()`. |
| triggerId | `string \| null` | | ID of the active trigger in a controlled dialog. |
| defaultTriggerId | `string \| null` | | ID of the initially active trigger, used with `defaultOpen`. |
| children | `JSX.Element \| ((context: { payload: Payload \| undefined }) => JSX.Element)` | | The content, or a function that receives the payload of the active trigger. |

`AlertDialog.Root.Actions` is `{ unmount: () => void; close: () => void }`. `AlertDialog.Root.ChangeEventReason` and `AlertDialog.Root.ChangeEventDetails` are the same as for [Dialog](./dialog.md#root).

### Trigger

A button that opens the alert dialog. Renders a `<button>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| handle | `AlertDialog.Handle<Payload>` | | Connects a trigger rendered outside the root. |
| payload | `Payload` | | A value passed to the dialog when this trigger opens it. |
| id | `string` | generated | ID of the trigger, also used with the root's `triggerId`. |
| disabled | `boolean` | `false` | Whether the trigger is disabled. |
| nativeButton | `boolean` | `true` | Set to `false` when `render` replaces the button with a non button element. |

| Data attribute | Description |
| :--- | :--- |
| `data-popup-open` | Present when the alert dialog is open and was opened by this trigger. |
| `data-disabled` | Present when the trigger is disabled. |

### Portal

Renders a `<dialog>` element in the top layer, appended to `<body>` and shown with `showModal()`. Accepts `class` and `style` but not `render`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| container | `HTMLElement \| ShadowRoot \| { current: HTMLElement \| ShadowRoot \| null } \| null` | `document.body` | A parent element to render the portal into. |
| keepMounted | `boolean` | `false` | Whether to keep the portal in the DOM while the dialog is closed. |

### Backdrop

An overlay displayed beneath the popup. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| forceRender | `boolean` | `false` | Renders the backdrop even when the alert dialog is nested in another dialog. |

| Data attribute | Description |
| :--- | :--- |
| `data-open` | Present when the dialog is open. |
| `data-closed` | Present when the dialog is closed. |
| `data-starting-style` | Present when the dialog begins animating in. |
| `data-ending-style` | Present when the dialog is animating out. |

### Viewport

A positioning container for the popup. Renders a `<div>` element with the same data attributes as Popup.

### Popup

A container for the alert dialog contents. Renders a `<div>` element with `role="alertdialog"` and `aria-modal="true"`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| initialFocus | `boolean \| HTMLElement \| { current: HTMLElement \| null } \| ((openType: InteractionType) => boolean \| HTMLElement \| null \| void)` | | The element to focus when the dialog opens. `false` leaves focus alone. |
| finalFocus | `boolean \| HTMLElement \| { current: HTMLElement \| null } \| ((closeType: InteractionType) => boolean \| HTMLElement \| null \| void)` | | The element to focus when the dialog closes. `false` leaves focus alone. |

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

### Title

A heading that labels the alert dialog. Renders an `<h2>` element referenced by the popup's `aria-labelledby`.

### Description

A paragraph with additional information. Renders a `<p>` element referenced by the popup's `aria-describedby`.

### Close

A button that closes the alert dialog. Renders a `<button>` element. Accepts `disabled` and `nativeButton`, and sets `data-disabled` when disabled.

### createHandle

`AlertDialog.createHandle<Payload>()` returns a new `AlertDialog.Handle<Payload>`.

### Handle

Controls an alert dialog imperatively. Methods only take effect while a root with this handle is mounted.

| Member | Type | Description |
| :--- | :--- | :--- |
| isOpen | `boolean` (read only) | Whether the dialog is open. `false` while no root is attached. |
| open | `(triggerId: string \| null) => void` | Opens the dialog, optionally on behalf of the trigger with this ID. |
| openWithPayload | `(payload: Payload) => void` | Opens the dialog with a payload, without an associated trigger. |
| close | `() => void` | Closes the dialog. |

## Differences from Base UI

- `class` replaces `className`. `render` also accepts a tag name, and its JSX element form only works in the browser. Use the function form for server rendered parts.
- `AlertDialog.Portal` renders a `<dialog>` element shown with `showModal()` instead of a `<div>`. The browser makes the rest of the page inert and traps focus. The portal does not accept `render`.
- Esc and the Android back gesture are handled through the native `cancel` event and `CloseWatcher`, both with the reason `"escape-key"`.
- `actionsRef`, `container`, `initialFocus` and `finalFocus` take a plain `{ current }` object instead of a React ref. `initialFocus` and `finalFocus` also accept an element directly. `InteractionType` has no empty string member.
- The render function child of `AlertDialog.Root` receives a context object. Read `context.payload` inside JSX instead of destructuring it.
- Popup content is not rendered on the server, as in Base UI.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
