# Tabs

A component for toggling between related panels on the same page.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Tabs } from "@werkright/solid-base-ui/tabs";

<Tabs.Root>
  <Tabs.List>
    <Tabs.Tab />
    <Tabs.Indicator />
  </Tabs.List>
  <Tabs.Panel />
</Tabs.Root>;
```

## Examples

### Hero

```tsx
import { Tabs } from "@werkright/solid-base-ui/tabs";

export default function ExampleTabs() {
  return (
    <Tabs.Root class="Root" defaultValue="overview">
      <Tabs.List class="List">
        <Tabs.Tab class="Tab" value="overview">
          Overview
        </Tabs.Tab>
        <Tabs.Tab class="Tab" value="projects">
          Projects
        </Tabs.Tab>
        <Tabs.Tab class="Tab" value="account">
          Account
        </Tabs.Tab>
        <Tabs.Indicator class="Indicator" />
      </Tabs.List>
      <div class="PanelViewport">
        <Tabs.Panel class="Panel" value="overview">
          <p class="Paragraph">Workspace stats and activity.</p>
        </Tabs.Panel>
        <Tabs.Panel class="Panel" value="projects">
          <p class="Paragraph">Milestones and deadlines.</p>
        </Tabs.Panel>
        <Tabs.Panel class="Panel" value="account">
          <p class="Paragraph">Profile and preferences.</p>
        </Tabs.Panel>
      </div>
    </Tabs.Root>
  );
}
```

```css
.Root {
  box-sizing: border-box;
  width: 100%;
  max-width: 20rem;
}

.List {
  display: flex;
  position: relative;
  z-index: 1;
  gap: 0.25rem;
  margin-bottom: -1px;
}

.Tab {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  margin: 0;
  outline: 0;
  background: none;
  color: oklch(43.9% 0 0deg);
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1.25rem;
  user-select: none;
  white-space: nowrap;
  padding-inline: 0.5rem;
  padding-block: 0;
  height: calc(2rem + 1px);
}

.Tab:hover,
.Tab[data-active] {
  color: oklch(14.5% 0 0deg);
}

.Tab:focus-visible {
  outline: 2px solid oklch(14.5% 0 0deg);
  outline-offset: -1px;
}

.Indicator {
  box-sizing: border-box;
  position: absolute;
  z-index: -1;
  left: 0;
  top: 0;
  translate: var(--active-tab-left);
  width: var(--active-tab-width);
  height: 100%;
  transition-property: translate, width;
  transition-duration: 150ms;
  transition-timing-function: ease-in-out;
  border-top: 1px solid oklch(14.5% 0 0deg);
  border-inline: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
}

.PanelViewport {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: 100%;
  min-height: 8rem;
  border: 1px solid oklch(14.5% 0 0deg);
}

.Panel {
  box-sizing: border-box;
  grid-area: 1 / 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 1rem;
  outline: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  text-align: center;
  color: oklch(14.5% 0 0deg);
  background-color: white;
}

.Panel:focus-visible {
  outline: 2px solid oklch(14.5% 0 0deg);
  outline-offset: -1px;
  z-index: 1;
}

.Panel[hidden] {
  display: none;
}

.Paragraph {
  margin: 0;
}
```

### Animated panels

Animate panels as they activate with the `data-starting-style` and `data-ending-style` attributes. The `data-activation-direction` attribute tells which side the newly active tab is on relative to the previous one, so panels can slide in from the correct side. The markup is the same as in the hero example. Replace the `.PanelViewport` and `.Panel` rules with these.

```css
.PanelViewport {
  box-sizing: border-box;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: 100%;
  min-height: 8rem;
  overflow: hidden;
  border: 1px solid oklch(14.5% 0 0deg);
  background-color: white;
}

.Panel {
  box-sizing: border-box;
  grid-area: 1 / 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 1rem;
  outline: 0;
  font-size: 0.875rem;
  text-align: center;
  color: oklch(14.5% 0 0deg);
  transition:
    opacity 175ms ease,
    transform 350ms cubic-bezier(0.22, 1, 0.36, 1);
}

