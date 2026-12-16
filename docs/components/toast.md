# Toast

Generates toast notifications.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Toast } from "@werkright/solid-base-ui/toast";

<Toast.Provider>
  <Toast.Portal>
    <Toast.Viewport>
      {/* Stacked toasts */}
      <Toast.Root toast={toast}>
        <Toast.Content>
          <Toast.Title />
          <Toast.Description />
          <Toast.Action />
          <Toast.Close />
        </Toast.Content>
      </Toast.Root>

      {/* Anchored toasts */}
      <Toast.Positioner toast={toast}>
        <Toast.Root toast={toast}>
          <Toast.Arrow />
          <Toast.Content>
            <Toast.Title />
            <Toast.Description />
            <Toast.Action />
            <Toast.Close />
          </Toast.Content>
        </Toast.Root>
      </Toast.Positioner>
    </Toast.Viewport>
  </Toast.Portal>
</Toast.Provider>;
```

## General usage

- `<Toast.Provider>` can wrap your entire app, so all toasts render in the same viewport.
- <kbd>F6</kbd> moves focus into the toast viewport landmark region, so keyboard users can reach the toasts.
- Add the `data-base-ui-swipe-ignore` attribute (or the shorter `data-swipe-ignore`) to an element inside a toast to stop swipe to dismiss gestures that start on it. Buttons, links, inputs, textareas and `role="button"` elements are ignored automatically.

## Global manager

Pass a manager created with `Toast.createToastManager()` to the `toastManager` prop of `<Toast.Provider>`. You can then queue a toast from anywhere in the app, including plain functions outside the component tree, while the same provider renders it.

The manager exposes the same `add`, `close`, `update` and `promise` methods as `Toast.useToastManager()`. It does not expose the `toasts` list, because it lives outside the component tree.

```ts
const toastManager = Toast.createToastManager();
```

```tsx
<Toast.Provider toastManager={toastManager}>{/* app */}</Toast.Provider>
```

## Stacking and animations

The `--toast-index` CSS variable gives the stacking order of the toasts. The toast at index 0 is at the front.

```css
.Toast {
  z-index: calc(1000 - var(--toast-index));
  transform: scale(calc(max(0, 1 - (var(--toast-index) * 0.1))));
}
```

The `--toast-offset-y` CSS variable gives the vertical offset of a toast when toasts are positioned absolutely with a translation. It is usually combined with the `data-expanded` attribute, which is present while the viewport is hovered or has focus.

```css
.Toast[data-expanded] {
  transform: translateY(var(--toast-offset-y));
}
```

While the stack is collapsed, each toast's height can be clamped to the frontmost toast's height with the `--toast-frontmost-height` CSS variable. `<Toast.Content>` then hides the content of the toasts behind it. The `data-behind` attribute marks content behind the frontmost toast. Pair it with `data-expanded` so the content fades back in when the viewport expands.

```css
.Toast {
  height: var(--toast-frontmost-height, var(--toast-height));
}

.ToastContent {
  transition: opacity 0.25s;
}

.ToastContent[data-behind] {
  opacity: 0;
}

.ToastContent[data-expanded] {
  opacity: 1;
}
```

The `--toast-swipe-movement-x` and `--toast-swipe-movement-y` CSS variables hold the current swipe movement, so you can add it as a translation.

```css
.Toast {
  transform: scale(calc(max(0, 1 - (var(--toast-index) * 0.1))))
    translateX(var(--toast-swipe-movement-x))
    translateY(
      calc(var(--toast-swipe-movement-y) + (var(--toast-index) * -20%))
    );
}
```

The `data-swipe-direction` attribute tells you which way the toast was swiped, so the exit animation can continue in that direction.

```css
.Toast[data-ending-style] {
  opacity: 0;

  &[data-swipe-direction="up"] {
    transform: translateY(calc(var(--toast-swipe-movement-y) - 150%));
  }
  &[data-swipe-direction="down"] {
    transform: translateY(calc(var(--toast-swipe-movement-y) + 150%));
  }
  /* --offset-y is defined in the examples below from --toast-offset-y, --toast-index and the swipe movement */
  &[data-swipe-direction="left"] {
    transform: translateX(calc(var(--toast-swipe-movement-x) - 150%))
      translateY(var(--offset-y));
  }
  &[data-swipe-direction="right"] {
    transform: translateX(calc(var(--toast-swipe-movement-x) + 150%))
      translateY(var(--offset-y));
  }
}
```

The `data-limited` attribute marks a toast that exceeded the provider's `limit`. Limited toasts stay mounted with the HTML `inert` attribute, so you can hide them or animate them differently.

The `updateKey` property of a toast increments each time the toast is updated or upserted. Use it to replay an attention animation, for example by alternating animation names (see [Deduplicated toast](#deduplicated-toast)).

## Examples

Most examples below share the list component and the CSS of the first one.

### Basic

```tsx
import { For } from "solid-js";
import { Toast } from "@werkright/solid-base-ui/toast";

