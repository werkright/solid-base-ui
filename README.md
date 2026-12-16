# solid-base-ui

Headless UI primitives for SolidJS 2, built on native web features, with Base UI's part names and `data-*` attributes so shadcn style components port over directly.

Not affiliated with MUI or Base UI.

| Primitive               | Native base                                         |
| ----------------------- | --------------------------------------------------- |
| `Button`                | `<button>`, `focusableWhenDisabled`                 |
| `Input`, `Field`        | `<input>`, `<label for>`, `aria-describedby`        |
| `Toggle`, `ToggleGroup` | `<button aria-pressed>`, arrow key focus            |
| `Select`                | customizable `<select>` (`appearance: base-select`) |
| `Menu`                  | Popover API and CSS anchor positioning              |
| `Collapsible`           | `<details>` and `<summary>`                         |

No polyfills: browsers without a feature fall back to the native control.

## Use

The package ships JSX source under the `solid` export condition, `@solidjs/vite-plugin` compiles it with the app's own settings (client, server or hydratable).

```tsx
import { Toggle } from "solid-base-ui/toggle";

<Toggle pressed={on()} onPressedChange={setOn} class="data-pressed:bg-muted">
  Bold
</Toggle>;
```

Peer dependencies are `solid-js` and `@solidjs/web` 2.x. MIT licensed.
