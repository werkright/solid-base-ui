# TypeScript

How to use the TypeScript types of the components.

## Namespaces

Types are organized in namespaces. Every part has two core types.

- `Props`, such as `Tooltip.Root.Props`
- `State`, such as `Tooltip.Root.State`

### Props

When you wrap a part, use its `Props` type to accept all of its props.

```tsx
import { Tooltip } from "@werkright/solid-base-ui/tooltip";

function MyTooltip(props: Tooltip.Root.Props) {
  return <Tooltip.Root {...props} />;
}
```

Spread `props` as a whole, as above. Destructuring would break Solid's reactivity. Use `omit` from `solid-js` to take props out before spreading.

### State

`State` is the state a part passes to `class`, `style` and `render` functions. Positioner parts such as `<Popover.Positioner>` have state that describes where the popup sits relative to its anchor.

```tsx
import { Popover } from "@werkright/solid-base-ui/popover";

function renderPositioner(props: Record<string, unknown>, state: Popover.Positioner.State) {
  return (
    <div
      {...props}
      data-description={`${state.open ? "open" : "closed"}, ${state.side} side, ${state.align} aligned, anchor ${state.anchorHidden ? "hidden" : "visible"}`}
    />
  );
}

<Popover.Positioner render={renderPositioner} />;
```

`props` of a render function is typed `Record<string, unknown>`. Spread it as a whole onto your element.

### Events

Types for change events are exported on the part namespaces too.

- `ChangeEventDetails` (such as `Combobox.Root.ChangeEventDetails`) is the object passed to change handlers like `onValueChange`.
- `OpenChangeEventDetails` (such as `Combobox.Root.OpenChangeEventDetails`) is passed to `onOpenChange` on components whose `ChangeEventDetails` is shared with other handlers.
- `ChangeEventReason` (such as `Combobox.Root.ChangeEventReason`) is the union of possible reasons.

```tsx
function onValueChange(value: string, eventDetails: Combobox.Root.ChangeEventDetails) {
  console.log(value, eventDetails.reason);
}

function onOpenChange(open: boolean, eventDetails: Combobox.Root.OpenChangeEventDetails) {
  console.log(open, eventDetails.reason);
}
```

On popups such as Popover and Menu, `ChangeEventDetails` includes `preventUnmountOnClose()`. See [Animation](./animation.md#manual-unmounting).

### Other types

Some parts export further types. This list is not complete, and each is documented on its component page.

- Popups take an `actionsRef` prop for imperative methods. `Menu.Root.Actions` is the shape of the object behind `actionsRef` on `<Menu.Root>`.
- The `toast` object on `<Toast.Root>` has many fields. `Toast.Root.ToastObject` is its interface.
- [`useRender.ComponentProps`](../utils/use-render.md#typescript) is the props type of a component with a `render` prop. Use it for your own components.

## Refs

There is no `Ref` type to import. A `ref` prop accepts a variable (`let element: HTMLDivElement | undefined` with `ref={element}`) or a callback (`ref={(node) => ...}`), as in all Solid components. `actionsRef` takes an object `{ current: Actions | null }`.

## Differences from Base UI

- React types become Solid types. `React.ReactNode` is `JSX.Element` from `@solidjs/web`, `React.Ref` is a ref variable or callback, and `className` is `class`.
- Render functions receive `props` typed `Record<string, unknown>`. Base UI types them as the element's HTML props.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
