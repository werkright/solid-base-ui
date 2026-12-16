import { isServer, type JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  flush,
  For,
  onSettled,
  useContext,
} from "solid-js";
import { lockScroll } from "../internals/composite";
import { useField } from "../internals/field";
import {
  getFilter,
  stringifyAsLabel,
  stringifyAsValue,
} from "../internals/filter";
import {
  applyFinalFocus,
  interactionType,
  resolveFocusTarget,
  type Closing,
  type FocusTarget,
  type InteractionType,
  VISUALLY_HIDDEN,
  VISUALLY_HIDDEN_INPUT,
} from "../internals/listbox";
import { createPopupStore, type OpenChangeReason } from "../internals/popup";
import type { TransitionStatus } from "../internals/render";
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";

export type SelectionMode = "single" | "multiple" | "none";

export type ChangeEventReason =
  | "trigger-press"
  | "input-press"
  | "outside-press"
  | "item-press"
  | "close-press"
  | "escape-key"
  | "list-navigation"
  | "focus-out"
  | "input-change"
  | "input-clear"
  | "clear-press"
  | "chip-remove-press"
  | "cancel-open"
  | "imperative-action"
  | "none";

export type ChangeEventDetails = BaseChangeEventDetails<ChangeEventReason> & {
  /** For an `input-clear` in multiple mode, whether an item press caused it. */
  isItemPress?: boolean;
};

export type OpenChangeEventDetails = ChangeEventDetails & {
  /** Keeps the popup mounted after closing until `actionsRef.current.unmount()` is called. */
  preventUnmountOnClose: () => void;
};

export type HighlightEventReason = "keyboard" | "pointer" | "none";

export type HighlightEventDetails = {
  reason: HighlightEventReason;
  event: Event;
  index: number;
};

export type Group<Item = unknown> = {
  [key: string]: unknown;
  items: readonly Item[];
};

export type Actions = { unmount: () => void; close: () => void };

/** What `createItems()` returns: source items with their selection value and label. */
export type ItemCollection<Item = unknown, Value = unknown> = {
  readonly data: readonly Item[] | readonly Group<Item>[] | undefined;
  value(item: Item): Value;
  itemLabel(item: Item): string;
  label(
    value: Value,
    equal: (a: unknown, b: unknown) => boolean,
    fallback?: (value: Value) => string,
  ): string;
};

export type Items = readonly unknown[] | ItemCollection<unknown, unknown>;

/** Any item filter, called with the item, the query and `itemToStringLabel`. */
export type ItemFilter = (
  item: never,
  query: string,
  itemToString?: never,
) => boolean;

/** Base UI's AriaCombobox props, shared by Combobox.Root and Autocomplete.Root. */
export type AriaProps = {
  children?: JSX.Element;
  id?: string;
  name?: string;
  form?: string;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean, details: OpenChangeEventDetails): void;
  onOpenChangeComplete?(open: boolean): void;
  openOnInputClick?: boolean;
  autoHighlight?: boolean | "always";
  keepHighlight?: boolean;
  highlightItemOnHover?: boolean;
  loopFocus?: boolean;
  inputValue?: string | number;
  defaultInputValue?: string | number;
  onInputValueChange?(value: string, details: ChangeEventDetails): void;
  actionsRef?: { current: Actions | null };
  onItemHighlighted?(value: never, details: HighlightEventDetails): void;
  inputRef?: (element: HTMLInputElement) => void;
  grid?: boolean;
  items?: Items;
  filteredItems?: readonly unknown[];
  filter?: ItemFilter | null;
  filterQuery?: string;
  itemToStringLabel?(item: never): string;
  itemToStringValue?(item: never): string;
  isItemEqualToValue?(itemValue: never, value: never): boolean;
  virtualized?: boolean;
  inline?: boolean;
  modal?: boolean;
  limit?: number;
  autoComplete?: "list" | "both" | "inline" | "none";
  formAutoComplete?: string;
  locale?: Intl.LocalesArgument;
  submitOnItemClick?: boolean;
  selectionMode: SelectionMode;
  selectedValue?: unknown;
  defaultSelectedValue?: unknown;
  onSelectedValueChange?(value: never, details: ChangeEventDetails): void;
  fillInputOnItemPress?: boolean;
};

const POPUP_REASONS = new Set<string>([
  "trigger-press",
  "outside-press",
  "item-press",
  "close-press",
  "focus-out",
  "escape-key",
  "list-navigation",
  "imperative-action",
]);

