# useRender

A helper that gives your own components a `render` prop.

`useRender` lets you build components that accept a `render` prop to replace their default element, with the same behavior as the library's parts. It turns state into data attributes, resolves the `render` prop in all its forms and merges refs.

```ts
import { useRender } from "@werkright/solid-base-ui/use-render";
```

## Examples

A `render` prop on a custom Text component lets its users replace the default `<p>` with another tag or component.

```tsx
import { omit } from "solid-js";
import { mergeProps } from "@werkright/solid-base-ui/merge-props";
import { useRender } from "@werkright/solid-base-ui/use-render";

interface TextProps extends useRender.ComponentProps<"p"> {}

function Text(props: TextProps) {
  return useRender({
    defaultTagName: "p",
    get render() {
      return props.render;
    },
    props: mergeProps({ class: "text" }, omit(props, "render")),
  });
}

export default function ExampleText() {
  return (
    <div>
      <Text>Text component rendered as a paragraph tag</Text>
      <Text render="strong">Text component rendered as a strong tag</Text>
      <Text render={(props) => <em {...props} />}>Text component rendered as an em tag</Text>
    </div>
  );
}
```

```css
.text {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
}
```

Pass `render` through a getter, as above, so a changed `render` prop is picked up. Reading `props.render` once at the top of the component would freeze it.

The function form of `render` gives full control over where the props go, and it also receives the component's state. Pass `state` as a function so it stays reactive. Each state key also becomes a data attribute (`data-odd` below).

```tsx
import { createSignal, omit } from "solid-js";
import { mergeProps } from "@werkright/solid-base-ui/merge-props";
import { useRender } from "@werkright/solid-base-ui/use-render";

type CounterState = { odd: boolean };

interface CounterProps extends useRender.ComponentProps<"button", CounterState> {}

function Counter(props: CounterProps) {
  const [count, setCount] = createSignal(0);

  const defaultProps: useRender.ElementProps<"button"> = {
    class: "counter",
    type: "button",
    onClick: () => setCount((value) => value + 1),
    get "aria-label"() {
      return `Count is ${count()}, click to increase.`;
    },
  };

  return useRender({
    defaultTagName: "button",
    get render() {
      return props.render;
    },
    state: () => ({ odd: count() % 2 === 1 }),
    props: mergeProps(defaultProps, omit(props, "render")),
    children: (
      <>
        Counter: <span class="count">{count()}</span>
      </>
    ),
  });
}

export default function ExampleCounter() {
  return (
    <Counter
      render={(props, state) => (
        <span class="row">
          <button {...props} />
          <span class="suffix">{state.odd ? "odd" : "even"}</span>
        </span>
      )}
    />
  );
}
```

```css
.counter {
  height: 2rem;
  padding: 0 0.75rem;
  font-variant-numeric: tabular-nums;

  &[data-odd] {
    font-style: italic;
  }
}

.row {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
```

## Merging props

[`mergeProps`](./merge-props.md) merges two or more sets of props. Event handlers are chained, refs composed, `class` and `style` combined, and for everything else the rightmost value wins. Use it to put defaults under the user's props, as above, and inside the function form of `render`.

```tsx
<Component
  render={(props, state) => <button {...mergeProps(props, { class: "button" })} />}
/>
```

## Merging refs

To keep your own ref to the element while still accepting the user's `ref`, pass yours as the `ref` parameter. It is composed with any `ref` in `props`, and both receive the element.

```tsx
import { omit, onSettled } from "solid-js";

function Text(props: TextProps) {
  let element: HTMLElement | undefined;

  onSettled(() => {
    console.log(element?.offsetWidth);
  });

  return useRender({
    defaultTagName: "p",
    ref: (node: HTMLElement) => (element = node),
    get render() {
      return props.render;
    },
    props: omit(props, "render"),
  });
}
```

Solid has no `forwardRef`. A `ref` the user passes is just another prop, and it arrives inside `props`.

## TypeScript

Two types describe the props.

