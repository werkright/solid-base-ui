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

export type Filter = {
  contains: <Item>(
    item: Item,
    query: string,
    itemToString?: (item: Item) => string,
  ) => boolean;
  startsWith: <Item>(
    item: Item,
    query: string,
    itemToString?: (item: Item) => string,
  ) => boolean;
  endsWith: <Item>(
    item: Item,
    query: string,
    itemToString?: (item: Item) => string,
  ) => boolean;
};

export type GetFilterParameters = Intl.CollatorOptions & {
  locale?: Intl.LocalesArgument;
};

const cache = new Map<string, Filter>();

const text = <Item>(item: Item, toString?: (item: Item) => string) =>
  toString ? toString(item) : String(item ?? "");

/** Base UI's `useFilter`: collator based matching that ignores case, accents and punctuation. */
export function getFilter(options: GetFilterParameters = {}): Filter {
  const { locale, ...rest } = options;
  const collatorOptions: Intl.CollatorOptions = {
    usage: "search",
    sensitivity: "base",
    ignorePunctuation: true,
    ...rest,
  };
  const key = `${JSON.stringify(locale ?? null)}|${JSON.stringify(collatorOptions)}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const collator = new Intl.Collator(locale, collatorOptions);
  const same = (a: string, b: string) => collator.compare(a, b) === 0;
  const filter: Filter = {
    contains(item, query, toString) {
      if (!query) return true;
      const value = text(item, toString);
      for (let i = 0; i <= value.length - query.length; i++)
        if (same(value.slice(i, i + query.length), query)) return true;
      return false;
    },
    startsWith(item, query, toString) {
      return !query || same(text(item, toString).slice(0, query.length), query);
    },
    endsWith(item, query, toString) {
      if (!query) return true;
      const value = text(item, toString);
      return (
        value.length >= query.length &&
        same(value.slice(value.length - query.length), query)
      );
    },
  };
  cache.set(key, filter);
  return filter;
}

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
export function createVisibility() {
  const [entries, setEntries] = createSignal<Accessor<boolean>[]>([], {
    ownedWrite: true,
  });
  return {
    register(visible: Accessor<boolean>) {
      setEntries((list) => [...list, visible]);
      return () =>
        setEntries((list) => list.filter((entry) => entry !== visible));
    },
    any: createMemo(() => entries().some((visible) => visible())),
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
  const [highlighted, setHighlighted] = createSignal<HTMLElement>();
  const [input, setInput] = createSignal<HTMLInputElement>();
  const [keyboard, setKeyboard] = createSignal(false);
  const visibility = createVisibility();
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