.Panel[data-starting-style],
.Panel[data-ending-style] {
  opacity: 0;
}

@media (prefers-reduced-motion: no-preference) {
  .Panel[data-starting-style][data-activation-direction="left"] {
    transform: translateX(-50%);
  }
  .Panel[data-starting-style][data-activation-direction="right"] {
    transform: translateX(50%);
  }
  .Panel[data-ending-style][data-activation-direction="left"] {
    transform: translateX(50%);
  }
  .Panel[data-ending-style][data-activation-direction="right"] {
    transform: translateX(-50%);
  }
}
```

### Links

Use the `render` prop and set `nativeButton={false}` on `<Tabs.Tab>` to render tabs as anchors.

```tsx
import { A } from "@solidjs/router";
import { Tabs } from "@werkright/solid-base-ui/tabs";

<Tabs.Root>
  <Tabs.List>
    <Tabs.Tab
      nativeButton={false}
      render={(props) => <A {...props} href="/overview" />}
      value="overview"
    >
      Overview
    </Tabs.Tab>
  </Tabs.List>
</Tabs.Root>;
```

### Controlled

```tsx
import { createSignal } from "solid-js";

const [tab, setTab] = createSignal("overview");

<Tabs.Root value={tab()} onValueChange={(value) => setTab(String(value))}>
  {/* list and panels */}