- `useRender.ComponentProps<Tag, State>` is the public props type of your component. It holds the element's attributes plus `render`, and `class` and `style` that also accept a function of state.
- `useRender.ElementProps<Tag>` is the attribute type of the element itself, without `render`.

```tsx
interface ButtonProps extends useRender.ComponentProps<"button"> {}

function Button(props: ButtonProps) {
  const defaultProps: useRender.ElementProps<"button"> = {
    class: "button",
    type: "button",
    children: "Click me",
  };

  return useRender({
    defaultTagName: "button",
    get render() {
      return props.render;
    },
    props: mergeProps(defaultProps, omit(props, "render")),
  });
}
```

## Migrating from Radix UI

Radix uses an `asChild` prop, implemented with its `Slot` component. Here, as in Base UI, a `render` prop does the same job. See the [composition guide](../handbook/composition.md).

```jsx
import { Slot } from "radix-ui";

function Button({ asChild, ...props }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp {...props} />;
}

<Button asChild>
  <MyButton className="primary">Submit</MyButton>
</Button>;
```

The equivalent with `useRender`.

```tsx
function Button(props: useRender.ComponentProps<"button">) {
  return useRender({
    defaultTagName: "button",
    get render() {
      return props.render;
    },
    props: omit(props, "render"),
  });
}

<Button render={(props) => <MyButton class="primary" {...props} />}>Submit</Button>;
```

## Render prop and polymorphism

The `render` prop is mainly for composing event handlers and behavior. In most cases it should render the same tag as the default element.

Rendering a different tag needs more care, because some default props are only valid on the original element. `type="button"` is only valid on a `<button>`, for example. The component cannot know which element `render` will produce before it renders, and on the server it never will, so such props need an explicit signal. That is why [Button](../components/button.md) has a `nativeButton` prop.

## API reference

```tsx
const element = useRender({
  // parameters
});
```

### Parameters

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultTagName` | `keyof JSX.IntrinsicElements` | `"div"` | The element rendered when `render` is not given. |
| `render` | `useRender.RenderProp<State>` | | A function `(props, state) => JSX.Element`, a tag name, or a JSX element. |
| `props` | `Record<string, unknown>` | | Props for the element, usually your defaults merged with the user's props. |
| `state` | `State \| (() => State)` | | The component's state. Pass a function to keep it reactive. Each key becomes a data attribute. |
| `stateAttributesMapping` | `{ [K in keyof State]?: (value) => Record<string, string> \| null }` | | Custom data attributes for a state key, replacing the default `data-<key>`. |
| `children` | `JSX.Element` | | Children of the element. Falls back to `props.children`. |
| `ref` | `unknown` | | A ref or array of refs, composed with `props.ref`. |
| `enabled` | `boolean` | `true` | When `false`, nothing is rendered and `null` is returned. Read once. |

### Return value

`JSX.Element`, or `null` when `enabled` is `false`.

### Default state attributes

A state value of `true` becomes an empty attribute (`data-odd=""`). Other truthy values become their string. `false`, `undefined`, `null`, `0` and `""` remove the attribute. Keys are lowercased, so `{ isOpen: true }` renders `data-isopen`.

### Types

| Type | Description |
| --- | --- |
| `useRender.ComponentProps<Tag, State>` | Attributes of `Tag` plus `render`, and `class` and `style` as values or functions of `State`. |
| `useRender.ElementProps<Tag>` | `JSX.IntrinsicElements[Tag]`. |
| `useRender.RenderProp<State>` | The three forms of `render`. |
| `useRender.Parameters<State>` | The parameter object above. |

## Differences from Base UI

- `useRender` is called once when your component is created, like everything in a Solid component. Base UI's hook runs on every React render. Pass `render` through a getter and `state` as a function so changes are picked up.
- `render` also accepts a tag name. The JSX element form works in the browser only, see [Composition](../handbook/composition.md#the-jsx-element-form).
- Refs are passed as the `ref` parameter or inside `props`, there is no `forwardRef` step.
- `enabled` is read once. Base UI reads it on every render.
- `ElementProps` is the plain intrinsic element type. Base UI's version also covers React ref attributes.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