export default function ExampleToast() {
  return (
    <Toast.Provider>
      <ToastButton />
      <Toast.Portal>
        <Toast.Viewport class="Viewport">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastButton() {
  const toastManager = Toast.useToastManager();
  let count = 0;

  function createToast() {
    count += 1;
    toastManager.add({
      title: `Toast ${count} created`,
      description: "This is a toast notification.",
    });
  }

  return (
    <button type="button" class="Button" onClick={createToast}>
      Create toast
    </button>
  );
}

function ToastList() {
  const toastManager = Toast.useToastManager();
  return (
    <For each={toastManager.toasts} keyed={(toast) => toast.id}>
      {(toast) => (
        <Toast.Root toast={toast()} class="Toast">
          <Toast.Content class="Content">
            <div class="Text">
              <Toast.Title class="Title" />
              <Toast.Description class="Description" />
            </div>
            <Toast.Close class="Close">Dismiss</Toast.Close>
          </Toast.Content>
        </Toast.Root>
      )}
    </For>
  );
}
```

```css
.Viewport {
  position: fixed;
  z-index: 1;
  width: calc(100vw - 2rem);
  margin: 0 auto;
  bottom: 1rem;
  right: 1rem;
  left: auto;
  top: auto;

  @media (min-width: 500px) {
    bottom: 2rem;
    right: 2rem;
    width: 22.5rem;
  }
}

.Toast {
  --gap: 0.75rem;
  --peek: 0.75rem;
  --scale: calc(max(0, 1 - (var(--toast-index) * 0.1)));
  --shrink: calc(1 - var(--scale));
  --height: var(--toast-frontmost-height, var(--toast-height));
  --offset-y: calc(
    var(--toast-offset-y) * -1 + (var(--toast-index) * var(--gap) * -1) +
      var(--toast-swipe-movement-y)
  );
  position: absolute;
  right: 0;
  bottom: 0;
  left: auto;
  box-sizing: border-box;
  width: 100%;
  margin: 0 0 0 auto;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  color: oklch(14.5% 0 0deg);
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
  transform-origin: bottom center;
  user-select: none;
  cursor: default;
  z-index: calc(1000 - var(--toast-index));
  height: var(--height);
  transition:
    transform 0.5s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.5s,
    height 0.15s;
  transform: translateX(var(--toast-swipe-movement-x))
    translateY(
      calc(
        var(--toast-swipe-movement-y) - (var(--toast-index) * var(--peek)) -
          (var(--shrink) * var(--height))
      )
    )
    scale(var(--scale));

  &[data-expanded] {
    transform: translateX(var(--toast-swipe-movement-x))
      translateY(var(--offset-y));
    height: var(--toast-height);
  }

  &[data-starting-style],
  &[data-ending-style] {
    transform: translateY(150%);
  }

  &[data-limited] {
    opacity: 0;
  }

  &[data-ending-style] {
    opacity: 0;

    &[data-swipe-direction="up"] {
      transform: translateY(calc(var(--toast-swipe-movement-y) - 150%));
    }
    &[data-swipe-direction="left"] {
      transform: translateX(calc(var(--toast-swipe-movement-x) - 150%))
        translateY(var(--offset-y));
    }
    &[data-swipe-direction="right"] {
      transform: translateX(calc(var(--toast-swipe-movement-x) + 150%))
        translateY(var(--offset-y));
    }
    &[data-swipe-direction="down"] {
      transform: translateY(calc(var(--toast-swipe-movement-y) + 150%));
    }
  }

  /* Keeps the viewport hovered while the pointer crosses the gap between toasts. */
  &::after {
    content: "";
    position: absolute;
    top: 100%;
    left: 0;
    width: 100%;
    height: calc(var(--gap) + 1px);
  }

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: -1px;
  }
}

.Content {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem;
  overflow: hidden;
  transition: opacity 0.25s cubic-bezier(0.22, 1, 0.36, 1);

  &[data-behind] {
    opacity: 0;
  }

  &[data-expanded] {
    opacity: 1;
  }
}

.Text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.Title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.25rem;
}

.Description {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.Close,
.Button {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 2rem;
  padding: 0 0.75rem;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  color: oklch(14.5% 0 0deg);
  font: inherit;
  font-size: 0.875rem;
  white-space: nowrap;

  &:hover {
    background-color: oklch(97% 0 0deg);
  }

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: -1px;
  }
}
```

### Anchored toasts

Toasts can be anchored to an element with `<Toast.Positioner>` and the `positionerProps` option of `add()`. Use this for contextual feedback, such as a short "Copied" toast next to the button that copied something.

Render anchored toasts in a separate `<Toast.Provider>` from stacked toasts. A global manager for each keeps them apart across your app. Anchored toasts cannot be swiped away.

```tsx
import { For, createSignal } from "solid-js";
import { Toast } from "@werkright/solid-base-ui/toast";

const anchoredToastManager = Toast.createToastManager();
const stackedToastManager = Toast.createToastManager();

export default function ExampleToast() {
  return (
    <>
      <Toast.Provider toastManager={anchoredToastManager}>
        <AnchoredToasts />
      </Toast.Provider>
      <Toast.Provider toastManager={stackedToastManager}>
        <StackedToasts />
      </Toast.Provider>

      <div class="ButtonGroup">
        <CopyButton />
        <button
          type="button"
          class="Button"
          onClick={() => stackedToastManager.add({ description: "Copied" })}
        >
          Stacked toast
        </button>
      </div>
    </>
  );
}

function CopyButton() {
  const [copied, setCopied] = createSignal(false);
  let button: HTMLButtonElement | undefined;

  function handleCopy() {
    setCopied(true);
    anchoredToastManager.add({
      description: "Copied",
      positionerProps: { anchor: button, sideOffset: 10 },
      timeout: 1500,
      onClose() {
        setCopied(false);
      },
    });
  }

  return (
    <button
      ref={(element) => (button = element)}
      type="button"
      class="Button"
      aria-label="Copy to clipboard"
      aria-disabled={copied() ? "true" : undefined}
      onClick={() => {
        if (!copied()) handleCopy();
      }}
    >
      {copied() ? "Copied" : "Copy"}
    </button>
  );
}

function AnchoredToasts() {
  const toastManager = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport class="AnchoredViewport">
        <For each={toastManager.toasts} keyed={(toast) => toast.id}>
          {(toast) => (
            <Toast.Positioner toast={toast()} class="AnchoredPositioner">
              <Toast.Root toast={toast()} class="AnchoredToast">
                <Toast.Arrow class="Arrow" />
                <Toast.Content>
                  <Toast.Description class="AnchoredDescription" />
                </Toast.Content>
              </Toast.Root>
            </Toast.Positioner>
          )}
        </For>
      </Toast.Viewport>
    </Toast.Portal>
  );
}

function StackedToasts() {
  const toastManager = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport class="Viewport">
        <For each={toastManager.toasts} keyed={(toast) => toast.id}>
          {(toast) => (
            <Toast.Root toast={toast()} class="Toast">
              <Toast.Content class="Content">
                <div class="Text">
                  <Toast.Title class="Title" />
                  <Toast.Description class="Description" />
                </div>
                <Toast.Close class="Close">Dismiss</Toast.Close>
              </Toast.Content>
            </Toast.Root>
          )}
        </For>
      </Toast.Viewport>
    </Toast.Portal>
  );
}
```

```css
/* Plus .Viewport, .Toast, .Content, .Text, .Title, .Description, .Close and .Button from the basic example. */
.ButtonGroup {
  display: flex;
  gap: 0.5rem;
}

