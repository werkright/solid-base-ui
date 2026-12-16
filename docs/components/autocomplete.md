# Autocomplete

An input that suggests options as you type.

## Example

```tsx
import { Autocomplete } from "@werkright/solid-base-ui/autocomplete";

type Tag = { id: string; value: string };

const tags: Tag[] = [
  { id: "t1", value: "feature" },
  { id: "t2", value: "fix" },
  { id: "t3", value: "bug" },
  { id: "t4", value: "docs" },
  { id: "t5", value: "internal" },
  { id: "t6", value: "mobile" },
  { id: "c-accordion", value: "component: accordion" },
  { id: "c-autocomplete", value: "component: autocomplete" },
  { id: "c-combobox", value: "component: combobox" },
  { id: "c-dialog", value: "component: dialog" },
  { id: "c-menu", value: "component: menu" },
];

export default function ExampleAutocomplete() {
  return (
    <Autocomplete.Root items={tags}>
      <label class="label">
        Search tags
        <Autocomplete.Input placeholder="e.g. feature" class="input" />
      </label>

      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4}>
          <Autocomplete.Popup class="popup">
            <Autocomplete.Empty>
              <div class="empty">No tags found.</div>
            </Autocomplete.Empty>
            <Autocomplete.List class="list">
              {(tag: Tag) => (
                <Autocomplete.Item value={tag} class="item">
                  {tag.value}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
```

```css
.label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
  color: light-dark(oklch(14.5% 0 0deg), white);
}

.input {
  box-sizing: border-box;
  width: 16rem;
  height: 2rem;
  margin: 0;
  padding: 0 0.5rem;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  border-radius: 0;
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  font: inherit;
  font-weight: 400;
  outline: none;
}

.input::placeholder {
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.input:focus {
  outline: 2px solid light-dark(oklch(14.5% 0 0deg), white);
  outline-offset: -1px;
}

.popup {
  box-sizing: border-box;
  width: var(--anchor-width);
  max-width: var(--available-width);
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
  background-color: light-dark(white, oklch(14.5% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  box-shadow: 0.25rem 0.25rem 0 rgb(0 0 0 / 12%);
}

.list {
  box-sizing: border-box;
  max-height: min(22.5rem, var(--available-height));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-block: 0.25rem;
  scroll-padding-block: 0.25rem;
  outline: 0;
}

.list[data-empty] {
  padding: 0;
}

.item {
  display: flex;
  padding: 0.5rem;
  font-size: 0.875rem;
  line-height: 1rem;
  cursor: default;
  user-select: none;
  outline: 0;
}

.item[data-highlighted] {
  background-color: light-dark(oklch(14.5% 0 0deg), white);
  color: light-dark(white, oklch(14.5% 0 0deg));
}

.empty {
  padding: 1rem 1rem 1rem 0.5rem;
  font-size: 0.875rem;
  line-height: 1rem;
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}
```

## Usage guidelines

- Use [Combobox](./combobox.md) instead when the selection should be remembered and the input cannot hold custom text. The input of an Autocomplete takes free form text, and its suggestions only optionally complete it.
- The input can filter a list of command items that run an action when clicked.
- Form controls need an accessible name. Use a `<label>` element or `Field`.
- The popup stays rendered until its closing animation finishes.

## Anatomy

Import the component and assemble its parts.

```tsx
import { Autocomplete } from "@werkright/solid-base-ui/autocomplete";

<Autocomplete.Root>
  <Autocomplete.InputGroup>
    <Autocomplete.Input />
    <Autocomplete.Trigger />
    <Autocomplete.Icon />
    <Autocomplete.Clear />
    <Autocomplete.Value />
  </Autocomplete.InputGroup>

  <Autocomplete.Portal>
    <Autocomplete.Backdrop />
    <Autocomplete.Positioner>
      <Autocomplete.Popup>
        <Autocomplete.Arrow />

        <Autocomplete.Status />
        <Autocomplete.Empty />

        <Autocomplete.List>
          <Autocomplete.Row>
            <Autocomplete.Item />
          </Autocomplete.Row>

          <Autocomplete.Separator />

          <Autocomplete.Group>
            <Autocomplete.GroupLabel />
          </Autocomplete.Group>

          <Autocomplete.Collection />
        </Autocomplete.List>
      </Autocomplete.Popup>
    </Autocomplete.Positioner>
  </Autocomplete.Portal>
</Autocomplete.Root>;
```