</Tabs.Root>;
```

## Keyboard

The tab list is one tab stop, the active tab. Arrow keys along the orientation move focus (mirrored in a right to left context), Home and End jump to the first and last tab. Enter or Space activates the focused tab. With `activateOnFocus` the tab activates as soon as it gets focus. Disabled tabs stay focusable.

## API reference

### Root

Groups the tabs and the corresponding panels. Renders a `<div>` element.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| defaultValue | `Tabs.Tab.Value` | `0` | The initially active value. When the value is `null`, no tab is active. |
| value | `Tabs.Tab.Value` | | The active value for a controlled component. When the value is `null`, no tab is active. |
| onValueChange | `(value: Tabs.Tab.Value, details: Tabs.Root.ChangeEventDetails) => void` | | Called when the value changes. `details.reason` is `"none"` for user changes, `"initial"`, `"disabled"` or `"missing"` for automatic fallbacks in uncontrolled roots. Only user changes can be canceled. |
| orientation | `"horizontal" \| "vertical"` | `"horizontal"` | The layout flow direction. |
| class | `string \| ((state: Tabs.Root.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Tabs.Root.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Tabs.Root.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. Prefer the function form, it works with SSR. |

In an uncontrolled root, a value that matches no tab or a disabled tab falls back to the first enabled tab. An explicit `defaultValue` that points at a disabled tab is kept.

| Attribute | Description |
| :-- | :-- |
| data-orientation | `"horizontal"` or `"vertical"`. |
| data-activation-direction | `"left"`, `"right"`, `"up"`, `"down"` or `"none"`, relative to the previously active tab. |

```ts
type TabsRootState = {
  orientation: "horizontal" | "vertical";
  tabActivationDirection: "left" | "right" | "up" | "down" | "none";
};

type TabsRootChangeEventReason = "none" | "disabled" | "missing" | "initial";

type TabsRootChangeEventDetails = {
  reason: TabsRootChangeEventReason;
  event: Event;
  trigger: Element | undefined;
  activationDirection: "left" | "right" | "up" | "down" | "none";
  cancel: () => void;
  allowPropagation: () => void;
  isCanceled: boolean;
  isPropagationAllowed: boolean;
};
```

### List

Groups the individual tab buttons. Renders a `<div>` element with `role="tablist"`.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| activateOnFocus | `boolean` | `false` | Whether arrow key focus also activates the tab. Otherwise Enter or Space activates it. |
| loopFocus | `boolean` | `true` | Whether arrow key focus wraps around at the ends. |
| class | `string \| ((state: Tabs.List.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Tabs.List.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Tabs.List.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

The List has the data attributes and state of the Root.

### Tab

An individual interactive tab button that toggles the corresponding panel. Renders a `<button>` element with `role="tab"`.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| value (required) | `Tabs.Tab.Value` | | The value of the tab. |
| nativeButton | `boolean` | `true` | Set to `false` when `render` produces an element that is not a `<button>`. |
| disabled | `boolean` | | Whether the tab is disabled. A disabled tab is skipped by the initial fallback selection but stays focusable. |
| class | `string \| ((state: Tabs.Tab.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Tabs.Tab.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Tabs.Tab.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | `"horizontal"` or `"vertical"`. |
| data-disabled | Present when the tab is disabled. |
| data-active | Present when the tab is active. |
| data-activation-direction | The direction of the last activation. |

```ts
type TabsTabState = {
  disabled: boolean;
  active: boolean;
  orientation: "horizontal" | "vertical";
  tabActivationDirection: "left" | "right" | "up" | "down" | "none";
};

type TabsTabValue = unknown;
```

### Indicator

A visual indicator that follows the position and size of the active tab. Renders a `<span>` element with `role="presentation"`. It stays `hidden` until it has measured the active tab, and it does not render when no tab is active.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| renderBeforeHydration | `boolean` | `false` | Adds an inline script after the server rendered indicator that places it before hydration, so it shows up sooner after SSR. |
| class | `string \| ((state: Tabs.Indicator.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Tabs.Indicator.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Tabs.Indicator.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | `"horizontal"` or `"vertical"`. |
| data-activation-direction | The direction of the last activation. |

| Variable | Description |
| :-- | :-- |
| `--active-tab-left` | Distance from the left edge of the list to the active tab, in px. |
| `--active-tab-right` | Distance from the right edge of the list to the active tab, in px. |
| `--active-tab-top` | Distance from the top edge of the list to the active tab, in px. |
| `--active-tab-bottom` | Distance from the bottom edge of the list to the active tab, in px. |
| `--active-tab-width` | Width of the active tab, in px. |
| `--active-tab-height` | Height of the active tab, in px. |

```ts
type TabsIndicatorState = TabsRootState & {
  activeTabPosition: { left: number; right: number; top: number; bottom: number } | null;
  activeTabSize: { width: number; height: number } | null;
};
```

### Panel

A panel displayed when the corresponding tab is active. Renders a `<div>` element with `role="tabpanel"`. A hidden panel gets the `hidden` attribute and `inert`.

| Prop | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| value (required) | `Tabs.Tab.Value` | | The panel is shown when the tab with the same value is active. |
| keepMounted | `boolean` | `false` | Whether to keep the element in the DOM while the panel is hidden. |
| class | `string \| ((state: Tabs.Panel.State) => string \| undefined)` | | CSS class, or a function that returns one from the state. |
| style | `JSX.CSSProperties \| ((state: Tabs.Panel.State) => JSX.CSSProperties \| undefined)` | | Style, or a function that returns one from the state. |
| render | `((props, state: Tabs.Panel.State) => JSX.Element) \| string \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :-- | :-- |
| data-orientation | `"horizontal"` or `"vertical"`. |
| data-activation-direction | The direction of the last activation. |
| data-hidden | Present when the panel is hidden. |
| data-index | The index of the panel among the rendered panels. |
| data-starting-style | Present when the panel begins animating in. |
| data-ending-style | Present when the panel is animating out. |

```ts
type TabsPanelState = TabsRootState & {
  hidden: boolean;
  transitionStatus: "starting" | "ending" | undefined;
};
```

## Differences from Base UI

- Automatic fallback changes (`"initial"`, `"disabled"`, `"missing"`) are reported through `onValueChange` at most once per root, and not after the user has selected a tab. Later fallbacks still happen but are not reported.
- `render` also accepts a JSX element, but that form only works in the browser. Use the function form for SSR.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
