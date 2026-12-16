/** Matches items against a query, like Base UI's `useFilter`. */
export type Filter = {
  /** Whether the item matches the query anywhere. */
  contains: <Item>(
    item: Item,
    query: string,
    itemToString?: (item: Item) => string,
  ) => boolean;
  /** Whether the item starts with the query. */
  startsWith: <Item>(
    item: Item,
    query: string,
    itemToString?: (item: Item) => string,
  ) => boolean;
  /** Whether the item ends with the query. */
  endsWith: <Item>(
    item: Item,
    query: string,
    itemToString?: (item: Item) => string,
  ) => boolean;
};

export type FilterOptions = Intl.CollatorOptions & {
  /** The locale used for string comparison, the runtime locale by default. */
  locale?: Intl.LocalesArgument;
};

export type ComboboxFilterOptions = FilterOptions & {
  /** Whether the combobox selects multiple items. */
  multiple?: boolean;
  /**
   * The current value, so every item stays visible while the query equals its label.
   * Pass a getter (`get value() { return value(); }`) to keep it current.
   */
  value?: unknown;
};

export function serializeValue(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function stringifyAsLabel(
  item: unknown,
  itemToString?: (item: never) => string,
): string {
  if (itemToString && item != null)
    return Reflect.apply(itemToString, undefined, [item]) ?? "";
  if (item && typeof item === "object") {
    const label: unknown = Reflect.get(item, "label");
    if (label != null) return String(label);
    if ("value" in item) return String(Reflect.get(item, "value"));
  }
  return serializeValue(item);
}

export function stringifyAsValue(
  item: unknown,
  itemToString?: (item: never) => string,
): string {
  if (itemToString && item != null)
    return Reflect.apply(itemToString, undefined, [item]) ?? "";
  if (item && typeof item === "object" && "value" in item && "label" in item)
    return serializeValue(Reflect.get(item, "value"));
  return serializeValue(item);
}

const cache = new Map<string, Filter>();

const localeKey = (locale: Intl.LocalesArgument) =>
  Array.isArray(locale) ? locale.map(String).join(",") : String(locale ?? "");

/** An `Intl.Collator` based filter, cached per locale and options. */
export function getFilter(options: FilterOptions = {}): Filter {
  const collatorOptions: Intl.CollatorOptions = {
    usage: "search",
    sensitivity: "base",
    ignorePunctuation: true,
  };
  for (const [key, value] of Object.entries(options))
    if (key !== "locale") Reflect.set(collatorOptions, key, value);
  const key = `${localeKey(options.locale)}|${JSON.stringify(collatorOptions)}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const collator = new Intl.Collator(options.locale, collatorOptions);
  const filter: Filter = {
    contains(item, query, itemToString) {
      if (!query) return true;
      const text = stringifyAsLabel(item, itemToString);
      for (let i = 0; i <= text.length - query.length; i += 1)
        if (collator.compare(text.slice(i, i + query.length), query) === 0)
          return true;
      return false;
    },
    startsWith(item, query, itemToString) {
      if (!query) return true;
      const text = stringifyAsLabel(item, itemToString);
      return collator.compare(text.slice(0, query.length), query) === 0;
    },
    endsWith(item, query, itemToString) {
      if (!query) return true;
      const text = stringifyAsLabel(item, itemToString);
      return (
        text.length >= query.length &&
        collator.compare(text.slice(text.length - query.length), query) === 0
      );
    },
  };
  cache.set(key, filter);
  return filter;
}

/** Autocomplete's `useFilter`: the plain collator filter. */
export const useCoreFilter = (options: FilterOptions = {}): Filter =>
  getFilter(options);

/**
 * Combobox's `useFilter`: in single mode every item stays visible while the query still equals
 * the selected label, so reopening a filled combobox shows the whole list.
 */
export function useComboboxFilter(options: ComboboxFilterOptions = {}): Filter {
  const core = () =>
    getFilter(
      Object.fromEntries(
        Object.entries(options).filter(
          ([key]) => key !== "multiple" && key !== "value",
        ),
      ),
    );
  return {
    startsWith: (item, query, itemToString) =>
      core().startsWith(item, query, itemToString),
    endsWith: (item, query, itemToString) =>
      core().endsWith(item, query, itemToString),
    contains(item, query, itemToString) {
      const filter = core();
      if (item == null) return false;
      if (options.multiple) return filter.contains(item, query, itemToString);
      if (!query) return true;
      const value = options.value;
      const selected =
        value != null ? stringifyAsLabel(value, itemToString) : "";
      if (
        selected &&
        selected.length === query.length &&
        filter.contains(selected, query)
      )
        return true;
      return filter.contains(item, query, itemToString);
    },
  };
}