.AnchoredViewport {
  outline: 0;
}

.AnchoredPositioner {
  z-index: calc(1000 - var(--toast-index));
}

.AnchoredToast {
  box-sizing: border-box;
  position: relative;
  display: flex;
  flex-direction: column;
  width: max-content;
  padding: 0.25rem 0.5rem;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
  color: oklch(14.5% 0 0deg);
  font-size: 0.875rem;
  line-height: 1.25rem;
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
  transition:
    scale 100ms ease-out,
    opacity 100ms ease-out;

  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
    scale: 0.98;
  }
}

.AnchoredDescription {
  margin: 0;
}

/* The part positions itself against the toast edge, the CSS only draws and turns it. */
.Arrow {
  width: 12px;
  height: 6px;
  background-color: oklch(14.5% 0 0deg);
  clip-path: polygon(50% 0, 100% 100%, 0 100%);

  &[data-side="top"] {
    rotate: 180deg;
  }
  &[data-side="left"] {
    rotate: 90deg;
  }
  &[data-side="right"] {
    rotate: -90deg;
  }
}
```

### Custom position

The position of the toasts is controlled by your own CSS. Change the `.Viewport` and `.Toast` styles to move them. A reusable component could take a `data-position` attribute and handle each variant in CSS. This example shows toasts at the top center that swipe up to dismiss.

```tsx
<Toast.Root toast={toast()} swipeDirection="up" class="Toast">
  {/* same content as the basic example */}
</Toast.Root>
```

```css
.Viewport {
  position: fixed;
  z-index: 1;
  top: 1rem;
  right: 0;
  bottom: auto;
  left: 0;
  width: calc(100vw - 2rem);
  max-width: 22.5rem;
  margin: 0 auto;
}

.Toast {
  /* Same as the basic example, with these changes. */
  --offset-y: calc(
    var(--toast-offset-y) + (var(--toast-index) * var(--gap)) +
      var(--toast-swipe-movement-y)
  );
  top: 0;
  right: 0;
  bottom: auto;
  left: 0;
  margin: 0 auto;
  transform-origin: top center;
  transform: translateX(var(--toast-swipe-movement-x))
    translateY(
      calc(
        var(--toast-swipe-movement-y) + (var(--toast-index) * var(--peek)) +
          (var(--shrink) * var(--height))
      )
    )
    scale(var(--scale));

  &[data-starting-style],
  &[data-ending-style] {
    transform: translateY(-150%);
  }

  &::after {
    top: auto;
    bottom: 100%;
  }
}
```

### Undo action

The `actionProps` option of `add()` defines props for the `<Toast.Action>` button inside the toast. Use it to undo the action the toast reports.

```tsx
import { For } from "solid-js";
import { Toast } from "@werkright/solid-base-ui/toast";

