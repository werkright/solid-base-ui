# Composition

How to compose the components with your own Solid components.

## The `render` prop

Every part renders one element. The `render` prop replaces it, in one of three forms.

| Form | Example | Server rendering |
| --- | --- | --- |
| Function | `render={(props, state) => <a {...props} />}` | yes |
| Tag name | `render="h2"` | yes |
| JSX element | `render={<a href="/jobs" />}` | browser only |

The function form is the recommended one. It receives the part's merged props (attributes, event handlers, ref, children) and its state, and returns any JSX. Spread `props` on the element that should become the part.

## Composing your own components

Most triggers render a `<button>`. To use your own button instead, render it from the function form and spread the props onto it.

```tsx
<Menu.Trigger render={(props) => <MyButton size="md" {...props} />}>
  Open menu
</Menu.Trigger>
```

Your component must pass everything it receives on to its DOM element, `ref` included. Spreading the props object does that in Solid.

```tsx
import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

type MyButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: "sm" | "md";
};

function MyButton(props: MyButtonProps) {
  const rest = omit(props, "size");
  return <button {...rest} class={["button", props.size === "md" && "button-md"]} />;
}
```

If `MyButton` sets `class` itself like this, it replaces the class the part passes in. Merge them with [`mergeProps`](../utils/merge-props.md) when both should apply.

## Composing several components

Function forms nest as deep as needed. Each outer part hands its props to the next part as that part's own props, and the inner part merges them with its own. Event handlers chain, refs compose and the ARIA attributes of both parts end up on the button. A trigger that opens a menu, also opens a dialog and has a tooltip is a common case.

```tsx
<Dialog.Root>
  <Menu.Root>
    <Tooltip.Root>
      <Tooltip.Trigger
        render={(tooltipProps) => (
          <Dialog.Trigger
            {...tooltipProps}
            render={(dialogProps) => (
              <Menu.Trigger
                {...dialogProps}
                render={(menuProps) => <MyButton size="md" {...menuProps} />}
              >
                Open menu
              </Menu.Trigger>
            )}
          />
        )}
      />
      <Tooltip.Portal>{/* ... */}</Tooltip.Portal>
    </Tooltip.Root>
    <Menu.Portal>{/* ... */}</Menu.Portal>
  </Menu.Root>
  <Dialog.Portal>{/* ... */}</Dialog.Portal>
</Dialog.Root>
```

## Changing the default element

`render` also changes which element a part renders. `<Accordion.Header>` renders an `<h3>`. To fit the heading levels of your page, render an `<h2>`.

```tsx
import { Accordion } from "@werkright/solid-base-ui/accordion";

export default function Faq() {
  return (
    <Accordion.Root>
      <Accordion.Item>
        <Accordion.Header render="h2">
          <Accordion.Trigger>What is solid-base-ui?</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>Unstyled Solid components with the Base UI API.</Accordion.Panel>
      </Accordion.Item>
    </Accordion.Root>
  );
}
```

Each part renders the most fitting element by default. Change it case by case only. Some defaults only make sense on the original element. Button, for example, sets `type="button"` only when it renders a native button, which its `nativeButton` prop controls.

## Rendering from state

The function form also receives the part's state, so the content can depend on it.

```tsx
<Switch.Thumb
  render={(props, state) => (
    <span {...props}>{state.checked ? <CheckedIcon /> : <UncheckedIcon />}</span>
  )}
/>
```

`state` is reactive. Read it inside JSX, as above, and the content updates when the state changes. Reading it at the top of the function would read it once.

## The JSX element form

`render={<a href="/jobs" />}` creates the element first, then spreads the part's props onto it. The element's own attributes, class and style win, and its own children win over the part's children.

This needs a real DOM node, so the element form only works in the browser. On the server the part falls back to its default element, and hydration would not match. Use it only in apps that render on the client. Everywhere else use the function form.

## Differences from Base UI

- Base UI recommends the element form (`render={<MyButton />}`) and treats the function form as an optimization. Here the function form is the default, because it is the one that renders on the server.
- The tag name form (`render="h2"`) is an addition. Base UI accepts an element or a function only.
- Solid passes JSX as already created nodes, not as descriptions like React elements. That is why the element form cannot be cloned on the server.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
