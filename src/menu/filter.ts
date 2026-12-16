import {
  createContext,
  createMemo,
  createSignal,
  type Accessor,
} from "solid-js";
import {
  createControllable,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";
import { getFilter } from "../internals/filter";

export type FilterChangeReason =
  | "input-change"
  | "input-clear"
  | "clear-press"
  | "popup-close";
export type FilterChangeDetails = BaseChangeEventDetails<FilterChangeReason>;

export type FilterOptions = {
  filter?: ((text: string, query: string) => boolean) | null;
  autoHighlight?: boolean | "always";
  locale?: Intl.LocalesArgument;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string, details: FilterChangeDetails) => void;
};

/** Options of the provider directly above, consumed and reset by the root inside it. */
export const FilterProviderContext = createContext<FilterOptions | null>(null);

/** Collects the visibility of items, so a group or the Empty part knows whether any item matches. */
type Entry = {
  visible: Accessor<boolean>;
  node?: () => HTMLElement | undefined;
};

export function createVisibility() {
  const [entries, setEntries] = createSignal<Entry[]>([], {
    ownedWrite: true,
  });
  const any = createMemo(() => entries().some((entry) => entry.visible()));
  return {
    entries,
    register(visible: Accessor<boolean>, node?: Entry["node"]) {
      const entry = { visible, node };
      setEntries((list) => [...list, entry]);
      return () => setEntries((list) => list.filter((item) => item !== entry));
    },
    any,
  };
}

export type Visibility = ReturnType<typeof createVisibility>;

export const VisibilityContext = createContext<Visibility | null>(null);

export function createFilterState(options: FilterOptions) {
  const [query, setQuery] = createControllable<string, FilterChangeReason>({
    value: () => options.value,
    defaultValue: () => options.defaultValue ?? "",
    onChange: (value, details) => options.onValueChange?.(value, details),
  });
  const [selected, setSelected] = createSignal<{
    item: HTMLElement | undefined;
    query: string;
  }>({ item: undefined, query: "" });
  const [input, setInput] = createSignal<HTMLInputElement>();
  const [keyboard, setKeyboard] = createSignal(false);
  const visibility = createVisibility();
  // Derived, so the highlight follows a new query in the same flush as the items it hides.
  const highlighted = createMemo(() => {
    const trimmed = query().trim();
    const visible = visibility
      .entries()
      .filter((entry) => entry.visible())
      .map((entry) => entry.node?.())
      .filter((node) => node !== undefined);
    const pick = selected();
    if (pick.item && pick.query === trimmed && visible.includes(pick.item))
      return pick.item;
    const auto = options.autoHighlight ?? false;
    if (auto !== "always" && !(auto && trimmed)) return undefined;
    return visible.toSorted((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    )[0];
  });
  const setHighlighted = (item: HTMLElement | undefined) =>
    setSelected({ item, query: query().trim() });
  const matches = (value: string) => {
    const trimmed = query().trim();
    const custom = options.filter;
    if (!trimmed || custom === null) return true;
    return custom
      ? custom(value, trimmed)
      : getFilter({ locale: options.locale }).contains(value, trimmed);
  };
  return {
    options,
    query,
    setQuery,
    matches,
    highlighted,
    setHighlighted,
    input,
    setInput,
    keyboard,
    setKeyboard,
    visibility,
  };
}

export type FilterState = ReturnType<typeof createFilterState>;
