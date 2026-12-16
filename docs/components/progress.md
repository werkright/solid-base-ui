# Progress

Displays the status of a task that takes a long time.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Progress } from "@werkright/solid-base-ui/progress";

<Progress.Root>
  <Progress.Label />
  <Progress.Track>
    <Progress.Indicator />
  </Progress.Track>
  <Progress.Value />
</Progress.Root>;
```

## Examples

### Progress bar

The value is a signal. A timer advances it to simulate a running export.

```tsx
import { createSignal, onSettled } from "solid-js";
import { Progress } from "@werkright/solid-base-ui/progress";
import "./progress.css";

export default function ExampleProgress() {
  const [value, setValue] = createSignal(20);

  onSettled(() => {
    const interval = setInterval(() => {
      setValue((current) => Math.min(100, Math.round(current + Math.random() * 25)));
    }, 1000);
    return () => clearInterval(interval);
  });

  return (
    <Progress.Root class="Progress" value={value()}>
      <Progress.Label class="Label">Export data</Progress.Label>
      <Progress.Value class="Value" />
      <Progress.Track class="Track">
        <Progress.Indicator class="Indicator" />
      </Progress.Track>
    </Progress.Root>
  );
}
```

```css
.Progress {
  display: grid;
  grid-template-columns: 1fr 1fr;
  row-gap: 0.5rem;
  width: 15rem;
  max-width: 100%;
}

.Label {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: oklch(14.5% 0 0deg);

  @media (prefers-color-scheme: dark) {
    color: white;
  }
}

.Value {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: oklch(14.5% 0 0deg);
  text-align: right;

  @media (prefers-color-scheme: dark) {
    color: white;
  }
}

.Track {
  grid-column: 1 / 3;
  overflow: hidden;
  height: 0.25rem;
  background-color: oklch(92.2% 0 0deg);

  @media (prefers-color-scheme: dark) {
    background-color: oklch(26.9% 0 0deg);
  }
}

.Indicator {
  background-color: oklch(14.5% 0 0deg);
  transition: width 500ms;

  @media (prefers-color-scheme: dark) {
    background-color: white;
  }
}
```

### Indeterminate and custom value text

Pass `null` as the value for an indeterminate bar. `Progress.Value` accepts a function child that receives the formatted value and the raw value.

```tsx
<Progress.Root value={null}>
  <Progress.Label>Connecting</Progress.Label>
  <Progress.Value>
    {(formatted, value) => (value == null ? "Waiting" : formatted)}
  </Progress.Value>
  <Progress.Track>
    <Progress.Indicator />
  </Progress.Track>
</Progress.Root>
```

## API reference

Every part accepts `class`, `style` and `render`. `class` and `style` take a value or a function of the state, `render` takes `(props, state) => JSX.Element`, a tag name or a JSX element. They are listed once here and left out of the tables below.

| Prop   | Type                                                                                     | Default | Description                                                             |
| :----- | :--------------------------------------------------------------------------------------- | :------ | :---------------------------------------------------------------------- |
| class  | `string \| ((state: Progress.Root.State) => string \| undefined)`                        | -       | CSS class, or a function that returns a class from state.              |
| style  | `JSX.CSSProperties \| string \| ((state) => JSX.CSSProperties \| string \| undefined)`   | -       | Style, or a function that returns a style from state.                  |
| render | `((props, state) => JSX.Element) \| string \| JSX.Element`                               | -       | Replaces the element. Prefer the function form, it also works with SSR. |

All parts share the root state and render the same data attributes.

| Data attribute     | Type | Description                                         |
| :----------------- | :--- | :-------------------------------------------------- |
| data-complete      | -    | Present when the progress has completed.            |
| data-indeterminate | -    | Present when the progress is in indeterminate state. |
| data-progressing   | -    | Present while the progress is progressing.          |

```ts
type ProgressRootState = {
  status: "indeterminate" | "progressing" | "complete";
};
```

The type is exported as `Progress.Status`.

### Root

Groups all parts of the progress bar and provides the task completion status to screen readers. Renders a `<div>` element with `role="progressbar"`.

| Prop             | Type                                                          | Default | Description                                                                                         |
| :--------------- | :------------------------------------------------------------ | :------ | :-------------------------------------------------------------------------------------------------- |
| value (required) | `number \| null`                                              | -       | The current value. The component is indeterminate when the value is `null`.                         |
| min              | `number`                                                      | `0`     | The minimum value.                                                                                  |
| max              | `number`                                                      | `100`   | The maximum value.                                                                                  |
| format           | `Intl.NumberFormatOptions`                                    | -       | Options to format the value. Without it the value is shown as a percentage of the range.          |
| locale           | `Intl.LocalesArgument`                                        | -       | The locale used by `Intl.NumberFormat`. Defaults to the runtime locale.                              |
| getAriaValueText | `(formattedValue: string, value: number \| null) => string`   | -       | Returns a human readable text alternative for the current value.                                   |
| aria-valuetext   | `string`                                                      | -       | A fixed text alternative. Overrides `getAriaValueText` and the default.                             |

### Track

Contains the progress bar indicator. Renders a `<div>` element.

### Indicator

Visualizes the completion status of the task. Renders a `<div>` element. While the value is known it sets an inline `width` equal to the percentage, plus `inset-inline-start: 0` and `height: inherit`.

### Value

A text element displaying the current value. Renders a `<span>` element with `aria-hidden="true"`.

| Prop     | Type                                                                          | Default | Description                                                                                                        |
| :------- | :---------------------------------------------------------------------------- | :------ | :----------------------------------------------------------------------------------------------------------------- |
| children | `((formattedValue: string \| null, value: number \| null) => JSX.Element) \| null` | -  | Custom rendering. While indeterminate the first argument is `"indeterminate"`. Without children the formatted value is shown, nothing while indeterminate. |

### Label

An accessible label for the progress bar. Renders a `<span>` element. Its `id` (given or generated) becomes the root's `aria-labelledby`.

## Differences from Base UI

- `render` also accepts a tag name. The JSX element form spreads props onto an already created node, so it only works in the browser. Use the function form when rendering on the server.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