## Item values

Each `Autocomplete.Item` takes a `value` prop that identifies it. Pass the item being rendered, so that props like `itemToStringValue` receive it. Choosing an item writes its text into the input. Objects with a `label` or a `value` property use it as their text, other shapes need `itemToStringValue`.

The function child of `Autocomplete.List` must declare at least one parameter. A function without parameters is treated as plain JSX content.

## Examples

### Async search

Load items while the user types and show the progress in `Autocomplete.Status`. Set `filter={null}` because the server already filtered the results.

```tsx
import { Show, createSignal } from "solid-js";
import { Autocomplete } from "@werkright/solid-base-ui/autocomplete";

type Movie = { id: number; title: string; year: number };

export default function ExampleAsyncAutocomplete() {
  const [query, setQuery] = createSignal("");
  const [results, setResults] = createSignal<Movie[]>([]);
  const [pending, setPending] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const filter = Autocomplete.useFilter();
  let controller: AbortController | undefined;

  const search = async (next: string) => {
    setQuery(next);
    controller?.abort();
    const own = new AbortController();
    controller = own;
    if (next === "") {
      setResults([]);
      setError(null);
      return;
    }
    setPending(true);
    const result = await searchMovies(next, filter.contains);
    if (own.signal.aborted) return;
    setPending(false);
    setResults(result.movies);
    setError(result.error);
  };

  const status = () => {
    if (pending()) return "Searching";
    if (error()) return error();
    if (query() === "") return null;
    if (results().length === 0) return `No movie matches "${query()}"`;
    return `${results().length} result${results().length === 1 ? "" : "s"} found`;
  };

  return (
    <Autocomplete.Root
      items={results()}
      value={query()}
      onValueChange={(next) => void search(next)}
      itemToStringValue={(movie) => movie.title}
      filter={null}
    >
      <label class="label">
        Search movies by name or year
        <Autocomplete.Input
          placeholder="e.g. Pulp Fiction or 1994"
          class="input"
        />
      </label>

      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4} align="start">
          <Autocomplete.Popup class="popup" aria-busy={pending() || undefined}>
            <Autocomplete.Status>
              <Show when={status()}>
                {(text) => (
                  <div class="status">
                    <Show when={pending()}>
                      <span class="spinner" aria-hidden="true" />
                    </Show>
                    {text()}
                  </div>
                )}
              </Show>
            </Autocomplete.Status>
            <Autocomplete.List class="list">
              {(movie: Movie) => (
                <Autocomplete.Item value={movie} class="item">
                  <span class="movie">
                    <span>{movie.title}</span>
                    <span class="movie-year">{movie.year}</span>
                  </span>
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}

const movies: Movie[] = [
  { id: 1, title: "The Shawshank Redemption", year: 1994 },
  { id: 2, title: "The Godfather", year: 1972 },
  { id: 3, title: "The Dark Knight", year: 2008 },
  { id: 4, title: "Pulp Fiction", year: 1994 },
  { id: 5, title: "Forrest Gump", year: 1994 },
];

async function searchMovies(
  query: string,
  contains: (item: string, query: string) => boolean,
): Promise<{ movies: Movie[]; error: string | null }> {
  await new Promise((resolve) =>
    setTimeout(resolve, Math.random() * 500 + 100),
  );
  return {
    movies: movies.filter(
      (movie) =>
        contains(movie.title, query) || contains(String(movie.year), query),
    ),
    error: null,
  };
}
```

```css
.status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 2rem 0.25rem 0.5rem;
  font-size: 0.875rem;
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}

.spinner {
  box-sizing: border-box;
  width: 0.75rem;
  height: 0.75rem;
  border: 1px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  100% {
    transform: rotate(360deg);
  }
}

.movie {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  width: 100%;
}

.movie-year {
  opacity: 0.7;
}
```