const isPopupReason = (reason: string): reason is OpenChangeReason =>
  POPUP_REASONS.has(reason);

export const changeDetails = (
  reason: ChangeEventReason,
  event?: Event,
  trigger?: Element,
  extra: { isItemPress?: boolean } = {},
): ChangeEventDetails =>
  Object.assign(eventDetails(reason, event, trigger), extra);

const isGroup = (item: unknown): item is Group =>
  typeof item === "object" &&
  item !== null &&
  Array.isArray(Reflect.get(item, "items"));

export const isGrouped = (items: readonly unknown[] | undefined) =>
  isGroup(items?.[0]);

const isCollection = (
  items: Items | undefined,
): items is ItemCollection<unknown, unknown> =>
  items !== undefined && !Array.isArray(items);

export const flatten = (items: readonly unknown[]): readonly unknown[] =>
  isGrouped(items)
    ? items.flatMap((group) => (isGroup(group) ? group.items : []))
    : items;

/** Reads a function prop with Base UI's bivariant parameter types. */
const call = <R,>(fn: (...args: never[]) => R, ...args: unknown[]): R =>
  Reflect.apply(fn, undefined, args);

const isFilled = (value: unknown) =>
  Array.isArray(value) ? value.length > 0 : value != null && value !== "";

export function createCombobox(props: AriaProps) {
  const field = useField();
  const generatedId = useId("base-ui-combobox");
  const id = () => props.id ?? field?.controlId() ?? generatedId;
  const mode = () => props.selectionMode;
  const multiple = () => mode() === "multiple";
  const single = () => mode() === "single";
  const inline = () => props.inline ?? false;
  const disabled = () =>
    (field?.disabled() ?? false) || (props.disabled ?? false);
  const readOnly = () => props.readOnly ?? false;
  const name = () => field?.name() ?? props.name;
  const autoHighlight = (): false | "always" | "input-change" =>
    props.autoHighlight === "always"
      ? "always"
      : props.autoHighlight
        ? "input-change"
        : false;
  const equal = (itemValue: unknown, value: unknown) => {
    if (itemValue == null || value == null) return Object.is(itemValue, value);
    const compare = props.isItemEqualToValue;
    return compare
      ? call(compare, itemValue, value)
      : Object.is(itemValue, value);
  };
  const collection = () => {
    const items = props.items;
    return isCollection(items) ? items : null;
  };
  const sourceItems = (): readonly unknown[] | undefined => {
    const items = props.items;
    return isCollection(items) ? items.data : items;
  };
  /** The selection value of a source item, projected by a `createItems()` collection. */
  const toItemValue = (item: unknown) => {
    const source = collection();
    return source ? call(source.value, item) : item;
  };
  const label = (value: unknown): string => {
    const source = collection();
    const format = props.itemToStringLabel;
    if (!source) return stringifyAsLabel(value, format);
    return call(source.label, value, equal, (unresolved: unknown) =>
      stringifyAsLabel(unresolved, format),
    );
  };

  // Plain element mirrors for imperative code, signals where rendering depends on them.
  const els: {
    input?: HTMLInputElement;
    trigger?: HTMLElement;
    list?: HTMLElement;
    inputGroup?: HTMLElement;
    chips?: HTMLElement;
    clear?: HTMLElement;
    empty?: HTMLElement;
    dismiss: Set<HTMLElement>;
  } = { dismiss: new Set() };
  const [inputElement, setInputElement] = createSignal<HTMLInputElement>();
  const [triggerElement, setTriggerElement] = createSignal<HTMLElement>();
  const [inputGroupElement, setInputGroupElement] = createSignal<HTMLElement>();
  // Like Base UI, an input counts as inside the popup until one renders outside of it.
  const [inputInPositioner, setInputInPositioner] = createSignal(true, {
    ownedWrite: true,
  });
  let inputInPositionerNow = true;
  const insidePopup = () => inputInPositioner() || inline();
  const [forceMounted, setForceMounted] = createSignal(false);
  const [labelId, setLabelId] = createSignal<string>();
  const [listElement, setListElement] = createSignal<HTMLElement>();
  const [composing, setComposing] = createSignal<string | null>(null);

  const [selected, setSelectedRaw] = createControllable<unknown>({
    value: () => props.selectedValue,
    defaultValue: () => props.defaultSelectedValue ?? (multiple() ? [] : null),
  });
  const selectedArray = (): readonly unknown[] => {
    const value = selected();
    return Array.isArray(value) ? value : [];
  };
  const selectedLabel = createMemo(() => (single() ? label(selected()) : ""));
  const hasSelectedValue = () => {
    const value = selected();
    if (value == null) return false;
    return multiple() && Array.isArray(value) ? value.length > 0 : true;
  };
  const isSelected = (itemValue: unknown) =>
    isSelectedIn(selected(), itemValue);
  const isSelectedIn = (value: unknown, itemValue: unknown) => {
    return Array.isArray(value) && multiple()
      ? value.some((entry) => equal(itemValue, entry))
      : equal(itemValue, value);
  };

  const hasInputValue = () =>
    props.inputValue !== undefined || props.defaultInputValue !== undefined;
  const [inputValue, setInputRaw] = createControllable<string>({
    value: () =>
      props.inputValue === undefined ? undefined : String(props.inputValue),
    defaultValue: () => {
      if (hasInputValue()) return String(props.defaultInputValue ?? "");
      // The server renders no popup input, so an input there is the outside one.
      return single() && (isServer || !insidePopup()) ? selectedLabel() : "";
    },
  });

  const [open, setOpenRaw] = createControllable<boolean>({
    value: () => props.open,
    defaultValue: () => props.defaultOpen ?? false,
  });
  const expanded = () => open() || inline();
  const transitionStatus = (): TransitionStatus => popup.transitionStatus();

  const [queryChanged, setQueryChanged] = createSignal(false);
  const [closeQuery, setCloseQuery] = createSignal<string | null>(null);
  const query = () => {
    const frozen = closeQuery();
    return !open() && frozen !== null ? frozen : inputValue().trim();
  };
  const collator = () => getFilter({ locale: props.locale });
  const bypassFiltering = () => {
    const text = selectedLabel();
    const current = query();
    return (
      single() &&
      !queryChanged() &&
      current !== "" &&
      text.length === current.length &&
      collator().contains(text, current)
    );
  };
  const filterQuery = () =>
    bypassFiltering() ? "" : (props.filterQuery ?? query());
  const matches = createMemo(() => {
    const filter = props.filter;
    if (filter === null) return () => true;
    const source = collection();
    const toString = source ? source.itemLabel : props.itemToStringLabel;
    if (filter)
      return (item: unknown, q: string) => call(filter, item, q, toString);
    const text = (item: unknown) => stringifyAsLabel(item, toString);
    return (item: unknown, q: string) =>
      item != null && collator().contains(item, q, text);
  });

  const filteredItems = createMemo((): readonly unknown[] => {
    const items = sourceItems();
    const external = props.filteredItems;
    if (external !== undefined && !(items !== undefined && bypassFiltering()))
      return external;
    if (!items) return [];
    const q = filterQuery();
    const limit = props.limit ?? -1;
    const test = matches();
    if (isGrouped(items)) {
      const groups: Group[] = [];
      let count = 0;
      for (const group of items) {
        if (!isGroup(group)) continue;
        if (limit > -1 && count >= limit) break;
        const remaining = limit > -1 ? limit - count : Infinity;
        const taken =
          q === ""
            ? group.items.slice(0, remaining)
            : group.items.filter((item) => test(item, q)).slice(0, remaining);
        if (taken.length) {
          groups.push({ ...group, items: taken });
          count += taken.length;
        }
      }
      return groups;
    }
    if (q === "") return limit > -1 ? items.slice(0, limit) : items;
    const result: unknown[] = [];
    for (const item of items) {
      if (limit > -1 && result.length >= limit) break;
      if (test(item, q)) result.push(item);
    }
    return result;
  });
  const flatFiltered = createMemo(() => flatten(filteredItems()));
  const flatFilteredValues = createMemo(() => {
    const source = collection();
    const flat = flatFiltered();
    return source ? flat.map((item) => call(source.value, item)) : flat;
  });
  const hasItems = () => sourceItems() !== undefined;
  const virtualized = () => props.virtualized ?? false;
  const listEmpty = () => filteredItems().length === 0;

  // Highlight (virtual focus): the item element, so `aria-activedescendant` is its id. A
  // virtualized list highlights by index into the filtered items, rendered or not.
  const values = new WeakMap<Element, () => unknown>();
  const [highlighted, setHighlightedRaw] = createSignal<HTMLElement>();
  const [activeIndex, setActiveIndex] = createSignal<number | null>(null);
  const indexed = new Map<number, HTMLElement>();
  const elementIndex = new Map<Element, number>();
  let current: HTMLElement | undefined;
  let currentIndex: number | null = null;
  let openKey: "first" | "last" | null = null;
  let pending: {
    hasQuery: boolean;
    selection?: boolean;
    toggled?: unknown;
  } | null = null;
  let hadInputClear = false;
  let selectionEvent: Event | null = null;
  let pointerDownItem: Element | null = null;
  let anchorResolver: { resolve(): HTMLElement | undefined } | undefined;
  let openType: InteractionType = "mouse";
  const focusTargets: { initial: FocusTarget; final: FocusTarget } = {
    initial: undefined,
    final: undefined,
  };
  const closing: Closing = {
    hold: undefined,
    type: "mouse",
    hadFocus: false,
  };

  const popup = createPopupStore(
    {
      get open() {
        return open();
      },
      onOpenChangeComplete: (next) => {
        if (!next) {
          closing.hold = undefined;
          unmountCleanup();
          applyFinalFocus(
            focusTargets.final ?? (insidePopup() ? undefined : false),
            closing,
            popup.trigger(),
          );
        }
        props.onOpenChangeComplete?.(next);
      },
    },
    { dismissible: () => false },
  );

  const options = (): HTMLElement[] => {
    const root = els.list;
    if (!root) return [];
    return [
      ...root.querySelectorAll<HTMLElement>("[role=option],[role=gridcell]"),
    ].filter((element) => values.has(element));
  };
  const valueOf = (element: Element | undefined) =>
    element ? values.get(element)?.() : undefined;

  const emitHighlight = (
    value: unknown,
    index: number | null,
    reason: HighlightEventReason,
    event?: Event,
  ) => {
    const handler = props.onItemHighlighted;
    if (handler)
      call(handler, value, {
        reason,
        event: event ?? new Event("base-ui"),
        index: index ?? -1,
      });
  };
  const itemCount = () =>
    virtualized() ? flatFilteredValues().length : options().length;
  /** Highlights the item at `index` of the navigable items, `null` clears the highlight. */
  const highlightAt = (
    index: number | null,
    reason: HighlightEventReason,
    event?: Event,
    scroll = false,
  ) => {
    const next =
      index !== null && index >= 0 && index < itemCount() ? index : null;
    if (!virtualized()) {
      highlight(
        next === null ? undefined : options()[next],
        reason,
        event,
        scroll,
      );
      return;
    }
    if (next === currentIndex) return;
    currentIndex = next;
    setActiveIndex(next);
    current = next === null ? undefined : indexed.get(next);
    setHighlightedRaw(current);
    if (scroll) current?.scrollIntoView({ block: "nearest" });
    emitHighlight(
      next === null ? undefined : flatFilteredValues()[next],
      next,
      reason,
      event,
    );
  };
  function highlight(
    element: HTMLElement | undefined,
    reason: HighlightEventReason,
    event?: Event,
    scroll = false,
  ) {
    if (virtualized()) {
      highlightAt(
        element ? (elementIndex.get(element) ?? null) : null,
        reason,
        event,
        scroll,
      );
      return;
    }
    if (element === current) return;
    current = element;
    currentIndex = element ? options().indexOf(element) : null;
    setHighlightedRaw(element);
    if (scroll) element?.scrollIntoView({ block: "nearest" });
    emitHighlight(valueOf(element), currentIndex, reason, event);
  }
  /** Index of the first item whose value is selected in `value`, or -1. */
  const selectedIndexIn = (value: unknown) =>
    virtualized()
      ? flatFilteredValues().findIndex((entry) => isSelectedIn(value, entry))
      : options().findIndex((element) => isSelectedIn(value, valueOf(element)));
  const indexOfValue = (value: unknown) =>
    virtualized()
      ? flatFilteredValues().findIndex((entry) => equal(entry, value))
      : options().findIndex((element) => equal(valueOf(element), value));

  const setInputValue = (next: string, details: ChangeEventDetails) => {
    props.onInputValueChange?.(next, details);
    if (details.isCanceled) return false;
    hadInputClear = details.reason === "input-clear";
    if (details.reason === "input-change") {
      if (open() && closeQuery() !== null) setCloseQuery(null);
      const event = details.event;
      const inputType = event instanceof InputEvent ? event.inputType : "";
      const typed =
        event.type === "compositionend" ||
        (inputType !== "" && inputType !== "insertReplacementText");
      if (typed) {
        const hasQuery = next.trim() !== "";
        if (hasQuery) setQueryChanged(true);
        pending = { hasQuery };
        if (!props.virtualized && els.list) els.list.scrollTop = 0;
      }
    } else if (details.reason === "input-clear" && next === "" && insidePopup())
      pending = { hasQuery: false, selection: true };
    setInputRaw(next, details);
    if (mode() === "none") syncField(next);
    return true;
  };

  const handleInterruptedReopen = (isInputChange: boolean) => {
    const text = inputValue();
    const clears =
      !isInputChange &&
      insidePopup() &&
      !inline() &&
      text !== "" &&
      (text.trim() === closeQuery() || text === selectedLabel());
    if (
      !isInputChange &&
      (clears ||
        text === "" ||
        (single() && !insidePopup() && text === selectedLabel()))
    )
      setQueryChanged(false);
    setCloseQuery(null);
    if (clears) setInputValue("", changeDetails("input-clear"));
  };

  const setOpen = (next: boolean, details: ChangeEventDetails) => {
    if (next === open()) return;
    if (
      details.reason === "escape-key" &&
      hasItems() &&
      flatFiltered().length === 0 &&
      !els.empty
    )
      details.allowPropagation();
    let prevented = false;
    const openDetails: OpenChangeEventDetails = Object.assign(details, {
      preventUnmountOnClose: () => (prevented = true),
    });
    props.onOpenChange?.(next, openDetails);
    if (details.isCanceled) return;
    const type = interactionType(details.event);
    if (next) openType = type;
    else {
      const element = popup.popup();
      closing.type = type;
      closing.hadFocus = Boolean(
        popup.positioner()?.contains(document.activeElement),
      );
      if (prevented && element?.isConnected)
        closing.hold = element.animate([], {
          duration: Number.POSITIVE_INFINITY,
        });
    }
    if (next && closeQuery() !== null)
      handleInterruptedReopen(details.reason === "input-change");
    if (!next && queryChanged()) {
      if (!inline()) setCloseQuery(query());
      if (single() && query() === "") setQueryChanged(false);
      if (multiple()) {
        if (insidePopup()) highlight(undefined, "none");
        if (!insidePopup() || inline())
          setInputValue(
            "",
            changeDetails("input-clear", details.event, undefined, {
              isItemPress: details.reason === "item-press",
            }),
          );
      }
    }
    if (next) {
      const anchor = anchorResolver?.resolve();
      if (anchor) popup.setTrigger(anchor);
      // The portal unmounted the last popup, the store must wait for the new one.
      if (popup.positioner()?.isConnected === false) {
        popup.setPositioner(undefined);
        popup.setPopup(undefined);
      }
    }
    // The popup store only tracks the reason, for focus return after closing.
    popup.setOpen(
      next,
      eventDetails(
        isPopupReason(details.reason) ? details.reason : "none",
        details.event,
        details.trigger,
      ),
    );
    setOpenRaw(next, details);
    if (next) onOpened();
    if (
      !next &&
      insidePopup() &&
      (details.reason === "focus-out" || details.reason === "outside-press")
    ) {
      field?.setTouched(true);
      field?.setFocused(false);
      if (field?.validationMode() === "onBlur") field.validate();
    }
    if (!next && !popup.positioner()) queueMicrotask(unmountCleanup);
  };

  const setSelectedValue = (next: unknown, details: ChangeEventDetails) => {
    const handler = props.onSelectedValueChange;
    if (handler) call(handler, next, details);
    if (details.isCanceled) return false;
    setSelectedRaw(next, details);
    if (mode() !== "none") syncField(next);
    const fill =
      (mode() === "none" &&
        popup.popup() !== undefined &&
        (props.fillInputOnItemPress ?? true)) ||
      (single() && !insidePopup());
    if (fill)
      setInputValue(label(next), changeDetails(details.reason, details.event));
    return true;
  };

  const handleSelection = (event: Event, itemValue: unknown) => {
    const target = event.target;
    const details = changeDetails("item-press", selectionEvent ?? event);
    selectionEvent = null;
    const link =
      target instanceof Element
        ? target.closest("a")?.getAttribute("href")
        : null;
    if (link) {
      if (link.startsWith("#")) setOpen(false, details);
      return;
    }
    if (multiple()) {
      const value = selectedArray();
      const wasSelected = value.some((entry) => equal(itemValue, entry));
      const next = wasSelected
        ? value.filter((entry) => !equal(itemValue, entry))
        : [...value, itemValue];
      if (!setSelectedValue(next, details)) return;
      const filtering = els.input ? els.input.value.trim() !== "" : false;
      if (!filtering) return;
      if (insidePopup()) {
        setInputValue(
          "",
          changeDetails("input-clear", details.event, undefined, {
            isItemPress: true,
          }),
        );
        if (pending && !wasSelected) pending.toggled = itemValue;
        syncHighlight();
      } else setOpen(false, details);
      return;
    }
    if (!setSelectedValue(itemValue, details)) return;
    setOpen(false, details);
  };

  const commitItem = (event: Event, itemValue: unknown) => {
    handleSelection(event, itemValue);
    if (!props.submitOnItemClick) return;
    flush();
    const form = els.input?.form ?? hiddenInput?.form;
    form?.requestSubmit();
  };

  function unmountCleanup() {
    setQueryChanged(false);
    setCloseQuery(null);
    highlight(undefined, "none");
    const input = els.input;
    if (multiple() && input && input.value !== "" && !hadInputClear)
      setInputValue("", changeDetails("input-clear"));
    if (!single()) return;
    if (insidePopup()) {
      if (input && input.value !== "")
        setInputValue("", changeDetails("input-clear"));
      return;
    }
    const text = label(selected());
    if (input && input.value !== text)
      setInputValue(text, changeDetails(text === "" ? "input-clear" : "none"));
  }

  // Highlights are written from the handlers that cause them, after `flush()` renders the list.
  const onOpened = () => {
    flush();
    const key = openKey;
    openKey = null;
    const initial = focusTargets.initial;
    const target =
      initial === undefined ? true : resolveFocusTarget(initial, openType);
    const focusable =
      target === true
        ? insidePopup()
          ? openType === "touch"
            ? popup.popup()
            : els.input
          : undefined
        : target || undefined;
    if (focusable)
      requestAnimationFrame(() => focusable.focus({ preventScroll: true }));
    const auto = autoHighlight();
    const last = itemCount() - 1;
    if (mode() !== "none" && !queryChanged()) {
      const selectedAt = selectedIndexIn(selected());
      highlightAt(
        selectedAt !== -1
          ? selectedAt
          : key === "first"
            ? 0
            : key === "last"
              ? last
              : null,
        key ? "keyboard" : "none",
      );
      requestAnimationFrame(() =>
        current?.scrollIntoView({ block: "nearest" }),
      );
    } else if (key && auto !== false)
      highlightAt(key === "first" ? 0 : last, "keyboard");
  };

  const syncHighlight = () => {
    flush();
    if (!expanded()) {
      pending = null;
      return;
    }
    const auto = autoHighlight();
    const text = inputValue().trim();
    const request = pending;
    if (request?.hasQuery) {
      pending = null;
      if (auto && text !== "") highlightAt(0, "none");
    } else if (request && text === "") {
      pending = null;
      const toggled =
        request.toggled === undefined ? -1 : indexOfValue(request.toggled);
      if (hasSelectedValue())
        highlightAt(
          toggled === -1 ? selectedIndexIn(selected()) : toggled,
          "none",
        );
      else if (request.selection) highlightAt(null, "none");
      else if (auto === "always") highlightAt(0, "none");
    }
    if (virtualized()) {
      if (currentIndex !== null && currentIndex >= itemCount())
        highlightAt(null, "none");
    } else if (
      current &&
      (!current.isConnected || !options().includes(current))
    )
      highlight(undefined, "none");
    if (currentIndex === null && auto === "always") highlightAt(0, "none");
  };

  // Light dismiss: presses outside every combobox part close the popup.
  const isInside = (target: Node) =>
    [
      popup.positioner(),
      els.input,
      els.trigger,
      els.clear,
      els.chips,
      els.inputGroup,
      ...els.dismiss,
    ].some((element) => element?.contains(target));
  const onOutsidePointerDown = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Node) || isInside(target)) return;
    if (event.pointerType === "touch") {
      // Touch dismisses on the click, so scrolling the page keeps the popup open.
      document.addEventListener(
        "click",
        (click) => setOpen(false, changeDetails("outside-press", click)),
        { once: true, capture: true },
      );
      return;
    }
    setOpen(false, changeDetails("outside-press", event));
  };
  createEffect(
    () => open() && !inline() && !disabled(),
    (active) => {
      if (!active) return;
      document.addEventListener("pointerdown", onOutsidePointerDown, true);
      return () =>
        document.removeEventListener("pointerdown", onOutsidePointerDown, true);
    },
  );

  createEffect(
    () => open() && (props.modal ?? false),
    (locked) => (locked ? lockScroll() : undefined),
  );

  // Field integration, written by the handlers that change the value so readers never tear.
  const fieldValue = () => (mode() === "none" ? inputValue() : selected());
  let initialValue: unknown;
  const syncField = (value: unknown) => {
    if (!field) return;
    const initial = initialValue;
    field.setFilled(isFilled(value));
    field.setDirty(
      Array.isArray(value) && Array.isArray(initial)
        ? value.length !== initial.length ||
            value.some((entry, index) => !equal(entry, initial[index]))
        : value !== initial,
    );
    if (field.validationMode() === "onChange") {
      flush();
      field.validate();
    }
  };
  onSettled(() => {
    initialValue = fieldValue();
    field?.setFilled(isFilled(initialValue));
  });
  let hiddenInput: HTMLInputElement | undefined;
  onSettled(() =>
    field?.registerControl({
      element: () => (insidePopup() ? els.trigger : els.input),
      value: fieldValue,
    }),
  );

  onSettled(() => {
    if (props.actionsRef)
      props.actionsRef.current = {
        unmount: () => {
          const hold = closing.hold;
          closing.hold = undefined;
          hold?.cancel();
          if (transitionStatus() !== "ending") return;
          for (const animation of popup
            .popup()
            ?.getAnimations({ subtree: true }) ?? [])
            animation.finish();
        },
        close: () => setOpen(false, changeDetails("imperative-action")),
      };
  });

  const combobox = {
    id,
    field,
    els,
    popup,
    props,
    mode,
    multiple,
    single,
    inline,
    disabled,
    readOnly,
    name,
    autoHighlight,
    equal,
    label,
    open,
    expanded,
    setOpen,
    inputValue,
    setInputValue,
    composing,
    setComposing,
    selected,
    selectedArray,
    selectedLabel,
    hasSelectedValue,
    isSelected,
    setSelectedValue,
    filteredItems,
    flatFiltered,
    hasItems,
    listEmpty,
    query,
    values,
    options,
    valueOf,
    highlighted,
    highlight,
    highlightAt,
    activeIndex,
    itemCount,
    virtualized,
    flatFilteredValues,
    toItemValue,
    sourceItems,
    collection,
    current: () => current,
    currentIndex: () => currentIndex,
    indexOfElement: (element: Element) =>
      virtualized()
        ? elementIndex.get(element)
        : options().findIndex((option) => option === element),
    highlightedValue: () =>
      virtualized()
        ? currentIndex === null
          ? undefined
          : flatFilteredValues()[currentIndex]
        : valueOf(current),
    /** Keeps the element of a rendered item at its index, for virtualized lists. */
    registerIndex: (element: HTMLElement, index: number) => {
      indexed.set(index, element);
      elementIndex.set(element, index);
      if (index === currentIndex && current !== element) {
        current = element;
        setHighlightedRaw(element);
      }
      return () => {
        if (indexed.get(index) === element) indexed.delete(index);
        if (elementIndex.get(element) === index) elementIndex.delete(element);
      };
    },
    focusTargets,
    forceMounted,
    forceMount: () => {
      if (!hasItems()) setForceMounted(true);
    },
    setAnchorResolver: (resolver: { resolve(): HTMLElement | undefined }) =>
      (anchorResolver = resolver),
    insidePopupNow: () => inputInPositionerNow,
    /** Called from the Input body, so the first client render knows where the input lives. */
    registerInput: (inPositioner: boolean) => {
      inputInPositionerNow = inPositioner;
      setInputInPositioner(inPositioner);
    },
    transitionStatus,
    syncHighlight,
    isInside,
    commitItem,
    handleSelection,
    setOpenKey: (key: "first" | "last" | null) => (openKey = key),
    setSelectionEvent: (event: Event | null) => (selectionEvent = event),
    pointerDownItem: {
      get: () => pointerDownItem,
      set: (element: Element | null) => (pointerDownItem = element),
    },
    inputElement,
    setInputElement: (element: HTMLInputElement, inPopup: boolean) => {
      els.input = element;
      if (inPopup && !hasInputValue()) setInputValue("", changeDetails("none"));
      setInputElement(element);
    },
    insidePopup,
    triggerElement,
    setTriggerElement: (element: HTMLElement) => {
      els.trigger = element;
      setTriggerElement(element);
    },
    inputGroupElement,
    setInputGroupElement: (element: HTMLElement) => {
      els.inputGroup = element;
      setInputGroupElement(element);
    },
    labelId,
    setLabelId,
    listId: () => listElement()?.id || `${id()}-list`,
    setListElement: (element: HTMLElement) => {
      els.list = element;
      setListElement(element);
    },
    setHiddenInput: (element: HTMLInputElement) => {
      hiddenInput = element;
      props.inputRef?.(element);
    },
    popupSide: () => (open() && popup.positioner() ? popup.side() : null),
    fieldValue,
    stringifyValue: (value: unknown) =>
      stringifyAsValue(value, props.itemToStringValue),
  };
  return combobox;
}

