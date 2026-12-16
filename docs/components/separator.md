# Separator

A separator element accessible to screen readers.

## Anatomy

Import the component and use it as a single part.

```tsx
import { Separator } from "@werkright/solid-base-ui/separator";

<Separator />;
```

## Examples

### Vertical separator in a link row

```tsx
import { Separator } from "@werkright/solid-base-ui/separator";
import "./separator.css";

export default function ExampleSeparator() {
  return (
    <div class="Container">
      <a href="#" class="Link">Home</a>
      <a href="#" class="Link">Pricing</a>
      <a href="#" class="Link">Blog</a>
      <a href="#" class="Link">Support</a>

      <Separator orientation="vertical" class="Separator" />

      <a href="#" class="Link">Log in</a>
      <a href="#" class="Link">Sign up</a>
    </div>
  );
}
```

```css
.Container {
  display: flex;
  gap: 1rem;
  text-wrap: nowrap;
}

.Separator {
  width: 1px;
  background-color: oklch(87% 0 0deg);

  @media (prefers-color-scheme: dark) {
    background-color: oklch(37.1% 0 0deg);
  }
}

.Link {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: oklch(14.5% 0 0deg);
  text-decoration-line: none;
  text-decoration-color: oklch(87% 0 0deg);
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;

  @media (prefers-color-scheme: dark) {
    color: white;
    text-decoration-color: oklch(37.1% 0 0deg);
  }

  @media (hover: hover) {
    &:hover {
      text-decoration-line: underline;
    }
  }

  &:focus-visible {
    outline: 2px solid oklch(14.5% 0 0deg);
    outline-offset: 2px;
    text-decoration-line: none;

    @media (prefers-color-scheme: dark) {
      outline-color: white;
    }
  }
}
```

## API reference

### Separator

A separator element accessible to screen readers. Renders a `<div>` element with `role="separator"` and `aria-orientation`.

| Prop        | Type                                                                        | Default        | Description                                                                         |
| :---------- | :-------------------------------------------------------------------------- | :------------- | :---------------------------------------------------------------------------------- |
| orientation | `"horizontal" \| "vertical"`                                                | `"horizontal"` | The orientation of the separator.                                                   |
| class       | `string \| ((state: Separator.State) => string \| undefined)`               | -              | CSS class applied to the element, or a function that returns a class from state.    |
| style       | `JSX.CSSProperties \| string \| ((state: Separator.State) => JSX.CSSProperties \| string \| undefined)` | - | Style applied to the element, or a function that returns a style from state. |
| render      | `((props, state: Separator.State) => JSX.Element) \| string \| JSX.Element` | -              | Replaces the element. Prefer the function form, it also works with SSR.             |

| Data attribute   | Type                         | Description                                 |
| :--------------- | :--------------------------- | :------------------------------------------ |
| data-orientation | `"horizontal" \| "vertical"` | Indicates the orientation of the separator. |

```ts
type SeparatorState = {
  orientation: "horizontal" | "vertical";
};
```

## Differences from Base UI

- `render` also accepts a tag name such as `"hr"`. The JSX element form spreads props onto an already created node, so it only works in the browser. Use the function form when rendering on the server.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
