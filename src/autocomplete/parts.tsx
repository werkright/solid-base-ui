import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, merge } from "solid-js";
import { getFilter, stringifyAsLabel } from "../internals/filter";
import { renderRoot } from "../combobox/parts";
import {
  createCombobox,
  useCombobox,
  type Actions as ComboboxActions,
  type AriaProps,
  type ChangeEventDetails as ComboboxChangeEventDetails,
  type ChangeEventReason as ComboboxChangeEventReason,
  type HighlightEventDetails as ComboboxHighlightEventDetails,
  type HighlightEventReason as ComboboxHighlightEventReason,
  type OpenChangeEventDetails as ComboboxOpenChangeEventDetails,
} from "../combobox/store";

export {
  Arrow,
  Backdrop,
  Clear,
  Collection,
  Empty,
  Group,
  GroupLabel,
  Icon,
  Input,
  InputGroup,
  Item,
  List,
  Popup,
  Portal,
  Positioner,
  Row,
  Separator,
  Status,
  Trigger,
  useFilteredItems,
} from "../combobox/parts";

export {
  useCoreFilter as useFilter,
  type Filter,
  type FilterOptions,
} from "../internals/filter";

export type AutocompleteMode = "list" | "both" | "inline" | "none";

export type RootProps<ItemValue = unknown> = Omit<
  AriaProps,
  | "selectionMode"
  | "selectedValue"
  | "defaultSelectedValue"
  | "onSelectedValueChange"
  | "fillInputOnItemPress"
  | "itemToStringValue"
  | "itemToStringLabel"
  | "isItemEqualToValue"
  | "inputValue"
  | "defaultInputValue"
  | "onInputValueChange"
  | "autoComplete"
  | "formAutoComplete"
  | "filterQuery"
  | "onItemHighlighted"
  | "filter"
> & {
  /** How the list filters and whether the input completes the highlighted item inline. */
  mode?: AutocompleteMode;
  value?: string | number;
  defaultValue?: string | number;
  onValueChange?: (value: string, details: ComboboxChangeEventDetails) => void;
  itemToStringValue?: (itemValue: ItemValue) => string;
  onItemHighlighted?: (
    value: ItemValue | undefined,
    details: ComboboxHighlightEventDetails,
  ) => void;
  filter?:
    | ((
        item: ItemValue,
        query: string,
        itemToString?: (item: ItemValue) => string,
      ) => boolean)
    | null;
};

export function Root<ItemValue>(props: RootProps<ItemValue>) {
  const mode = () => props.mode ?? "list";
  const enableInline = () =>
    (mode() === "inline" || mode() === "both") && !props.readOnly;
  const staticItems = () => mode() === "inline" || mode() === "none";
  const controlled = () => props.value !== undefined;
  const [internal, setInternal] = createSignal(() =>
    String(props.defaultValue ?? ""),
  );
  const [inlineValue, setInlineValue] = createSignal("");
  createEffect(
    () => ({ value: props.value, reset: controlled() || !enableInline() }),
    (state) => {
      if (state.reset) setInlineValue("");
    },
  );
  const typed = () => (controlled() ? String(props.value ?? "") : internal());
  const aria: AriaProps = merge(props, {
    selectionMode: "none" as const,
    fillInputOnItemPress: true,
    get openOnInputClick() {
      return props.openOnInputClick ?? false;
    },
    get itemToStringLabel() {
      return props.itemToStringValue;
    },
    get itemToStringValue() {
      return undefined;
    },
    get filter() {
      if (staticItems() || props.filter === null) return null;
      return props.filter ?? getFilter({ locale: props.locale }).contains;
    },
    get filterQuery() {
      return mode() === "both" ? typed().trim() : undefined;
    },
    get autoComplete() {
      return mode();
    },
    get inputValue() {
      return enableInline() && inlineValue() !== "" ? inlineValue() : typed();
    },
    get defaultInputValue() {
      return props.defaultValue;
    },
    onInputValueChange: (next: string, details: ComboboxChangeEventDetails) => {
      setInlineValue("");
      if (!controlled()) setInternal(next);
      props.onValueChange?.(next, details);
    },
    onItemHighlighted: (
      value: ItemValue | undefined,
      details: ComboboxHighlightEventDetails,
    ) => {
      props.onItemHighlighted?.(value, details);
      if (details.reason === "pointer") return;
      setInlineValue(
        enableInline() && value != null
          ? stringifyAsLabel(value, props.itemToStringValue)
          : "",
      );
    },
  });
  return renderRoot(createCombobox(aria));
}

export namespace Root {
  export type Props<ItemValue = unknown> = RootProps<ItemValue>;
  export type State = Record<string, never>;
  export type Actions = ComboboxActions;
  export type ChangeEventReason = ComboboxChangeEventReason;
  export type ChangeEventDetails = ComboboxChangeEventDetails;
  export type OpenChangeEventDetails = ComboboxOpenChangeEventDetails;
  export type HighlightEventReason = ComboboxHighlightEventReason;
  export type HighlightEventDetails = ComboboxHighlightEventDetails;
}

export type ValueProps = {
  children?: JSX.Element | ((value: string) => JSX.Element);
};

export function Value(props: ValueProps) {
  const combobox = useCombobox("Value");
  const content = (): JSX.Element => {
    const children = props.children;
    if (typeof children === "function") return children(combobox.inputValue());
    return children ?? combobox.inputValue();
  };
  return <>{content()}</>;
}

export namespace Value {
  export type Props = ValueProps;
  export type State = Record<string, never>;
}