### Inline autocomplete

The `mode` prop decides how the list filters and whether the input completes the highlighted item inline. With `mode="both"` the list filters as you type and the input temporarily shows the item highlighted with the arrow keys. The values follow `aria-autocomplete`.

| Mode     | List                   | Input                                        |
| :------- | :--------------------- | :------------------------------------------- |
| `list`   | Filtered by the input. | Unchanged while navigating.                  |
| `both`   | Filtered by the input. | Shows the highlighted item while navigating. |
| `inline` | Static, not filtered.  | Shows the highlighted item while navigating. |
| `none`   | Static, not filtered.  | Unchanged while navigating.                  |

```tsx
<Autocomplete.Root items={tags} mode="both">
  <label class="label">
    Search tags
    <Autocomplete.Input placeholder="e.g. feature" class="input" />
  </label>

  <Autocomplete.Portal>
    <Autocomplete.Positioner sideOffset={4}>
      <Autocomplete.Popup class="popup">
        <Autocomplete.List class="list">
          {(tag: Tag) => (
            <Autocomplete.Item value={tag} class="item">
              {tag.value}
            </Autocomplete.Item>
          )}
        </Autocomplete.List>
      </Autocomplete.Popup>
    </Autocomplete.Positioner>
  </Autocomplete.Portal>
</Autocomplete.Root>
```

### Grouped