export default function UndoToastExample() {
  return (
    <Toast.Provider>
      <PerformAction />
      <Toast.Portal>
        <Toast.Viewport class="Viewport">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function PerformAction() {
  const toastManager = Toast.useToastManager();

  function action() {
    const id = toastManager.add({
      title: "Action performed",
      description: "You can undo this action.",
      type: "success",
      timeout: 10000,
      actionProps: {
        children: "Undo",
        onClick() {
          toastManager.close(id);
          toastManager.add({ title: "Action undone" });
        },
      },
    });
  }

  return (
    <button type="button" class="Button" onClick={action}>
      Perform action
    </button>
  );
}

function ToastList() {
  const toastManager = Toast.useToastManager();
  return (
    <For each={toastManager.toasts} keyed={(toast) => toast.id}>
      {(toast) => (
        <Toast.Root toast={toast()} class="Toast">
          <Toast.Content class="Content">
            <div class="Text">
              <div class="Message">
                <Toast.Title class="Title" />
                <Toast.Description class="Description" />
              </div>
              <Toast.Action class="UndoButton" />
            </div>
          </Toast.Content>
        </Toast.Root>
      )}
    </For>
  );
}
```

```css
/* Plus the CSS of the basic example. */
.Text {
  align-items: start;
  gap: 0.75rem;
}

.Message {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.UndoButton {
  display: inline-flex;
  align-items: center;
  height: 2rem;
  padding: 0 0.75rem;
  border: 1px solid currentColor;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
}
```

### Promise

`promise()` creates an asynchronous toast with three states, `loading`, `success` and `error`. The toast's `type` is set to the current state, so you can style each state. Every state also accepts an [update options](#toastmanagerupdateoptions) object for finer control.

```tsx
function PromiseDemo() {
  const toastManager = Toast.useToastManager();

  function runPromise() {
    void toastManager.promise(
      new Promise<string>((resolve, reject) => {
        const shouldSucceed = Math.random() > 0.3;
        setTimeout(() => {
          if (shouldSucceed) resolve("operation completed");
          else reject(new Error("operation failed"));
        }, 2000);
      }),
      {
        loading: "Loading data...",
        success: (data) => `Success: ${data}`,
        error: (error) =>
          `Error: ${error instanceof Error ? error.message : String(error)}`,
      },
    );
  }

  return (
    <button type="button" class="Button" onClick={runPromise}>
      Run promise
    </button>
  );
}
```

```css
/* Plus the CSS of the basic example. */
.Toast[data-type="success"] .Text {
  color: oklch(52.7% 0.154 150.069deg);
}

.Toast[data-type="error"] .Text {
  color: oklch(50.5% 0.213 27.518deg);
}
```

A toast with `type: "loading"` never closes on its own. Its timer starts when the promise settles.

### Custom data

Pass any object as the `data` option to attach custom data to a toast. It can hold anything, functions included, and the list reads it while rendering. Type the hook with your data shape and narrow with a type guard.

```tsx
import { For, Show } from "solid-js";
import { Toast } from "@werkright/solid-base-ui/toast";

type CustomToastData = { userId: string };

function isCustomToast(
  toast: Toast.Root.ToastObject,
): toast is Toast.Root.ToastObject<CustomToastData> {
  return typeof toast.data?.userId === "string";
}

function CustomToast() {
  const toastManager = Toast.useToastManager();
  return (
    <button
      type="button"
      class="Button"
      onClick={() =>
        toastManager.add<CustomToastData>({
          title: "Toast with custom data",
          data: { userId: "123" },
        })
      }
    >
      Create custom toast
    </button>
  );
}

function ToastList() {
  const toastManager = Toast.useToastManager();
  return (
    <For each={toastManager.toasts} keyed={(toast) => toast.id}>
      {(toast) => (
        <Toast.Root toast={toast()} class="Toast">
          <Toast.Content class="Content">
            <div class="Text">
              <Toast.Title class="Title" />
              <Show
                when={isCustomToast(toast()) && toast().data}
                fallback={<Toast.Description class="Description" />}
              >
                <Toast.Description class="Description">
                  data.userId is {String(toast().data?.userId)}
                </Toast.Description>
              </Show>
            </div>
            <Toast.Close class="Close">Dismiss</Toast.Close>
          </Toast.Content>
        </Toast.Root>
      )}
    </For>
  );
}
```

The CSS is the same as in the basic example.

### Deduplicated toast

Adding a toast with an `id` that already exists updates that toast in place and increments its `updateKey`. This example alternates two animation names from `updateKey`, so the same toast stays mounted and the pulse replays on every click.

```tsx
function PulseToastButton() {
  const toastManager = Toast.useToastManager();
  return (
    <button
      type="button"
      class="Button"
      onClick={() =>
        toastManager.add({
          id: "save-status",
          title: "Draft saved",
          description: "Click again while it is visible to replay the pulse.",
        })
      }
    >
      Save draft
    </button>
  );
}

function ToastList() {
  const toastManager = Toast.useToastManager();
  return (
    <For each={toastManager.toasts} keyed={(toast) => toast.id}>
      {(toast) => (
        <Toast.Root
          toast={toast()}
          class={[
            "Toast",
            {
              // New toasts start at updateKey 0, so the first add skips the pulse.
              PulseEven: !!toast().updateKey && toast().updateKey! % 2 === 0,
              PulseOdd: !!toast().updateKey && toast().updateKey! % 2 === 1,
            },
          ]}
        >
          <Toast.Content class="Content">
            <div class="Text">
              <Toast.Title class="Title" />
              <Toast.Description class="Description" />
            </div>
            <Toast.Close class="Close">Dismiss</Toast.Close>
          </Toast.Content>
        </Toast.Root>
      )}
    </For>
  );
}
```

```css
/* Plus the CSS of the basic example. */
.PulseEven {
  animation: pulse-even 0.28s ease;
}

.PulseOdd {
  animation: pulse-odd 0.28s ease;
}

@keyframes pulse-even {
  0%,
  100% {
    scale: 1;
  }
  50% {
    scale: 1.04;
  }
}

@keyframes pulse-odd {
  0%,
  100% {
    scale: 1;
  }
  50% {
    scale: 1.04;
  }
}
```

### Varying heights

Toasts of different heights stack by clamping every toast to the height of the frontmost toast (index 0) with `--toast-frontmost-height`. The `data-behind` attribute hides the content of the toasts behind it. Do not size `<Toast.Content>` to the root's height (such as `height: 100%`), because resizing it together with the root cancels the root's height transition.

```tsx
const TEXTS = [
  "Short message.",
  "A bit longer message that spans two lines.",
  "This is a longer description that intentionally takes more vertical space to demonstrate stacking with varying heights.",
  "An even longer description that should span multiple lines so we can verify the clamped collapsed height and smooth expansion animation when hovering or focusing the viewport.",
];

function ToastButton() {
  const toastManager = Toast.useToastManager();
  let count = 0;
  return (
    <button
      type="button"
      class="Button"
      onClick={() => {
        count += 1;
        toastManager.add({
          title: `Toast ${count} created`,
          description: TEXTS[Math.floor(Math.random() * TEXTS.length)],
        });
      }}
    >
      Create varying height toast
    </button>
  );
}
```

The list and CSS are the same as in the basic example.

## API reference

### Provider

Provides a context for creating and managing toasts. Renders no element.

| Prop         | Type           | Default | Description                                                                                                                   |
| :----------- | :------------- | :------ | :---------------------------------------------------------------------------------------------------------------------------- |
| limit        | `number`       | `3`     | Maximum number of toasts shown at once. Older toasts past the limit are marked `limited` (`data-limited`) instead of removed. |
| toastManager | `ToastManager` | -       | A global manager from `createToastManager()`, for adding toasts outside the component tree.                                   |
| timeout      | `number`       | `5000`  | Default time in ms before a toast closes on its own. `0` disables auto closing.                                               |
| children     | `JSX.Element`  | -       | -                                                                                                                             |

### Portal

A portal element that moves the viewport to a different part of the DOM. By default it is appended to `<body>`. Renders a `<div>` element with the `data-base-ui-portal` attribute. Nothing is rendered on the server.

| Prop      | Type                                                                                            | Default | Description                                                                       |
| :-------- | :---------------------------------------------------------------------------------------------- | :------ | :-------------------------------------------------------------------------------- |
| container | `HTMLElement \| ShadowRoot \| (() => HTMLElement \| ShadowRoot \| null) \| null`                | -       | A parent element, or a function returning one, to render the portal element into. |
| class     | `string \| ((state: Toast.Portal.State) => string \| undefined)`                                | -       | CSS class, or a function that returns a class from state.                         |
| style     | `JSX.CSSProperties \| ((state: Toast.Portal.State) => JSX.CSSProperties \| undefined)`          | -       | Style, or a function that returns a style from state.                             |
| render    | `((props: HTMLProps, state: Toast.Portal.State) => JSX.Element) \| keyof JSX.IntrinsicElements` | -       | Replaces the element. Use the function form for SSR.                              |

### Viewport

A container for the toasts. Renders a `<div>` element with `role="region"`, `aria-live="polite"` and `aria-label="Notifications"` (each can be overridden by props).

| Prop   | Type                                                                                              | Default | Description                                               |
| :----- | :------------------------------------------------------------------------------------------------ | :------ | :-------------------------------------------------------- |
| class  | `string \| ((state: Toast.Viewport.State) => string \| undefined)`                                | -       | CSS class, or a function that returns a class from state. |
| style  | `JSX.CSSProperties \| ((state: Toast.Viewport.State) => JSX.CSSProperties \| undefined)`          | -       | Style, or a function that returns a style from state.     |
| render | `((props: HTMLProps, state: Toast.Viewport.State) => JSX.Element) \| keyof JSX.IntrinsicElements` | -       | Replaces the element. Use the function form for SSR.      |

| Attribute     | Type | Description                                                                |
| :------------ | :--- | :------------------------------------------------------------------------- |
| data-expanded | -    | Present when the toasts in the viewport are expanded (hovered or focused). |

| Variable                   | Type     | Description                                             |
| :------------------------- | :------- | :------------------------------------------------------ |
| `--toast-frontmost-height` | `number` | Height of the frontmost toast in pixels, once measured. |

```ts
type ToastViewportState = {
  /** Whether toasts are expanded in the viewport. */
  expanded: boolean;
};
```

### Root

Groups all parts of one toast. Renders a `<div>` element with `role="dialog"` (`role="alertdialog"` for high priority toasts). Press <kbd>Escape</kbd> inside it to close the toast.

| Prop             | Type                                                                                          | Default             | Description                                               |
| :--------------- | :-------------------------------------------------------------------------------------------- | :------------------ | :-------------------------------------------------------- |
| toast (required) | `Toast.Root.ToastObject`                                                                      | -                   | The toast to render.                                      |
| swipeDirection   | `"up" \| "down" \| "left" \| "right" \| ("up" \| "down" \| "left" \| "right")[]`              | `["down", "right"]` | Directions in which the toast can be swiped to dismiss.   |
| class            | `string \| ((state: Toast.Root.State) => string \| undefined)`                                | -                   | CSS class, or a function that returns a class from state. |
| style            | `JSX.CSSProperties \| ((state: Toast.Root.State) => JSX.CSSProperties \| undefined)`          | -                   | Style, or a function that returns a style from state.     |
| render           | `((props: HTMLProps, state: Toast.Root.State) => JSX.Element) \| keyof JSX.IntrinsicElements` | -                   | Replaces the element. Use the function form for SSR.      |

| Attribute            | Type                                  | Description                                             |
| :------------------- | :------------------------------------ | :------------------------------------------------------ |
| data-expanded        | -                                     | Present when the toasts in the viewport are expanded.   |
| data-limited         | -                                     | Present when the toast exceeded the provider's `limit`. |
| data-swipe-direction | `"up" \| "down" \| "left" \| "right"` | The direction the toast is being or was swiped.         |
| data-swiping         | -                                     | Present while the toast is being swiped.                |
| data-type            | `string`                              | The type of the toast.                                  |
| data-starting-style  | -                                     | Present when the toast begins animating in.             |
| data-ending-style    | -                                     | Present when the toast is animating out.                |

| Variable                   | Type     | Description                                                       |
| :------------------------- | :------- | :---------------------------------------------------------------- |
| `--toast-height`           | `number` | Measured natural height of the toast in pixels.                   |
| `--toast-index`            | `number` | Index of the toast in the list. `0` is the frontmost toast.       |
| `--toast-offset-y`         | `number` | Vertical offset in pixels of the toast in the list when expanded. |
| `--toast-swipe-movement-x` | `number` | Horizontal swipe movement in pixels.                              |
| `--toast-swipe-movement-y` | `number` | Vertical swipe movement in pixels.                                |

```ts
type ToastRootState = {
  /** The transition status of the toast. */
  transitionStatus: "starting" | "ending" | undefined;
  /** Whether the toasts in the viewport are expanded. */
  expanded: boolean;
  /** Whether the toast exceeded the provider's limit. */
  limited: boolean;
  /** The type of the toast. */
  type: string | undefined;
  /** Whether the toast is being swiped. */
  swiping: boolean;
  /** The direction the toast is being swiped. */
  swipeDirection: "up" | "down" | "left" | "right" | undefined;
};
```

### Content

A container for the contents of a toast. Renders a `<div>` element. It watches its size and keeps `--toast-height` up to date.

| Prop   | Type                                                                                             | Default | Description                                               |
| :----- | :----------------------------------------------------------------------------------------------- | :------ | :-------------------------------------------------------- |
| class  | `string \| ((state: Toast.Content.State) => string \| undefined)`                                | -       | CSS class, or a function that returns a class from state. |
| style  | `JSX.CSSProperties \| ((state: Toast.Content.State) => JSX.CSSProperties \| undefined)`          | -       | Style, or a function that returns a style from state.     |
| render | `((props: HTMLProps, state: Toast.Content.State) => JSX.Element) \| keyof JSX.IntrinsicElements` | -       | Replaces the element. Use the function form for SSR.      |

| Attribute     | Type | Description                                                        |
| :------------ | :--- | :----------------------------------------------------------------- |
| data-behind   | -    | Present when the toast is behind the frontmost toast in the stack. |
| data-expanded | -    | Present when the toast viewport is expanded.                       |

```ts
type ToastContentState = {
  /** Whether the toast viewport is expanded. */
  expanded: boolean;
  /** Whether the toast is behind the frontmost toast in the stack. */
  behind: boolean;
};
```

### Title

A title that labels the toast. Renders an `<h2>` element. Without children it shows the toast's `title`. It renders nothing when both are empty.

| Prop   | Type                                                                                           | Default | Description                                               |
| :----- | :--------------------------------------------------------------------------------------------- | :------ | :-------------------------------------------------------- |
| class  | `string \| ((state: Toast.Title.State) => string \| undefined)`                                | -       | CSS class, or a function that returns a class from state. |
| style  | `JSX.CSSProperties \| ((state: Toast.Title.State) => JSX.CSSProperties \| undefined)`          | -       | Style, or a function that returns a style from state.     |
| render | `((props: HTMLProps, state: Toast.Title.State) => JSX.Element) \| keyof JSX.IntrinsicElements` | -       | Replaces the element. Use the function form for SSR.      |

| Attribute | Type     | Description            |
| :-------- | :------- | :--------------------- |
| data-type | `string` | The type of the toast. |

### Description

A description of the toast. Renders a `<p>` element. Without children it shows the toast's `description`. It renders nothing when both are empty.

| Prop   | Type                                                                                                 | Default | Description                                               |
| :----- | :--------------------------------------------------------------------------------------------------- | :------ | :-------------------------------------------------------- |
| class  | `string \| ((state: Toast.Description.State) => string \| undefined)`                                | -       | CSS class, or a function that returns a class from state. |
| style  | `JSX.CSSProperties \| ((state: Toast.Description.State) => JSX.CSSProperties \| undefined)`          | -       | Style, or a function that returns a style from state.     |
| render | `((props: HTMLProps, state: Toast.Description.State) => JSX.Element) \| keyof JSX.IntrinsicElements` | -       | Replaces the element. Use the function form for SSR.      |

| Attribute | Type     | Description            |
| :-------- | :------- | :--------------------- |
| data-type | `string` | The type of the toast. |

### Action

Performs an action when clicked. Renders a `<button>` element. The toast's `actionProps` are merged onto it, and `actionProps.children` replaces its own children. It renders nothing when it has no content.

| Prop         | Type                                                                                            | Default | Description                                                                                                |
| :----------- | :---------------------------------------------------------------------------------------------- | :------ | :--------------------------------------------------------------------------------------------------------- |
| nativeButton | `boolean`                                                                                       | `true`  | Whether the rendered element is a native `<button>`. Set to `false` when `render` returns another element. |
| disabled     | `boolean`                                                                                       | `false` | Whether the button ignores user interaction.                                                               |
| class        | `string \| ((state: Toast.Action.State) => string \| undefined)`                                | -       | CSS class, or a function that returns a class from state.                                                  |
| style        | `JSX.CSSProperties \| ((state: Toast.Action.State) => JSX.CSSProperties \| undefined)`          | -       | Style, or a function that returns a style from state.                                                      |
| render       | `((props: HTMLProps, state: Toast.Action.State) => JSX.Element) \| keyof JSX.IntrinsicElements` | -       | Replaces the element. Use the function form for SSR.                                                       |

| Attribute | Type     | Description            |
| :-------- | :------- | :--------------------- |
| data-type | `string` | The type of the toast. |

### Close

Closes the toast when clicked. Renders a `<button>` element. It is `aria-hidden` while the stack is collapsed and the button is not focused.

| Prop         | Type                                                                                           | Default | Description                                                                                                |
| :----------- | :--------------------------------------------------------------------------------------------- | :------ | :--------------------------------------------------------------------------------------------------------- |
| nativeButton | `boolean`                                                                                      | `true`  | Whether the rendered element is a native `<button>`. Set to `false` when `render` returns another element. |
| disabled     | `boolean`                                                                                      | `false` | Whether the button ignores user interaction.                                                               |
| class        | `string \| ((state: Toast.Close.State) => string \| undefined)`                                | -       | CSS class, or a function that returns a class from state.                                                  |
| style        | `JSX.CSSProperties \| ((state: Toast.Close.State) => JSX.CSSProperties \| undefined)`          | -       | Style, or a function that returns a style from state.                                                      |
| render       | `((props: HTMLProps, state: Toast.Close.State) => JSX.Element) \| keyof JSX.IntrinsicElements` | -       | Replaces the element. Use the function form for SSR.                                                       |

| Attribute | Type     | Description            |
| :-------- | :------- | :--------------------- |
| data-type | `string` | The type of the toast. |

### Positioner

Positions the toast against its anchor. Renders a `<div>` element as a manual popover in the top layer, placed with CSS anchor positioning. Each prop falls back to the matching field of the toast's `positionerProps`.

| Prop                  | Type                                                                                                      | Default                | Description                                                                                                                                                                                        |
| :-------------------- | :-------------------------------------------------------------------------------------------------------- | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| toast (required)      | `Toast.Root.ToastObject`                                                                                  | -                      | The toast this positioner belongs to.                                                                                                                                                              |
| anchor                | `Element \| null`                                                                                         | -                      | The element to position the toast against. It must be an `HTMLElement` to show.                                                                                                                    |
| side                  | `Side`                                                                                                    | `"top"`                | Which side of the anchor to place the toast on. The browser may flip it to avoid collisions.                                                                                                       |
| align                 | `Align`                                                                                                   | `"center"`             | How to align the toast relative to the side.                                                                                                                                                       |
| sideOffset            | `number`                                                                                                  | `0`                    | Distance between the anchor and the toast in pixels.                                                                                                                                               |
| alignOffset           | `number`                                                                                                  | `0`                    | Additional offset along the alignment axis in pixels.                                                                                                                                              |
| collisionAvoidance    | `{ side?: "flip" \| "shift" \| "none"; align?: "shift" \| "flip" \| "none" } \| "none"`                   |                        | `side` flips to the opposite side (default), shifts along the side axis or does neither. `align` other than `"none"` shifts the popup along the anchor into the boundary. `"none"` turns off both. |
| collisionPadding      | `number \| { top?: number; right?: number; bottom?: number; left?: number }`                              | `5`                    | Space kept between the popup and the boundary edges, when shifting and before flipping.                                                                                                            |
| arrowPadding          | `number`                                                                                                  | `5`                    | Minimum distance between the arrow and the edges of the toast.                                                                                                                                     |
| sticky                | `boolean`                                                                                                 | `false`                | Keeps the popup in view after its anchor scrolls out of view. Otherwise it leaves with the anchor.                                                                                                 |
| collisionBoundary     | `Element \| Element[] \| { x: number; y: number; width: number; height: number } \| "clipping-ancestors"` | `"clipping-ancestors"` | The area the popup is shifted into, cut to the viewport.                                                                                                                                           |
| disableAnchorTracking | `boolean`                                                                                                 | `false`                | Stops measuring again on scroll and element resize. The browser still moves the popup with its anchor, only the shift and the CSS variables keep their last values.                                |
| positionMethod        | `"absolute" \| "fixed"`                                                                                   | `"absolute"`           | The CSS `position` of the positioner.                                                                                                                                                              |
| class                 | `string \| ((state: Toast.Positioner.State) => string \| undefined)`                                      | -                      | CSS class, or a function that returns a class from state.                                                                                                                                          |
| style                 | `JSX.CSSProperties \| ((state: Toast.Positioner.State) => JSX.CSSProperties \| undefined)`                | -                      | Style, or a function that returns a style from state.                                                                                                                                              |
| render                | `((props: HTMLProps, state: Toast.Positioner.State) => JSX.Element) \| keyof JSX.IntrinsicElements`       | -                      | Replaces the element. Use the function form for SSR.                                                                                                                                               |

| Attribute           | Type                                                                       | Description                                                                |
| :------------------ | :------------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| data-anchor-hidden  | -                                                                          | Present when the anchor is scrolled out of view or clipped by an ancestor. |
| data-align          | `"start" \| "center" \| "end"`                                             | How the toast is aligned relative to the side.                             |
| data-side           | `"top" \| "bottom" \| "left" \| "right" \| "inline-end" \| "inline-start"` | The side of the anchor the toast is placed on.                             |
| data-starting-style | -                                                                          | Present when the toast begins animating in.                                |
| data-ending-style   | -                                                                          | Present when the toast is animating out.                                   |

| Variable             | Type     | Description                                                 |
| :------------------- | :------- | :---------------------------------------------------------- |
| `--toast-index`      | `number` | Index of the toast in the list.                             |
| `--anchor-width`     | `number` | The anchor's width.                                         |
| `--anchor-height`    | `number` | The anchor's height.                                        |
| `--available-width`  | `number` | The width between the anchor and the edge of the viewport.  |
| `--available-height` | `number` | The height between the anchor and the edge of the viewport. |
| `--transform-origin` | `string` | The point the toast grows from, for animations.             |

```ts
type ToastPositionerState = {
  /** The side of the anchor the toast is placed on. */
  side: Side;
  /** The alignment of the toast relative to the anchor. */
  align: Align;
  /** Whether the anchor is scrolled out of view or clipped by an ancestor. */
  anchorHidden: boolean;
};

type Side = "top" | "bottom" | "left" | "right" | "inline-end" | "inline-start";
type Align = "start" | "center" | "end";
```

### Arrow

An arrow pointing at the toast's anchor. Renders a `<div>` element with `aria-hidden="true"`. It sets its own `position: absolute` and offsets so it sits on the toast edge facing the anchor, centered on the anchor where it fits.

| Prop   | Type                                                                                           | Default | Description                                               |
| :----- | :--------------------------------------------------------------------------------------------- | :------ | :-------------------------------------------------------- |
| class  | `string \| ((state: Toast.Arrow.State) => string \| undefined)`                                | -       | CSS class, or a function that returns a class from state. |
| style  | `JSX.CSSProperties \| ((state: Toast.Arrow.State) => JSX.CSSProperties \| undefined)`          | -       | Style, or a function that returns a style from state.     |
| render | `((props: HTMLProps, state: Toast.Arrow.State) => JSX.Element) \| keyof JSX.IntrinsicElements` | -       | Replaces the element. Use the function form for SSR.      |

| Attribute       | Type                                                                       | Description                                              |
| :-------------- | :------------------------------------------------------------------------- | :------------------------------------------------------- |
| data-uncentered | -                                                                          | Present when the arrow cannot be centered on the anchor. |
| data-align      | `"start" \| "center" \| "end"`                                             | How the toast is aligned relative to the side.           |
| data-side       | `"top" \| "bottom" \| "left" \| "right" \| "inline-end" \| "inline-start"` | The side of the anchor the toast is placed on.           |

```ts
type ToastArrowState = {
  side: Side;
  align: Align;
  /** Whether the arrow cannot be centered on the anchor. */
  uncentered: boolean;
};
```

### useToastManager

Returns the provider's toasts and the methods that manage them. Call it inside a `<Toast.Provider>`.

```ts
const toastManager = Toast.useToastManager();
```

`toasts` is a reactive getter. Read it as `toastManager.toasts` inside JSX, a memo or an effect, and do not destructure it.

```ts
type UseToastManagerReturnValue<Data extends object = Record<string, unknown>> =
  {
    readonly toasts: ToastObject<Data>[];
    add: <T extends Data = Data>(options: ToastManagerAddOptions<T>) => string;
    close: (id?: string) => void;
    update: <T extends Data = Data>(
      id: string,
      updates:
        | ToastManagerUpdateOptions<T>
        | ((previous: ToastObject<T>) => ToastManagerUpdateOptions<T>),
    ) => void;
    promise: <Value, T extends Data = Data>(
      promise: Promise<Value>,
      options: ToastManagerPromiseOptions<Value, T>,
    ) => Promise<Value>;
  };
```

#### add

Creates a toast and adds it to the front of the list. Returns the toast id, which you can pass to `update` or `close` later. If the `id` you pass already exists, that toast is updated in place, its auto close timer restarts and its `updateKey` increments.

```tsx
function App() {
  const toastManager = Toast.useToastManager();
  return (
    <button
      type="button"
      onClick={() => toastManager.add({ description: "Hello, world!" })}
    >
      Add toast
    </button>
  );
}
```

For high priority toasts, screen readers announce only the `title` and `description` strings. Other content inside `<Toast.Root>`, including `<Toast.Title>` and `<Toast.Description>` children, is announced only when the user navigates into the viewport.

#### update

Updates a toast with new options.

```ts
toastManager.update(toastId, { description: "New description" });
```

Options replace the matching values of the toast, including custom `data`, which is replaced as a whole. To derive the update from the current toast, pass a function. It receives the current toast and returns the options to apply. `data` is `undefined` when the toast has none yet.

```ts
toastManager.update(toastId, (previous) => ({
  data: previous.data && { ...previous.data, progress: 100 },
}));
```

#### close

Closes a toast. It is removed from the list after its exit animations finish.

```ts
toastManager.close(toastId);
```

Call it without an id to close all toasts.

```ts
toastManager.close();
```

#### promise

Creates a toast that follows a promise through `loading`, `success` and `error`. Returns a promise that settles like the one you passed. A string option is a shortcut for `description`.

```ts
const result = toastManager.promise(
  new Promise<string>((resolve) => setTimeout(() => resolve("world!"), 1000)),
  {
    loading: "Loading...",
    success: (data) => `Hello ${data}`,
    error: (error) => `Error: ${String(error)}`,
  },
);
```

Each state also accepts an update options object.

```ts
const result = toastManager.promise(task, {
  loading: { title: "Loading...", description: "The promise is loading." },
  success: {
    title: "Success",
    description: "The promise resolved successfully.",
  },
  error: {
    title: "Error",
    description: "The promise rejected.",
    actionProps: {
      children: "Contact support",
      onClick() {
        location.href = "/support";
      },
    },
  },
});
```

### createToastManager

Creates a toast manager that works outside the component tree. Pass it to `<Toast.Provider toastManager>`. It has the same `add`, `close`, `update` and `promise` methods as `useToastManager`, without `toasts`.

```ts
const toastManager = Toast.createToastManager<MyData>();
```

### ToastObject

```ts
type ToastObject<Data extends object = Record<string, unknown>> = {
  /** The unique identifier for the toast. */
  id: string;
  /** Set by Toast.Root to its element. */
  ref?: { current: HTMLElement | null };
  title?: JSX.Element;
  /** Used to style the toast, rendered as data-type. "loading" never closes on its own. */
  type?: string;
  description?: JSX.Element;
  /** Time in ms before the toast closes on its own. 0 disables it. Defaults to the provider's timeout. */
  timeout?: number;
  /** "low" is announced politely, "high" urgently. @default "low" */
  priority?: "low" | "high";
  transitionStatus?: "starting" | "ending";
  /** Increments whenever the toast is updated or upserted. */
  updateKey?: number;
  /** Whether the toast exceeded the provider's limit. */
  limited?: boolean;
  /** The measured height of the toast. */
  height?: number;
  /** Called when the toast is closed. */
  onClose?: () => void;
  /** Called when the toast is removed from the list after its exit animations. */
  onRemove?: () => void;
  /** Props for Toast.Action. */
  actionProps?: JSX.ButtonHTMLAttributes<HTMLButtonElement>;
  /** Defaults for Toast.Positioner when the toast is anchored. */
  positionerProps?: ToastManagerPositionerProps;
  /** Custom data for the toast. */
  data?: Data;
};
```

### ToastManagerAddOptions

All fields of `ToastObject` except `ref`, `height`, `limited` and `updateKey`, with `id` optional.

### ToastManagerUpdateOptions

```ts
type ToastManagerUpdateOptions<Data extends object> = Partial<{
  title: JSX.Element;
  type: string;
  description: JSX.Element;
  timeout: number;
  priority: "low" | "high";
  onClose: () => void;
  onRemove: () => void;
  actionProps: JSX.ButtonHTMLAttributes<HTMLButtonElement>;
  positionerProps: ToastManagerPositionerProps;
  data: Data;
}>;
```

### ToastManagerPromiseOptions

```ts
type ToastManagerPromiseOptions<Value, Data extends object> = {
  loading: string | ToastManagerUpdateOptions<Data>;
  success:
    | string
    | ToastManagerUpdateOptions<Data>
    | ((value: Value) => string | ToastManagerUpdateOptions<Data>);
  error:
    | string
    | ToastManagerUpdateOptions<Data>
    | ((error: unknown) => string | ToastManagerUpdateOptions<Data>);
};
```

### ToastManagerPositionerProps

Every prop of `Toast.Positioner` except `toast`, including `class`, `style` and `render`.

```ts
type ToastManagerPositionerProps = Omit<
  Toast.Positioner.Props,
  "anchor" | "toast"
> & {
  /** An element to position the toast against. */
  anchor?: Element | null;
};
```

## Differences from Base UI

- `useToastManager().toasts` is a reactive getter on the returned object. Read it through the object (`toastManager.toasts`) so it stays reactive. Destructuring it as in the React docs reads it once.
- `ToastObject.ref` is a plain `{ current }` object instead of a React ref, and `actionProps` takes Solid button attributes.
- The default `Data` type of `ToastObject`, `ToastManager` and `useToastManager` is `Record<string, unknown>` instead of `any`, so custom data needs a type argument or a type guard.
- `Toast.Positioner` is a manual popover placed by CSS anchor positioning, not Floating UI. `sideOffset` and `alignOffset` take numbers only (no offset function). The browser flips sides through `position-try-fallbacks`, then a measure pass shifts the popup into `collisionBoundary` less `collisionPadding` like Floating UI's `shift` and `limitShift`, and moves the arrow and `--transform-origin` with it. `collisionAvoidance.align` set to `"flip"` shifts like `"shift"` and only swaps start and end when the browser's inline flip fits, `fallbackAxisSide` is not supported, and `disableAnchorTracking` only pauses the measure pass because the browser always tracks the anchor.
- `Toast.Positioner` also sets `--toast-index` and the `data-starting-style` and `data-ending-style` attributes.
- `Toast.Positioner` only shows when the anchor is an `HTMLElement`, because the popover is opened with it as the `source`.
- `Toast.Portal` takes an element, a shadow root, a function returning one, or `null` as `container`. A ref object is not accepted, pass a function that returns the element instead.
- The `render` prop also accepts a tag name. The element form exists but only works in the browser, so examples use the function form.
- `Toast.Action` and `Toast.Close` also accept a `disabled` prop.
- Swipe to dismiss is also skipped for elements with `data-swipe-ignore`, besides `data-base-ui-swipe-ignore`.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
