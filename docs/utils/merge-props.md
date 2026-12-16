# mergeProps

A utility to merge several sets of Solid props.

`mergeProps` combines several prop objects (for example a part's props and your own) into one object you can spread onto an element. It works like `Object.assign`, where the rightmost value wins, with special cases for event handlers, refs, `class` and `style`. The result stays reactive. Values are read through getters, so signals read in the inputs keep updating.

```ts
import { mergeProps } from "@werkright/solid-base-ui/merge-props";
```

## How merging works

- For most keys the rightmost value wins.

  ```ts
  mergeProps({ id: "a", dir: "ltr" }, { id: "b" }); // { id: "b", dir: "ltr" }
  ```

- Event handlers (`on` followed by an uppercase letter) are chained. The rightmost handler runs first, then the ones to its left.

  ```ts
  mergeProps({ onClick: a }, { onClick: b }); // b runs, then a
  ```

  The merged handler adds `event.preventBaseUIHandler()` to the event. Calling it in a handler skips the handlers to its left. It does not call `preventDefault()` or `stopPropagation()`.

- `ref` values are composed. Every ref in every input receives the element.

  ```ts
  mergeProps({ ref: refA }, { ref: refB }); // both refA and refB receive the element
  ```

- `class` values are combined into a Solid class array, so strings, objects and arrays all work.
- `style` values are merged into one object. Keys from the rightmost style win. String styles such as `"color: red"` are parsed first.

### Preventing a part's own handler

With the function form of `render`, the props you receive already contain the part's handlers. Merge your own handler on the right with `mergeProps`, and call `preventBaseUIHandler()` to stop the part's logic from running. This toggle ignores presses while it is locked.

```tsx
import { createSignal } from "solid-js";
import { mergeProps } from "@werkright/solid-base-ui/merge-props";
import { Toggle } from "@werkright/solid-base-ui/toggle";

type PreventableClick = MouseEvent & { preventBaseUIHandler: () => void };

export default function LockedToggle() {
  const [locked, setLocked] = createSignal(true);
  const [pressed, setPressed] = createSignal(true);

  return (
    <div class="container">
      <Toggle
        aria-label="Favorite"
        pressed={pressed()}
        onPressedChange={(next) => setPressed(next)}
        class="toggle"
        render={(props, state) => (
          <button
            type="button"
            {...mergeProps(props, {
              onClick(event: PreventableClick) {
                if (locked()) event.preventBaseUIHandler();
              },
            })}
          >
            {state.pressed ? "Favorited" : "Not favorited"}
          </button>
        )}
      />
      <span class="label">Favorite {locked() ? "(locked)" : "(unlocked)"}</span>
      <button type="button" class="button" onClick={() => setLocked((value) => !value)}>
        {locked() ? "Unlock" : "Lock"}
      </button>
    </div>
  );
}
```

```css
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.toggle {
  display: flex;
  align-items: center;
  height: 2rem;
  padding: 0 0.5rem;
  border: none;
  background: none;
  color: light-dark(oklch(43.9% 0 0deg), oklch(70.8% 0 0deg));

  &[data-pressed] {
    color: light-dark(oklch(14.5% 0 0deg), white);
  }
}

.label {
  font-size: 0.875rem;
}
```

## Passing a function instead of an object

Each argument can be a props object or a function. A function receives the props merged so far (left to right) and returns the next props object. Its result replaces the accumulated props completely, so it has to chain earlier handlers itself.

```ts
const merged = mergeProps(
  {
    onClick(event: MouseEvent) {
      // handler from earlier props
    },
  },
  (props) => ({
    onClick(event: MouseEvent) {
      props.onClick?.(event);
      // your logic
    },
  }),
);
```

Handlers returned by a function are not skipped automatically when `preventBaseUIHandler()` was called. Check `event.baseUIHandlerPrevented` in them and return early when it is true.

## API reference

### mergeProps

Accepts any number of arguments, each a props object, a function returning one, or `undefined`.

| Parameter | Type | Description |
| --- | --- | --- |
| `...inputs` | `(T \| ((merged: T) => T) \| undefined)[]` | Props to merge, later ones win. |

Returns the merged props, `T`.

### mergePropsN

The same as `mergeProps`, taking one array instead of separate arguments.

| Parameter | Type | Description |
| --- | --- | --- |
| `inputs` | `(T \| ((merged: T) => T) \| undefined)[]` | Props to merge, later ones win. |

### mergeClassNames

Combines two class name strings the way Base UI orders them, with the second one first.

| Parameter | Type | Description |
| --- | --- | --- |
| `ourClassName` | `string \| undefined` | The class set by the part. |
| `theirClassName` | `string \| undefined` | The class set by the user. |

Returns `string | undefined`. `mergeClassNames("a", "b")` returns `"b a"`. When one side is empty the other is returned unchanged.

### makeEventPreventable

Adds `preventBaseUIHandler()` to an event, so a handler you call yourself can skip later handlers. Calling it sets `event.baseUIHandlerPrevented` to `true`.

| Parameter | Type | Description |
| --- | --- | --- |
| `event` | `E extends Event` | The event to extend. |

Returns the same event, typed `BaseUIEvent<E>`, with `baseUIHandlerPrevented` set to `false`.

## Differences from Base UI

- `ref` values are composed here. Base UI keeps only the rightmost ref.
- `class` values become a Solid class array instead of one concatenated string. Base UI puts the rightmost class first in the string. `mergeClassNames` keeps Base UI's string behavior for code that needs it.
- `mergeProps` takes any number of arguments. Base UI's `mergeProps` takes up to five and points to `mergePropsN` for more. Both exist here and behave the same.
- Solid handlers receive native DOM events. Base UI only adds `preventBaseUIHandler()` to React synthetic events and runs every handler for other events.
- The result keeps getters instead of copying values, so it stays reactive. Spread it in JSX, do not destructure it.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