Group related items with `Autocomplete.Group` and `Autocomplete.GroupLabel`. Grouped items are an array of objects with an `items` array. Any extra property, such as `value`, can hold the heading. The [grouped Combobox example](./combobox.md#grouped) works the same way with Autocomplete parts.

### Limit results

Cap the visible items with `limit` and tell users to refine their query through `Autocomplete.Status`.

```tsx
import { createSignal } from "solid-js";
import { Autocomplete } from "@werkright/solid-base-ui/autocomplete";

const LIMIT = 8;

export default function ExampleAutocompleteLimit() {
  const [value, setValue] = createSignal("");
  const filter = Autocomplete.useFilter({ sensitivity: "base" });
  const total = () => {
    const query = value().trim();
    return query
      ? tags.filter((tag) => filter.contains(tag.value, query)).length
      : tags.length;
  };
  const hidden = () => Math.max(0, total() - LIMIT);

  return (
    <Autocomplete.Root
      items={tags}
      value={value()}
      onValueChange={setValue}
      limit={LIMIT}
    >
      <label class="label">
        Limit results to 8
        <Autocomplete.Input placeholder="e.g. component" class="input" />
      </label>

      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4}>
          <Autocomplete.Popup class="popup">
            <Autocomplete.Empty>
              <div class="empty">No results found for "{value()}"</div>
            </Autocomplete.Empty>
            <Autocomplete.List class="list">
              {(tag: Tag) => (
                <Autocomplete.Item value={tag} class="item">
                  {tag.value}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
            <Autocomplete.Status>
              {hidden() > 0 ? (
                <div class="status">
                  {`Hiding ${hidden()} results, type a more specific query to narrow them`}
                </div>
              ) : null}
            </Autocomplete.Status>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
```

### Auto highlight

`autoHighlight` highlights the first matching item as the user types. Set it to `"always"` to keep a highlight at all times, for example when the list is rendered inline. Combine it with `keepHighlight` and `highlightItemOnHover` to tune pointer behavior.

### Command palette

Render the list inline with `inline` and `open`, keep the first item highlighted, and run an action when an item is chosen. Here the palette sits in a plain container. Inside a [Dialog](./dialog.md), bind the dialog's `open` state as well.

```tsx
type Command = { id: string; label: string; run: () => void };
type CommandGroup = { value: string; items: Command[] };

const commands: CommandGroup[] = [
  {
    value: "Suggestions",
    items: [
      { id: "new-file", label: "New file", run: () => console.log("new file") },
      { id: "open", label: "Open recent", run: () => console.log("open") },
    ],
  },
  {
    value: "Settings",
    items: [
      { id: "theme", label: "Toggle theme", run: () => console.log("theme") },
      {
        id: "language",
        label: "Change language",
        run: () => console.log("language"),
      },
    ],
  },
];

export default function ExampleCommandPalette() {
  return (
    <div class="palette">
      <Autocomplete.Root
        open
        inline
        items={commands}
        autoHighlight="always"
        keepHighlight
      >
        <Autocomplete.Input
          class="input"
          aria-label="Search commands"
          placeholder="Search for commands"
        />
        <Autocomplete.Empty>
          <div class="empty">No results found.</div>
        </Autocomplete.Empty>
        <Autocomplete.List class="list">
          {(group: CommandGroup) => (
            <Autocomplete.Group items={group.items}>
              <Autocomplete.GroupLabel class="group-label">
                {group.value}
              </Autocomplete.GroupLabel>
              <Autocomplete.Collection>
                {(command: Command) => (
                  <Autocomplete.Item
                    value={command}
                    class="item"
                    onClick={() => command.run()}
                  >
                    {command.label}
                  </Autocomplete.Item>
                )}
              </Autocomplete.Collection>
            </Autocomplete.Group>
          )}
        </Autocomplete.List>
      </Autocomplete.Root>
    </div>
  );
}
```

```css
.palette {
  width: 24rem;
  max-width: 100%;
  border: 1px solid light-dark(oklch(14.5% 0 0deg), white);
}

.palette .input {
  width: 100%;
  border: none;
  border-bottom: 1px solid light-dark(oklch(14.5% 0 0deg), white);
}

.group-label {
  padding: 0.5rem 0.5rem 0.25rem;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  color: light-dark(oklch(55.6% 0 0deg), oklch(70.8% 0 0deg));
}
```

### Grid and virtualized lists

Wrap each row of items in `Autocomplete.Row` and set `grid` on the root to lay items out in a grid. For large lists set `virtualized`, render a window of `Autocomplete.useFilteredItems()` and pass each item's `index`. Both work as in the [virtualized Combobox example](./combobox.md#virtualized).

## API reference

Every part that renders an element also accepts the attributes of that element. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element. The tables below list only props beyond these.

### Root

Groups all parts of the autocomplete. Renders no element of its own. With `name` the input itself is submitted with the form.

| Prop                 | Type                                                                                      | Default                   | Description                                                                                                                                                       |
| :------------------- | :---------------------------------------------------------------------------------------- | :------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| name                 | `string`                                                                                  |                           | Identifies the field when a form is submitted.                                                                                                                    |
| defaultValue         | `string \| number`                                                                        |                           | The uncontrolled input value on first render.                                                                                                                     |
| value                | `string \| number`                                                                        |                           | The input value. Use when controlled.                                                                                                                             |
| onValueChange        | `(value: string, details: Autocomplete.Root.ChangeEventDetails) => void`                  |                           | Called when the input value changes.                                                                                                                              |
| mode                 | `"list" \| "both" \| "inline" \| "none"`                                                  | `"list"`                  | How the list filters and whether the input completes the highlighted item inline.                                                                                 |
| defaultOpen          | `boolean`                                                                                 | `false`                   | Whether the popup is initially open.                                                                                                                              |
| open                 | `boolean`                                                                                 |                           | Whether the popup is open. Use when controlled.                                                                                                                   |
| onOpenChange         | `(open: boolean, details: Autocomplete.Root.OpenChangeEventDetails) => void`              |                           | Called when the popup opens or closes.                                                                                                                            |
| onOpenChangeComplete | `(open: boolean) => void`                                                                 |                           | Called after the open or close animation finished.                                                                                                                |
| actionsRef           | `{ current: Autocomplete.Root.Actions \| null }`                                          |                           | Receives imperative actions. `unmount()` ends the closing phase after `details.preventUnmountOnClose()` was called in `onOpenChange`. `close()` closes the popup. |
| items                | `Item[] \| Group[]`                                                                       |                           | The items of the list, flat or as groups with `items`. Nullish entries are not supported.                                                                         |
| filteredItems        | `Item[] \| Group[]`                                                                       |                           | Items to show instead of filtering `items` internally. Must keep the structure of `items`.                                                                        |
| filter               | `((item: Item, query: string, itemToString?: (item: Item) => string) => boolean) \| null` | `contains` of `useFilter` | Matches an item against the query. `null` disables filtering.                                                                                                     |
| itemToStringValue    | `(itemValue: Item) => string`                                                             |                           | Converts an object item to the text written into the input and submitted with the form.                                                                           |
| autoHighlight        | `boolean \| "always"`                                                                     | `false`                   | `true` highlights the first match after the user types. `"always"` keeps the first item highlighted.                                                              |
| keepHighlight        | `boolean`                                                                                 | `false`                   | Whether the highlight stays when the pointer leaves the list.                                                                                                     |
| highlightItemOnHover | `boolean`                                                                                 | `true`                    | Whether moving the pointer over items highlights them.                                                                                                            |
| onItemHighlighted    | `(value: Item \| undefined, details: Autocomplete.Root.HighlightEventDetails) => void`    |                           | Called when an item is highlighted or unhighlighted. `details.reason` is `"keyboard"`, `"pointer"` or `"none"`.                                                   |
| openOnInputClick     | `boolean`                                                                                 | `false`                   | Whether clicking the input opens the popup.                                                                                                                       |
| submitOnItemClick    | `boolean`                                                                                 | `false`                   | Whether choosing an item submits the owning form. Useful for a single field search form.                                                                          |
| loopFocus            | `boolean`                                                                                 | `true`                    | Whether arrow keys wrap from the last item back to the input and on to the first item.                                                                            |
| grid                 | `boolean`                                                                                 | `false`                   | Whether items are laid out in rows of a grid.                                                                                                                     |
| inline               | `boolean`                                                                                 | `false`                   | Whether the list is rendered inline without a popup. Combine with `open`.                                                                                         |
| modal                | `boolean`                                                                                 | `false`                   | Whether page scroll is locked while the popup is open.                                                                                                            |
| virtualized          | `boolean`                                                                                 | `false`                   | Whether the items are virtualized externally.                                                                                                                     |
| limit                | `number`                                                                                  | `-1`                      | The maximum number of items shown. `-1` shows all.                                                                                                                |
| locale               | `Intl.LocalesArgument`                                                                    | runtime locale            | The locale for string comparison.                                                                                                                                 |
| form                 | `string`                                                                                  |                           | The id of the owning form.                                                                                                                                        |
| disabled             | `boolean`                                                                                 | `false`                   | Whether the component ignores user interaction.                                                                                                                   |
| readOnly             | `boolean`                                                                                 | `false`                   | Whether the input is read only.                                                                                                                                   |
| required             | `boolean`                                                                                 | `false`                   | Whether a value is required before submitting a form.                                                                                                             |
| inputRef             | `(element: HTMLInputElement) => void`                                                     |                           | Receives the hidden input element.                                                                                                                                |
| id                   | `string`                                                                                  |                           | The id of the component.                                                                                                                                          |
| children             | `JSX.Element`                                                                             |                           |                                                                                                                                                                   |

The event details and reasons are the same as for [Combobox](./combobox.md#root).

### Value

Renders the current input value. Renders no element.

| Prop     | Type                                              | Default | Description                                                                      |
| :------- | :------------------------------------------------ | :------ | :------------------------------------------------------------------------------- |
| children | `JSX.Element \| ((value: string) => JSX.Element)` |         | Custom content, or a function of the input value. Without it the value is shown. |

### Shared parts

The other parts are the Combobox parts and take the same props, data attributes and CSS variables. See the [Combobox API reference](./combobox.md#api-reference).

| Part       | Renders                     | Notes                                                                                                                                            |
| :--------- | :-------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| Input      | `<input role="combobox">`   | Carries `name` and `required`, sets `data-required`. Prop `disabled`.                                                                            |
| InputGroup | `<div role="group">`        | Anchors the popup when present.                                                                                                                  |
| Trigger    | `<button>`                  | Props `disabled`, `nativeButton`. Sets `data-required`.                                                                                          |
| Icon       | `<span>`                    | Shows `▼` without children.                                                                                                                      |
| Clear      | `<button>`                  | Clears the input. Props `disabled`, `nativeButton`, `keepMounted`.                                                                               |
| Portal     | `<div data-base-ui-portal>` | Props `container`, `keepMounted`, `class`, `style`, `render`.                                                                                    |
| Backdrop   | `<div>`                     |                                                                                                                                                  |
| Positioner | `<div popover="manual">`    | Props `side`, `sideOffset`, `align`, `alignOffset`, `collisionAvoidance`, `positionMethod`, `anchor`, `arrowPadding`. Sets `data-anchor-hidden`. |
| Popup      | `<div>`                     | Props `initialFocus`, `finalFocus`. Sets `data-anchor-hidden`.                                                                                   |
| Arrow      | `<div>`                     | Sets `data-uncentered`.                                                                                                                          |
| Status     | `<div role="status">`       |                                                                                                                                                  |
| Empty      | `<div role="status">`       | Children shown only while the list is empty.                                                                                                     |
| List       | `<div role="listbox">`      | Function child rendered per filtered item.                                                                                                       |
| Collection | nothing                     | Function child rendered per item.                                                                                                                |
| Row        | `<div role="row">`          |                                                                                                                                                  |
| Item       | `<div role="option">`       | Props `value`, `index`, `disabled`, `onClick`. Sets `data-highlighted` and `data-disabled`, never `data-selected`.                               |
| Group      | `<div role="group">`        | Prop `items`.                                                                                                                                    |
| GroupLabel | `<div>`                     |                                                                                                                                                  |
| Separator  | `<div role="presentation">` | Prop `orientation`.                                                                                                                              |

## Utilities

### useFilter

Returns `{ contains, startsWith, endsWith }`, filters based on `Intl.Collator`. Pass one to the root's `filter` prop or use it to filter outside the component. Options are `locale` and any `Intl.CollatorOptions`. The defaults are `sensitivity: "base"` and `ignorePunctuation: true`.

```tsx
const filter = Autocomplete.useFilter();

<Autocomplete.Root items={tags} filter={filter.startsWith}>
  {/* parts */}
</Autocomplete.Root>;
```

### useFilteredItems

Returns an accessor of the internally filtered items. Call it inside `Autocomplete.Root`. Treat the result as read only.

## Differences from Base UI

- `class` replaces `className`. `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- `value` and `defaultValue` accept `string` or `number`, not `string[]`.
- `Autocomplete.useFilteredItems()` returns an accessor instead of an array.
- `actionsRef` is a plain `{ current }` object and `inputRef` is a ref callback. `Portal` takes an element, a shadow root or a function returning one as `container`, not a ref object.
- Positioning uses CSS anchor positioning in the top layer instead of Floating UI. `sideOffset` and `alignOffset` take numbers only. The browser flips sides through `position-try-fallbacks`, then a measure pass shifts the popup into `collisionBoundary` less `collisionPadding` like Floating UI's `shift` and `limitShift`, and moves the arrow and `--transform-origin` with it. `collisionAvoidance.align` set to `"flip"` shifts like `"shift"` and only swaps start and end when the browser's inline flip fits, `fallbackAxisSide` is not supported, and `disableAnchorTracking` only pauses the measure pass because the browser always tracks the anchor.
- The state of `InputGroup` and `Trigger` also carries `placeholder`, and the `Item` state carries `selected` (always `false`). Both come from the shared Combobox parts, Base UI does not expose them on Autocomplete.
- `modal` locks page scroll. Blocking pointer interaction outside the popup is not documented for this package.
- Solid has no `React.memo`. Item renderers are already created once per item, so the memoizing advice from Base UI does not apply. The async example uses signals instead of React transitions.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
