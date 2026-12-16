# Direction Provider

Enables right to left behavior for the components.

```tsx
import { DirectionProvider } from "@werkright/solid-base-ui/direction-provider";
import { Slider } from "@werkright/solid-base-ui/slider";

export default function ExampleDirectionProvider() {
  return (
    <div dir="rtl">
      <DirectionProvider direction="rtl">
        <Slider.Root defaultValue={25}>
          <Slider.Control class="control">
            <Slider.Track class="track">
              <Slider.Indicator class="indicator" />
              <Slider.Thumb aria-label="Volume" class="thumb" />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
      </DirectionProvider>
    </div>
  );
}
```

```css
.control {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  width: 14rem;
  padding-block: 0.75rem;
  touch-action: none;
  user-select: none;
}

.track {
  width: 100%;
  height: 0.25rem;
  background-color: light-dark(oklch(92.2% 0 0deg), oklch(26.9% 0 0deg));
}

.indicator {
  background-color: light-dark(oklch(14.5% 0 0deg), white);
}

.thumb {
  box-sizing: border-box;
  width: 1rem;
  height: 1rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));

  &:has(:focus-visible) {
    outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
    outline-offset: 2px;
  }
}
```

## Anatomy

Import the component and wrap it around your app or a group of components.

```tsx
import { DirectionProvider } from "@werkright/solid-base-ui/direction-provider";

<DirectionProvider>{/* your app or a group of components */}</DirectionProvider>;
```

`<DirectionProvider>` tells the components below it which reading direction to assume for their behavior, such as which arrow key moves a slider thumb forward. It does not change HTML or CSS. Set the `dir="rtl"` attribute or `direction: rtl` yourself.

## Which components read it

Slider, OTP Field, Combobox, Autocomplete and Scroll Area read the provider.

Roving focus in Tabs, Toolbar, Toggle Group, Radio Group and Menubar, and the side reported by a Positioner (`inline-start` and `inline-end`), follow the computed CSS `direction` of the element instead. They are correct as long as `dir` is set on the page, which you need anyway for the layout. Setting `dir` and the provider to the same value keeps every component consistent.

## API reference

### DirectionProvider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `direction` | `TextDirection` | `"ltr"` | The reading direction of the text. |
| `children` | `JSX.Element` | | |

### useDirection

Returns an accessor of the current direction. Call it inside JSX, a memo or an effect to track changes. Outside any provider it returns `"ltr"`.

```tsx
import { useDirection } from "@werkright/solid-base-ui/direction-provider";

function DirectionLabel() {
  const direction = useDirection();
  return <span>{direction()}</span>;
}
```

This is useful for content that is portaled outside the element that carries `dir`.

| Return value | Type |
| --- | --- |
| accessor | `() => TextDirection` |

### TextDirection

```ts
type TextDirection = "ltr" | "rtl";
```

## Differences from Base UI

- `useDirection()` returns an accessor, `() => TextDirection`, instead of the value. Call it to read the direction.
- Roving focus and the Positioner's logical sides read the CSS `direction` of the element, not the provider. In Base UI they read the provider.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