export type Combobox = ReturnType<typeof createCombobox>;

export const ComboboxContext = createContext<Combobox | null>(null);

export function useCombobox(part: string): Combobox {
  const combobox = useContext(ComboboxContext);
  if (!combobox)
    throw new Error(
      `Base UI: <Combobox.${part}> must be placed within <Combobox.Root>.`,
    );
  return combobox;
}

/** Provides the context and renders the form inputs. Shared with Autocomplete.Root. */
export function renderRoot(combobox: Combobox) {
  const ownsFormValue = () =>
    combobox.mode() === "none" &&
    (combobox.inline() || !combobox.insidePopup());
  const hiddenName = () =>
    combobox.multiple() || ownsFormValue() ? undefined : combobox.name();
  const serialized = () => {
    const value = combobox.fieldValue();
    return Array.isArray(value) ? "" : combobox.stringifyValue(value);
  };
  const onAutofill = (event: Event) => {
    const target = event.currentTarget;
    if (
      !(target instanceof HTMLInputElement) ||
      combobox.disabled() ||
      combobox.readOnly() ||
      combobox.multiple()
    )
      return;
    const next = target.value;
    const details = changeDetails("none", event);
    if (combobox.mode() === "none") {
      combobox.setInputValue(next, details);
      return;
    }
    const lower = next.toLowerCase();
    const match = combobox
      .options()
      .find(
        (element) =>
          combobox.stringifyValue(combobox.valueOf(element)).toLowerCase() ===
            lower ||
          combobox.label(combobox.valueOf(element)).toLowerCase() === lower ||
          element.textContent?.trim().toLowerCase() === lower,
      );
    if (match) combobox.setSelectedValue(combobox.valueOf(match), details);
  };
  return (
    <ComboboxContext value={combobox}>
      {combobox.props.children}
      <input
        ref={combobox.setHiddenInput}
        id={hiddenName() == null ? `${combobox.id()}-hidden-input` : undefined}
        form={combobox.props.form}
        name={hiddenName()}
        autocomplete={combobox.props.formAutoComplete}
        disabled={combobox.disabled()}
        required={
          (combobox.props.required ?? false) &&
          !(combobox.multiple() && combobox.selectedArray().length > 0)
        }
        readonly={combobox.readOnly()}
        value={serialized()}
        style={hiddenName() ? VISUALLY_HIDDEN_INPUT : VISUALLY_HIDDEN}
        tabindex={-1}
        aria-hidden="true"
        onFocus={() =>
          (combobox.insidePopup()
            ? combobox.els.trigger
            : (combobox.els.input ?? combobox.els.trigger)
          )?.focus()
        }
        onInput={onAutofill}
      />
      <For
        each={
          combobox.multiple() && combobox.name() ? combobox.selectedArray() : []
        }
      >
        {(value) => (
          <input
            type="hidden"
            form={combobox.props.form}
            name={combobox.name()}
            value={combobox.stringifyValue(value)}
            disabled={combobox.disabled()}
          />
        )}
      </For>
    </ComboboxContext>
  );
}
