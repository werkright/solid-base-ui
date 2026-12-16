import { isServer, type JSX } from "@solidjs/web";
import {
  For,
  Show,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  merge,
  omit,
  onCleanup,
  onSettled,
  useContext,
} from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import type { FieldState } from "../internals/field";
import { stringifyAsLabel } from "../internals/filter";
import {
  VISUALLY_HIDDEN,
  VISUALLY_HIDDEN_INPUT,
  type FocusTarget,
} from "../internals/listbox";
import {
  Portal as PopupPortal,
  popupAttributes,
  popupState,
  positionerAttributes,
  positionerState,
  positionerStyle,
  type Align,
  type PopupState,
  type PositionerOptions,
  type PositionerState,
  type Side,
} from "../internals/popup";
import {
  mergeProps,
  openAttributes,
  renderElement,
  transitionAttributes,
  type BaseProps,
  type TransitionStatus,
} from "../internals/render";
import { useDirection } from "../direction-provider/parts";
import { useId } from "../internals/state";
import { createTransitionStatus } from "../internals/transition";
import {
  ComboboxContext,
  changeDetails,
  createCombobox,
  flatten,
  useCombobox,
  type Actions as ComboboxActions,
  type AriaProps,
  type ChangeEventDetails as ComboboxChangeEventDetails,
  type ChangeEventReason as ComboboxChangeEventReason,
  type Combobox,
  type Group as ItemGroup,
  type HighlightEventDetails as ComboboxHighlightEventDetails,
  type HighlightEventReason as ComboboxHighlightEventReason,
  type ItemCollection,
  type OpenChangeEventDetails as ComboboxOpenChangeEventDetails,
} from "./store";

export {
  useComboboxFilter as useFilter,
  type ComboboxFilterOptions,
  type Filter,
} from "../internals/filter";

type Html<E extends HTMLElement = HTMLDivElement> = Omit<
  JSX.HTMLAttributes<E>,
  "class" | "style"
>;

/** A render function for list items, with Base UI's loose parameter typing. */
export type ItemRenderer = {
  bivarianceHack(item: unknown, index: number): JSX.Element;
}["bivarianceHack"];

const isRenderer = (children: unknown): children is ItemRenderer =>
  typeof children === "function" && children.length > 0;

const NO_FIELD: FieldState = {
  disabled: false,
  touched: false,
  dirty: false,
  valid: null,
  filled: false,
  focused: false,
};

const fieldStateAttributes = (state: FieldState) => ({
  "data-touched": state.touched,
  "data-dirty": state.dirty,
  "data-valid": state.valid === true,
  "data-invalid": state.valid === false,
  "data-filled": state.filled,
  "data-focused": state.focused,
});

const PositionerContext = createContext(false);
const RowContext = createContext(false);

// Root

type MultipleValue<Value, Multiple> = Multiple extends true
  ? readonly Value[]
  : Value;

export type RootProps<
  Value = unknown,
  Multiple extends boolean | undefined = false,
> = Omit<
  AriaProps,
  | "selectionMode"
  | "selectedValue"
  | "defaultSelectedValue"
  | "onSelectedValueChange"
  | "fillInputOnItemPress"
  | "formAutoComplete"
  | "filterQuery"
  | "autoComplete"
  | "itemToStringLabel"
  | "itemToStringValue"
  | "isItemEqualToValue"
  | "onItemHighlighted"
  | "filter"
> & {
  /** Whether multiple items can be selected. */
  multiple?: Multiple;
  /** Provides a hint to the browser for autofill. */
  autoComplete?: string;
  value?: MultipleValue<Value, Multiple> | null;
  defaultValue?: MultipleValue<Value, Multiple> | null;
  onValueChange?: (
    value: Multiple extends true ? Value[] : Value | null,
    details: ComboboxChangeEventDetails,
  ) => void;
  itemToStringLabel?: (itemValue: Value) => string;
  itemToStringValue?: (itemValue: Value) => string;
  isItemEqualToValue?: (itemValue: Value, value: Value) => boolean;
  onItemHighlighted?: (
    value: Value | undefined,
    details: ComboboxHighlightEventDetails,
  ) => void;
  filter?:
    | ((
        item: Value,
        query: string,
        itemToString?: (item: Value) => string,
      ) => boolean)
    | null;
};

export function Root<Value, Multiple extends boolean | undefined = false>(
  props: RootProps<Value, Multiple>,
) {
  const aria: AriaProps = merge(props, {
    get selectionMode() {
      return props.multiple ? ("multiple" as const) : ("single" as const);
    },
    get selectedValue() {
      return props.value;
    },
    get defaultSelectedValue() {
      return props.defaultValue;
    },
    get onSelectedValueChange() {
      return props.onValueChange;
    },
    get formAutoComplete() {
      return props.autoComplete;
    },
    autoComplete: "list" as const,
  });
  return renderRoot(createCombobox(aria));
}

export namespace Root {
  export type Props<
    Value = unknown,
    Multiple extends boolean | undefined = false,
  > = RootProps<Value, Multiple>;
  export type State = Record<string, never>;
  export type Actions = ComboboxActions;
  export type ChangeEventReason = ComboboxChangeEventReason;
  export type ChangeEventDetails = ComboboxChangeEventDetails;
  export type OpenChangeEventDetails = ComboboxOpenChangeEventDetails;
  export type HighlightEventReason = ComboboxHighlightEventReason;
  export type HighlightEventDetails = ComboboxHighlightEventDetails;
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

// Shared trigger like state of Input, Trigger and InputGroup

export type ControlState = FieldState & {
  open: boolean;
  disabled: boolean;
  readOnly: boolean;
  popupSide: Side | null;
  listEmpty: boolean;
};

function createControlState<P extends boolean | undefined>(
  combobox: Combobox,
  disabled: () => boolean,
  field: () => FieldState,
  placeholder: () => P,
): ControlState & { placeholder: P } {
  return {
    get placeholder() {
      return placeholder();
    },
    get touched() {
      return field().touched;
    },
    get dirty() {
      return field().dirty;
    },
    get valid() {
      return field().valid;
    },
    get filled() {
      return field().filled;
    },
    get focused() {
      return field().focused;
    },
    get open() {
      return combobox.open();
    },
    get disabled() {
      return disabled();
    },
    get readOnly() {
      return combobox.readOnly();
    },
    get popupSide() {
      return combobox.popupSide();
    },
    get listEmpty() {
      return combobox.listEmpty();
    },
  };
}

const controlAttributes = (
  state: ControlState & { placeholder?: boolean },
) => ({
  "data-popup-open": state.open,
  "data-pressed": state.open,
  "data-disabled": state.disabled,
  "data-readonly": state.readOnly,
  "data-popup-side": state.popupSide ?? undefined,
  "data-list-empty": state.listEmpty,
  "data-placeholder": state.placeholder,
  ...fieldStateAttributes(state),
});

const INTERACTIVE =
  "button,a[href],input,select,textarea,[tabindex],[contenteditable]";

/** Mouse down on a group or chips container focuses the input and opens the list. */
function pressInput(
  combobox: Combobox,
  event: MouseEvent,
  disabled: boolean,
  ignore?: (target: Element) => boolean,
) {
  const target = event.target;
  const element = target instanceof Element ? target : null;
  if (
    element &&
    element !== event.currentTarget &&
    (ignore?.(element) || element.closest(INTERACTIVE))
  )
    return;
  event.preventDefault();
  if (disabled) return;
  combobox.els.input?.focus();
  if (combobox.props.openOnInputClick ?? true)
    combobox.setOpen(true, changeDetails("input-press", event));
}

// Input

export type InputState = ControlState;
export type InputProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<InputState> & { disabled?: boolean };

/** Next index in a flat list, `null` when the highlight escapes back to the input. */
function step(
  index: number,
  forward: boolean,
  count: number,
  loop: boolean,
  escape: boolean,
): number | null {
  const last = count - 1;
  if (index === -1) return forward ? 0 : last;
  const edge = forward ? last : 0;
  if (index !== edge) return index + (forward ? 1 : -1);
  if (!loop) return edge;
  return escape ? null : forward ? 0 : last;
}

/**
 * ArrowUp and ArrowDown in a grid: the same column of the next `role="row"`, or the last cell of
 * a shorter row. Rows wrap when the list loops, otherwise the highlight stays.
 */
function gridStep(
  combobox: Combobox,
  index: number,
  down: boolean,
  loop: boolean,
) {
  const cells = combobox.options();
  const count = combobox.itemCount();
  if (index === -1) return down ? 0 : count - 1;
  const rows: HTMLElement[][] = [];
  let row: Element | null | undefined;
  for (const cell of cells) {
    const own = cell.closest("[role=row]");
    if (own !== row || !rows.length) rows.push([]);
    row = own;
    rows.at(-1)?.push(cell);
  }
  const at = rows.findIndex((cellsOfRow) =>
    cellsOfRow.some((cell) => combobox.indexOfElement(cell) === index),
  );
  if (at === -1) return index;
  const column = rows[at]?.findIndex(
    (cell) => combobox.indexOfElement(cell) === index,
  );
  let target = at + (down ? 1 : -1);
  if (target < 0 || target >= rows.length) {
    if (!loop) return index;
    target = target < 0 ? rows.length - 1 : 0;
  }
  const targetRow = rows[target] ?? [];
  const cell = targetRow[Math.min(column ?? 0, targetRow.length - 1)];
  return cell ? (combobox.indexOfElement(cell) ?? index) : index;
}

function navigate(combobox: Combobox, event: KeyboardEvent, rtl: boolean) {
  const index = combobox.currentIndex() ?? -1;
  const loop = combobox.props.loopFocus ?? true;
  const vertical = event.key === "ArrowDown" || event.key === "ArrowUp";
  const next =
    combobox.props.grid && vertical
      ? gridStep(combobox, index, event.key === "ArrowDown", loop)
      : step(
          index,
          event.key === "ArrowDown" ||
            event.key === (rtl ? "ArrowLeft" : "ArrowRight"),
          combobox.itemCount(),
          loop,
          loop && !combobox.autoHighlight(),
        );
  combobox.highlightAt(next, "keyboard", event, true);
}

/** Base UI's focus manager is modal unless the input sits inside a non modal popup. */
const focusTrapped = (combobox: Combobox) =>
  !combobox.insidePopup() || (combobox.props.modal ?? false);

/** A visually hidden close control at each end of the popup, for screen reader users. */
function DismissButton() {
  const combobox = useCombobox("Popup");
  let own: HTMLElement | undefined;
  onCleanup(() => {
    if (own) combobox.els.dismiss.delete(own);
  });
  return (
    <span
      ref={(element) => {
        own = element;
        combobox.els.dismiss.add(element);
      }}
      role="button"
      aria-label="Dismiss"
      style={VISUALLY_HIDDEN_INPUT}
      onClick={(event) =>
        combobox.setOpen(
          false,
          changeDetails("close-press", event, event.currentTarget),
        )
      }
    />
  );
}

function clickHighlighted(combobox: Combobox, event: KeyboardEvent) {
  const item = combobox.current();
  if (!item) return false;
  event.preventDefault();
  event.stopPropagation();
  combobox.setSelectionEvent(event);
  item.click();
  combobox.setSelectionEvent(null);
  return true;
}

export function Input(props: InputProps) {
  const combobox = useCombobox("Input");
  const inPositioner = useContext(PositionerContext);
  const chips = useContext(ChipsContext);
  const rest = omit(props, "disabled", "id");
  const generatedId = useId("base-ui-combobox-input");
  const field = combobox.field;
  const inPopup = () => inPositioner || combobox.inline();
  const direction = useDirection();
  if (!isServer) combobox.registerInput(inPositioner);
  const disabled = () => combobox.disabled() || (props.disabled ?? false);
  const state = createControlState(
    combobox,
    () => disabled(),
    () => (inPositioner ? NO_FIELD : (field?.state ?? NO_FIELD)),
    () => undefined,
  );
  const ownsFormValue = () => combobox.mode() === "none" && !inPositioner;
  const openOnInput = (event: Event, trimmed: string, typed: boolean) => {
    if (combobox.readOnly() || disabled() || !trimmed || !typed) return;
    combobox.setOpen(true, changeDetails("input-change", event));
    if (!combobox.autoHighlight()) combobox.highlight(undefined, "none", event);
  };
  const onInput = (event: InputEvent) => {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const typed =
      event.isComposing ||
      (event.inputType !== "" && event.inputType !== "insertReplacementText");
    if (event.isComposing) {
      combobox.setComposing(input.value);
      openOnInput(event, input.value.trim(), true);
      return;
    }
    const details = changeDetails("input-change", event);
    if (!combobox.setInputValue(input.value, details)) {
      input.value = combobox.inputValue();
      return;
    }
    const clear = changeDetails("input-clear", event);
    if (input.value === "" && !combobox.insidePopup()) {
      if (combobox.single()) combobox.setSelectedValue(null, clear);
      if (!(combobox.props.openOnInputClick ?? true))
        combobox.setOpen(false, clear);
    }
    openOnInput(event, input.value.trim(), typed);
    if (combobox.open() && !combobox.autoHighlight())
      combobox.highlight(undefined, "none", event);
    combobox.syncHighlight();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled()) return;
    const open = combobox.open();
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (open || combobox.inline())
        navigate(combobox, event, direction() === "rtl");
      else {
        combobox.setOpenKey(event.key === "ArrowDown" ? "first" : "last");
        combobox.setOpen(true, changeDetails("list-navigation", event));
      }
      return;
    }
    if (
      combobox.props.grid &&
      combobox.currentIndex() !== null &&
      (event.key === "ArrowLeft" || event.key === "ArrowRight")
    ) {
      event.preventDefault();
      navigate(combobox, event, direction() === "rtl");
      return;
    }
    if (event.shiftKey) return;
    if (combobox.readOnly()) {
      if (event.key === "Enter" && open && combobox.current())
        event.preventDefault();
      if (event.key === "Escape" && open) {
        event.preventDefault();
        event.stopPropagation();
        combobox.setOpen(false, changeDetails("escape-key", event));
      }
      return;
    }
    if (event.key === "Escape") {
      if (combobox.popup.mounted() || open) {
        const details = changeDetails("escape-key", event);
        combobox.setOpen(false, details);
        if (open && !details.isPropagationAllowed) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }
      const wasClear = combobox.multiple()
        ? combobox.selectedArray().length === 0
        : combobox.selected() === null;
      const details = changeDetails("escape-key", event);
      combobox.setInputValue("", details);
      combobox.setSelectedValue(combobox.multiple() ? [] : null, details);
      if (!wasClear && !combobox.inline() && !details.isPropagationAllowed)
        event.stopPropagation();
      return;
    }
    if (
      chips &&
      event.key === "Backspace" &&
      input.value === "" &&
      combobox.selectedArray().length > 0
    ) {
      const value = combobox.selectedArray();
      const count = chips.ordered().length;
      const removal = count > 0 ? count - 1 : value.length - 1;
      combobox.highlight(undefined, "keyboard", event);
      combobox.setSelectedValue(
        value.filter((_, index) => index !== removal),
        changeDetails("none", event),
      );
      return;
    }
    if (
      chips &&
      event.key === "ArrowLeft" &&
      (input.selectionStart ?? 0) === 0 &&
      combobox.selectedArray().length > 0
    ) {
      const list = chips.ordered();
      if (list.length) {
        event.preventDefault();
        list.at(-1)?.focus();
      }
      return;
    }
    if (event.isComposing) return;
    if (event.key === "Enter" && (open || combobox.inline())) {
      if (clickHighlighted(combobox, event)) return;
      if (!combobox.inline())
        combobox.setOpen(false, changeDetails("none", event));
    }
  };
  const element = renderElement("input", rest, {
    state,
    attributes: controlAttributes,
    props: {
      ref: (node: HTMLInputElement) =>
        combobox.setInputElement(node, inPopup()),
      get id() {
        return (
          props.id ??
          (inPositioner || combobox.inline() ? generatedId : combobox.id())
        );
      },
      get value() {
        return combobox.composing() ?? combobox.inputValue();
      },
      autocomplete: "off",
      spellcheck: false,
      autocorrect: "off",
      autocapitalize: "none",
      role: "combobox",
      get "aria-expanded"() {
        return combobox.expanded() ? "true" : "false";
      },
      get "aria-haspopup"() {
        return combobox.props.grid ? "grid" : "listbox";
      },
      get "aria-controls"() {
        return combobox.expanded() ? combobox.listId() : undefined;
      },
      get "aria-autocomplete"() {
        return combobox.readOnly()
          ? "none"
          : (combobox.props.autoComplete ?? "list");
      },
      get "aria-activedescendant"() {
        if (!combobox.expanded()) return undefined;
        if (!combobox.virtualized()) return combobox.highlighted()?.id;
        const at = combobox.activeIndex();
        return at === null ? undefined : `${combobox.id()}-${at}`;
      },
      get "aria-readonly"() {
        return combobox.readOnly() ? "true" : undefined;
      },
      get "aria-required"() {
        return combobox.props.required ? "true" : undefined;
      },
      get "aria-labelledby"() {
        return inPositioner ? undefined : field?.labelId();
      },
      get "aria-describedby"() {
        return inPositioner ? undefined : field?.describedBy();
      },
      get "aria-invalid"() {
        return !inPositioner && field?.invalid() ? "true" : undefined;
      },
      get disabled() {
        return disabled();
      },
      get readonly() {
        return combobox.readOnly();
      },
      get required() {
        return combobox.mode() === "none" ? combobox.props.required : undefined;
      },
      get form() {
        return combobox.props.form;
      },
      get name() {
        return ownsFormValue() ? combobox.name() : undefined;
      },
      onFocus: () => {
        if (!inPositioner) field?.setFocused(true);
      },
      onBlur: (event: FocusEvent) => {
        if (!inPositioner) {
          field?.setTouched(true);
          field?.setFocused(false);
          if (field?.validationMode() === "onBlur") field.validate();
        }
        if (combobox.inline() && combobox.autoHighlight() !== "always")
          combobox.highlight(undefined, "none", event);
        const next = event.relatedTarget;
        if (
          combobox.open() &&
          !combobox.inline() &&
          next instanceof Node &&
          !combobox.isInside(next)
        )
          combobox.setOpen(false, changeDetails("focus-out", event));
      },
      onMouseDown: (event: MouseEvent) => {
        if (event.button !== 0 || disabled()) return;
        if (combobox.props.openOnInputClick ?? true)
          combobox.setOpen(true, changeDetails("input-press", event));
      },
      onCompositionStart: (event: CompositionEvent) => {
        const input = event.currentTarget;
        if (input instanceof HTMLInputElement)
          combobox.setComposing(input.value);
      },
      onCompositionEnd: (event: CompositionEvent) => {
        const input = event.currentTarget;
        combobox.setComposing(null);
        if (input instanceof HTMLInputElement)
          combobox.setInputValue(
            input.value,
            changeDetails("input-change", event),
          );
      },
      onInput,
      onKeyDown,
    },
  });
  // Inserted by hand: a sibling rendered next to the input would make Solid move the focused input.
  createEffect(
    () =>
      combobox.open() && focusTrapped(combobox)
        ? combobox.inputElement()
        : undefined,
    (input) => {
      if (!input) return;
      const dismiss = document.createElement("span");
      dismiss.setAttribute("role", "button");
      dismiss.setAttribute("aria-label", "Dismiss");
      for (const [name, value] of Object.entries(VISUALLY_HIDDEN_INPUT))
        if (value !== undefined) dismiss.style.setProperty(name, String(value));
      dismiss.addEventListener("click", (event) =>
        combobox.setOpen(false, changeDetails("close-press", event, dismiss)),
      );
      input.before(dismiss);
      combobox.els.dismiss.add(dismiss);
      return () => {
        dismiss.remove();
        combobox.els.dismiss.delete(dismiss);
      };
    },
  );
  return element;
}

export namespace Input {
  export type Props = InputProps;
  export type State = InputState;
}

// InputGroup

export type InputGroupState = ControlState & { placeholder: boolean };
export type InputGroupProps = Html & BaseProps<InputGroupState>;

const placeholder = (combobox: Combobox) => () =>
  combobox.mode() !== "none" && !combobox.hasSelectedValue();

export function InputGroup(props: InputGroupProps) {
  const combobox = useCombobox("InputGroup");
  const state = createControlState(
    combobox,
    combobox.disabled,
    () => combobox.field?.state ?? NO_FIELD,
    placeholder(combobox),
  );
  return renderElement("div", props, {
    state,
    attributes: controlAttributes,
    props: {
      role: "group",
      ref: combobox.setInputGroupElement,
      onMouseDown: (event: MouseEvent) =>
        pressInput(combobox, event, combobox.disabled(), (target) =>
          Boolean(combobox.els.chips?.contains(target)),
        ),
    },
  });
}

export namespace InputGroup {
  export type Props = InputGroupProps;
  export type State = InputGroupState;
}

// Trigger

export type TriggerState = ControlState & { placeholder: boolean };
export type TriggerProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & { disabled?: boolean; nativeButton?: boolean };

export function Trigger(props: TriggerProps) {
  const combobox = useCombobox("Trigger");
  const rest = omit(
    props,
    "disabled",
    "nativeButton",
    "id",
    ...BUTTON_HANDLERS,
  );
  const field = combobox.field;
  const disabled = () => combobox.disabled() || (props.disabled ?? false);
  const state = createControlState(
    combobox,
    () => disabled(),
    () => field?.state ?? NO_FIELD,
    placeholder(combobox),
  );
  let pointerType = "";
  let typed = "";
  let typedAt = 0;
  const toggle = (event: Event) => {
    const details = changeDetails("trigger-press", event, combobox.els.trigger);
    combobox.setOpen(!combobox.open(), details);
  };
  const typeahead = (event: KeyboardEvent) => {
    if (
      combobox.open() ||
      combobox.readOnly() ||
      !combobox.single() ||
      event.key.length !== 1 ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    typed =
      event.timeStamp - typedAt > 500
        ? event.key.toLowerCase()
        : typed + event.key.toLowerCase();
    typedAt = event.timeStamp;
    // With `items` the labels come from the data, the list itself stays unmounted.
    const candidates = combobox.hasItems()
      ? combobox
          .flatFilteredValues()
          .map((value) => ({ value, text: combobox.label(value) }))
      : combobox.options().map((element) => ({
          value: combobox.valueOf(element),
          text: element.textContent ?? "",
        }));
    const match = candidates.find((candidate) =>
      candidate.text.trim().toLowerCase().startsWith(typed),
    );
    if (match)
      combobox.setSelectedValue(match.value, changeDetails("none", event));
  };
  const triggerProps = merge(
    mergeProps(
      {
        ref: combobox.setTriggerElement,
        get id() {
          return combobox.insidePopup()
            ? (props.id ?? combobox.id())
            : props.id;
        },
        get "aria-expanded"() {
          return combobox.open() ? "true" : "false";
        },
        get "aria-haspopup"() {
          return combobox.insidePopup() ? "dialog" : "listbox";
        },
        get "aria-controls"() {
          if (!combobox.open()) return undefined;
          return combobox.insidePopup()
            ? (combobox.popup.popup()?.id ?? `${combobox.id()}-popup`)
            : combobox.listId();
        },
        get "aria-required"() {
          return combobox.insidePopup() && combobox.props.required
            ? "true"
            : undefined;
        },
        get "aria-readonly"() {
          return combobox.insidePopup() && combobox.readOnly()
            ? "true"
            : undefined;
        },
        get "aria-labelledby"() {
          return field?.labelId() ?? combobox.labelId();
        },
        onPointerDown: (event: PointerEvent) => {
          pointerType = event.pointerType;
        },
        onFocus: () => {
          field?.setFocused(true);
          if (!disabled()) setTimeout(combobox.forceMount);
        },
        onBlur: (event: FocusEvent) => {
          const next = event.relatedTarget;
          if (
            next instanceof Node &&
            combobox.popup.positioner()?.contains(next)
          )
            return;
          field?.setTouched(true);
          field?.setFocused(false);
          if (field?.validationMode() === "onBlur") field.validate();
        },
        onMouseDown: (event: MouseEvent) => {
          if (disabled() || event.button !== 0) return;
          combobox.forceMount();
          if (pointerType === "touch") return;
          if (!combobox.insidePopup()) {
            combobox.els.input?.focus();
            event.preventDefault();
          }
          const wasOpen = combobox.open();
          toggle(event);
          if (wasOpen || !combobox.insidePopup()) return;
          document.addEventListener(
            "mouseup",
            (up) => {
              const target = up.target;
              if (
                !(target instanceof Node) ||
                combobox.els.trigger?.contains(target) ||
                combobox.popup.positioner()?.contains(target)
              )
                return;
              combobox.setOpen(false, changeDetails("cancel-open", up));
            },
            { once: true },
          );
        },
        onClick: (event: MouseEvent) => {
          if (disabled()) return;
          if (event.detail === 0 || pointerType === "touch") toggle(event);
          pointerType = "";
        },
        onKeyDown: (event: KeyboardEvent) => {
          if (disabled()) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            event.stopPropagation();
            combobox.setOpenKey(event.key === "ArrowDown" ? "first" : "last");
            combobox.setOpen(true, changeDetails("list-navigation", event));
            combobox.els.input?.focus();
            return;
          }
          typeahead(event);
        },
      },
      buttonProps({
        disabled,
        native: () => props.nativeButton ?? true,
        props,
      }),
    ),
    {
      get tabindex() {
        return combobox.insidePopup() ? 0 : -1;
      },
      get role() {
        return combobox.insidePopup() ? "combobox" : undefined;
      },
    },
  );
  return renderElement("button", rest, {
    state,
    attributes: controlAttributes,
    props: triggerProps,
  });
}

export namespace Trigger {
  export type Props = TriggerProps;
  export type State = TriggerState;
}

// Clear

export type ClearState = {
  open: boolean;
  disabled: boolean;
  visible: boolean;
  transitionStatus: TransitionStatus;
};
export type ClearProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<ClearState> & {
    disabled?: boolean;
    nativeButton?: boolean;
    keepMounted?: boolean;
  };

export function Clear(props: ClearProps) {
  const combobox = useCombobox("Clear");
  const rest = omit(
    props,
    "disabled",
    "nativeButton",
    "keepMounted",
    ...BUTTON_HANDLERS,
  );
  const disabled = () => combobox.disabled() || (props.disabled ?? false);
  const visible = () =>
    combobox.mode() === "none"
      ? combobox.inputValue() !== ""
      : combobox.single()
        ? combobox.selected() != null
        : combobox.selectedArray().length > 0;
  const [element, setElement] = createSignal<HTMLElement>();
  const transition = createTransitionStatus(visible, element);
  const state: ClearState = {
    get open() {
      return combobox.open();
    },
    get disabled() {
      return disabled();
    },
    get visible() {
      return visible();
    },
    get transitionStatus() {
      return transition.status();
    },
  };
  const clearProps = merge(
    mergeProps(
      {
        ref: (node: HTMLElement) => {
          combobox.els.clear = node;
          setElement(node);
        },
        children: "x",
        onMouseDown: (event: MouseEvent) => event.preventDefault(),
        onClick: (event: MouseEvent) => {
          if (disabled() || combobox.readOnly()) return;
          const reason = event.detail === 0 ? "keyboard" : "pointer";
          combobox.setInputValue("", changeDetails("clear-press", event));
          if (combobox.mode() !== "none")
            combobox.setSelectedValue(
              combobox.multiple() ? [] : null,
              changeDetails("clear-press", event),
            );
          combobox.highlight(undefined, reason, event);
          combobox.els.input?.focus();
          combobox.syncHighlight();
        },
      },
      buttonProps({
        disabled,
        native: () => props.nativeButton ?? true,
        props,
      }),
    ),
    { tabindex: -1 },
  );
  return (
    <Show when={props.keepMounted || transition.mounted()}>
      {renderElement("button", rest, {
        state,
        attributes: {
          "data-popup-open": (s) => s.open,
          "data-disabled": (s) => s.disabled,
          "data-visible": (s) => s.visible,
          ...transitionAttributes<ClearState>(),
        },
        props: clearProps,
      })}
    </Show>
  );
}

export namespace Clear {
  export type Props = ClearProps;
  export type State = ClearState;
}

// Value

export type ValueProps = {
  children?: JSX.Element | ((selectedValue: never) => JSX.Element);
  placeholder?: JSX.Element;
};

function itemLabel(
  combobox: Combobox,
  value: unknown,
  items: readonly unknown[] | undefined,
  toString: ((item: never) => string) | undefined,
): JSX.Element {
  if (combobox.collection()) return combobox.label(value);
  if (toString && value != null) return stringifyAsLabel(value, toString);
  if (value && typeof value === "object") {
    const own: unknown = Reflect.get(value, "label");
    if (own != null) return String(own);
  }
  if (items) {
    const key =
      value && typeof value === "object" && "value" in value
        ? Reflect.get(value, "value")
        : value;
    const match = flatten(items).find(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        Reflect.get(item, "value") === key,
    );
    const matched: unknown =
      match && typeof match === "object" ? Reflect.get(match, "label") : null;
    if (matched != null) return String(matched);
  }
  return stringifyAsLabel(value, toString);
}

const hasNullLabel = (items: readonly unknown[] | undefined) =>
  flatten(items ?? []).some(
    (item) =>
      item !== null &&
      typeof item === "object" &&
      Reflect.get(item, "value") == null &&
      Reflect.get(item, "label") != null,
  );

export function Value(props: ValueProps) {
  const combobox = useCombobox("Value");
  const content = (): JSX.Element => {
    const children = props.children;
    const value = combobox.selected();
    if (typeof children === "function")
      return Reflect.apply(children, undefined, [value]);
    if (children != null) return children;
    const items = combobox.sourceItems();
    if (
      !combobox.hasSelectedValue() &&
      props.placeholder != null &&
      !hasNullLabel(items)
    )
      return props.placeholder;
    const toString = combobox.props.itemToStringLabel;
    if (combobox.multiple() && Array.isArray(value))
      return value
        .map((entry) => itemLabel(combobox, entry, items, toString))
        .join(", ");
    return itemLabel(combobox, value, items, toString);
  };
  return <>{content()}</>;
}

export namespace Value {
  export type Props = ValueProps;
  export type State = Record<string, never>;
}

// Icon

export type IconProps = Html<HTMLSpanElement> &
  BaseProps<Record<string, never>>;

export function Icon(props: IconProps) {
  return renderElement("span", props, {
    state: {},
    props: { "aria-hidden": "true", children: "▼" },
  });
}

export namespace Icon {
  export type Props = IconProps;
  export type State = Record<string, never>;
}

// Label

export type LabelProps = Omit<Html, "id"> & BaseProps<FieldState>;

export function Label(props: LabelProps) {
  const combobox = useCombobox("Label");
  const state: FieldState = {
    get disabled() {
      return combobox.disabled();
    },
    get touched() {
      return combobox.field?.state.touched ?? false;
    },
    get dirty() {
      return combobox.field?.state.dirty ?? false;
    },
    get valid() {
      return combobox.field?.state.valid ?? null;
    },
    get filled() {
      return combobox.field?.state.filled ?? false;
    },
    get focused() {
      return combobox.field?.state.focused ?? false;
    },
  };
  return renderElement("div", props, {
    state,
    attributes: (s) => ({
      "data-disabled": s.disabled,
      ...fieldStateAttributes(s),
    }),
    props: {
      get id() {
        return `${combobox.id()}-label`;
      },
      ref: () => combobox.setLabelId(`${combobox.id()}-label`),
      onMouseDown: (event: MouseEvent) => {
        if (event.detail > 1) event.preventDefault();
      },
      onClick: () => (combobox.els.trigger ?? combobox.els.input)?.focus(),
    },
  });
}

export namespace Label {
  export type Props = LabelProps;
  export type State = FieldState;
}

// Portal, Backdrop, Positioner, Popup, Arrow

export type PortalProps = {
  children?: JSX.Element;
  container?: unknown;
  keepMounted?: boolean;
};

export function Portal(props: PortalProps) {
  const combobox = useCombobox("Portal");
  return (
    <Show
      when={
        combobox.popup.mounted() || props.keepMounted || combobox.forceMounted()
      }
    >
      <PopupPortal container={props.container}>{props.children}</PopupPortal>
    </Show>
  );
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = Record<string, never>;
}

export type BackdropState = {
  open: boolean;
  transitionStatus: TransitionStatus;
};
export type BackdropProps = Html & BaseProps<BackdropState>;

export function Backdrop(props: BackdropProps) {
  const combobox = useCombobox("Backdrop");
  const popup = combobox.popup;
  const state: BackdropState = {
    get open() {
      return popup.open();
    },
    get transitionStatus() {
      return combobox.transitionStatus();
    },
  };
  return renderElement("div", props, {
    state,
    attributes: {
      ...openAttributes<BackdropState>(),
      ...transitionAttributes<BackdropState>(),
    },
    props: {
      role: "presentation",
      get hidden() {
        return !combobox.open() && !popup.mounted();
      },
      style: { "user-select": "none", "-webkit-user-select": "none" },
    },
  });
}

export namespace Backdrop {
  export type Props = BackdropProps;
  export type State = BackdropState;
}

type AnchorLike =
  | Element
  | { current: Element | null }
  | (() => Element | null | undefined)
  | null
  | undefined;

const resolveAnchor = (anchor: AnchorLike) => {
  if (!anchor) return undefined;
  if (anchor instanceof Element) return anchor;
  if (typeof anchor === "function") return anchor() ?? undefined;
  return anchor.current ?? undefined;
};

export type ComboboxPositionerState = PositionerState & { empty: boolean };
export type PositionerProps = Html &
  BaseProps<ComboboxPositionerState> &
  PositionerOptions & {
    anchor?: AnchorLike;
    collisionPadding?: number | Partial<Record<Side, number>>;
    collisionBoundary?: unknown;
    sticky?: boolean;
    arrowPadding?: number;
    disableAnchorTracking?: boolean;
  };

export function Positioner(props: PositionerProps) {
  const combobox = useCombobox("Positioner");
  const popup = combobox.popup;
  const rest = omit(
    props,
    "side",
    "sideOffset",
    "align",
    "alignOffset",
    "collisionAvoidance",
    "positionMethod",
    "anchor",
    "collisionPadding",
    "collisionBoundary",
    "sticky",
    "arrowPadding",
    "disableAnchorTracking",
  );
  const anchor = {
    resolve() {
      const element =
        resolveAnchor(props.anchor) ??
        (combobox.els.input && combobox.insidePopupNow()
          ? combobox.els.trigger
          : (combobox.els.inputGroup ?? combobox.els.input));
      return element instanceof HTMLElement ? element : undefined;
    },
  };
  combobox.setAnchorResolver(anchor);
  const base = positionerState(popup);
  const state: ComboboxPositionerState = {
    get open() {
      return base.open;
    },
    get side() {
      return base.side;
    },
    get align() {
      return base.align;
    },
    anchorHidden: false,
    get empty() {
      return combobox.listEmpty();
    },
  };
  return (
    <PositionerContext value={true}>
      {renderElement("div", rest, {
        state,
        attributes: {
          ...positionerAttributes,
          "data-empty": (s: ComboboxPositionerState) => s.empty,
        },
        props: {
          popover: "manual",
          role: "presentation",
          ref: (element: HTMLElement) => {
            popup.setPositioner(element);
            const target = anchor.resolve();
            if (target) popup.setTrigger(target);
          },
          get inert() {
            return !popup.open();
          },
          get style() {
            return positionerStyle({
              side: props.side ?? "bottom",
              align: props.align ?? "center",
              sideOffset: props.sideOffset ?? 0,
              alignOffset: props.alignOffset ?? 0,
              collisionAvoidance: props.collisionAvoidance,
              positionMethod: props.positionMethod,
            });
          },
        },
      })}
    </PositionerContext>
  );
}

export namespace Positioner {
  export type Props = PositionerProps;
  export type State = ComboboxPositionerState;
}

export type ComboboxPopupState = PopupState & {
  anchorHidden: boolean;
  empty: boolean;
};
export type PopupProps = Html &
  BaseProps<ComboboxPopupState> & {
    initialFocus?: FocusTarget;
    finalFocus?: FocusTarget;
  };

export function Popup(props: PopupProps) {
  const combobox = useCombobox("Popup");
  const popup = combobox.popup;
  const rest = omit(props, "initialFocus", "finalFocus", "id");
  const base = popupState(popup);
  createEffect(
    () => ({ initial: props.initialFocus, final: props.finalFocus }),
    (targets) => {
      combobox.focusTargets.initial = targets.initial;
      combobox.focusTargets.final = targets.final;
    },
  );
  const state: ComboboxPopupState = {
    get open() {
      return base.open;
    },
    get side() {
      return base.side;
    },
    get align() {
      return base.align;
    },
    get transitionStatus() {
      return combobox.transitionStatus();
    },
    anchorHidden: false,
    get empty() {
      return combobox.listEmpty();
    },
  };
  const element = renderElement("div", rest, {
    state,
    attributes: {
      ...popupAttributes,
      "data-empty": (s: ComboboxPopupState) => s.empty,
    },
    props: {
      get id() {
        return (
          props.id ??
          (combobox.insidePopup() ? `${combobox.id()}-popup` : undefined)
        );
      },
      get role() {
        return combobox.insidePopup() ? "dialog" : "presentation";
      },
      tabindex: -1,
      ref: popup.setPopup,
      onFocus: (event: FocusEvent) => {
        const target = event.target;
        if (
          target instanceof Node &&
          (target === event.currentTarget ||
            combobox.els.list?.contains(target))
        )
          combobox.els.input?.focus({ preventScroll: true });
      },
      onFocusOut: (event: FocusEvent) => {
        const next = event.relatedTarget;
        if (combobox.open() && next instanceof Node && !combobox.isInside(next))
          combobox.setOpen(false, changeDetails("focus-out", event));
      },
    },
  });
  return (
    <>
      {element}
      <Show when={focusTrapped(combobox)}>
        <DismissButton />
      </Show>
    </>
  );
}

export namespace Popup {
  export type Props = PopupProps;
  export type State = ComboboxPopupState;
}

export type ArrowState = {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
};
export type ArrowProps = Html & BaseProps<ArrowState>;

export function Arrow(props: ArrowProps) {
  const popup = useCombobox("Arrow").popup;
  const state: ArrowState = {
    get open() {
      return popup.open();
    },
    get side() {
      return popup.side();
    },
    get align() {
      return popup.align();
    },
    uncentered: false,
  };
  return renderElement("div", props, {
    state,
    attributes: {
      ...openAttributes<ArrowState>(),
      "data-side": (s) => s.side,
      "data-align": (s) => s.align,
    },
    props: {
      "aria-hidden": "true",
      ref: popup.setArrow,
      get style() {
        return popup.arrowStyle();
      },
    },
  });
}

export namespace Arrow {
  export type Props = ArrowProps;
  export type State = ArrowState;
}

// List, Collection, Item

export type ListState = { empty: boolean };
export type ListProps = Omit<Html, "children"> &
  BaseProps<ListState> & { children?: JSX.Element | ItemRenderer };

export function List(props: ListProps) {
  const combobox = useCombobox("List");
  const rest = omit(props, "children", "id");
  const state: ListState = {
    get empty() {
      return combobox.listEmpty();
    },
  };
  const content = createMemo((): JSX.Element => {
    const children = props.children;
    return isRenderer(children) ? (
      <Collection>{children}</Collection>
    ) : (
      children
    );
  });
  let own: HTMLElement | undefined;
  onCleanup(() => {
    if (own && combobox.els.list === own) combobox.els.list = undefined;
  });
  return renderElement("div", rest, {
    state,
    attributes: { "data-empty": (s) => s.empty },
    props: {
      get id() {
        return props.id ?? `${combobox.id()}-list`;
      },
      get children() {
        return content();
      },
      tabindex: -1,
      get role() {
        return combobox.props.grid ? "grid" : "listbox";
      },
      get "aria-multiselectable"() {
        return combobox.multiple() ? "true" : undefined;
      },
      get "aria-readonly"() {
        return !combobox.props.grid && combobox.readOnly() ? "true" : undefined;
      },
      ref: (element: HTMLElement) => {
        own = element;
        combobox.setListElement(element);
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (combobox.disabled() || combobox.readOnly()) return;
        if (event.key === "Enter") clickHighlighted(combobox, event);
      },
      onPointerLeave: (event: PointerEvent) => {
        if (combobox.props.keepHighlight || event.pointerType === "touch")
          return;
        combobox.highlight(undefined, "pointer", event);
      },
    },
  });
}

export namespace List {
  export type Props = ListProps;
  export type State = ListState;
}

const GroupItemsContext = createContext<{ items: readonly unknown[] } | null>(
  null,
);

export type CollectionProps = { children: ItemRenderer };

export function Collection(props: CollectionProps) {
  const combobox = useCombobox("Collection");
  const groupItems = useContext(GroupItemsContext);
  const items = () =>
    groupItems ? groupItems.items : combobox.filteredItems();
  return (
    <For each={items()}>
      {(item, index) => (
        <>
          {props.children.length > 1
            ? props.children(item, index())
            : props.children(item, 0)}
        </>
      )}
    </For>
  );
}

export namespace Collection {
  export type Props = CollectionProps;
  export type State = Record<string, never>;
}

export type ItemState = {
  disabled: boolean;
  selected: boolean;
  highlighted: boolean;
};
export type ItemProps = Omit<Html, "id"> &
  BaseProps<ItemState> & {
    value?: unknown;
    index?: number;
    disabled?: boolean;
    nativeButton?: boolean;
  };

const ItemContext = createContext<{ selected: () => boolean } | null>(null);

export function Item(props: ItemProps) {
  const combobox = useCombobox("Item");
  const row = useContext(RowContext);
  const rest = omit(props, "value", "index", "disabled", "nativeButton");
  const itemId = useId("base-ui-combobox-item");
  const [element, setElement] = createSignal<HTMLElement>();
  const disabled = () => combobox.disabled() || (props.disabled ?? false);
  const value = () => props.value ?? null;
  const selectable = () => combobox.mode() !== "none";
  const selected = () => selectable() && combobox.isSelected(value());
  // Base UI's index contract: the `index` prop, or the position among the filtered items when virtualized.
  const index = (): number | undefined => {
    if (props.index !== undefined) return props.index;
    if (!combobox.virtualized()) return undefined;
    const own = value();
    const at = combobox
      .flatFilteredValues()
      .findIndex((entry) => combobox.equal(entry, own));
    return at === -1 ? undefined : at;
  };
  createEffect(
    () => ({ at: index(), node: element() }),
    (target) =>
      target.at === undefined || !target.node
        ? undefined
        : combobox.registerIndex(target.node, target.at),
  );
  const highlighted = () => {
    if (combobox.virtualized()) {
      const at = index();
      return at !== undefined && combobox.activeIndex() === at;
    }
    const current = combobox.highlighted();
    return current !== undefined && current === element();
  };
  const commit = (event: Event) => {
    if (disabled() || combobox.readOnly()) return;
    combobox.commitItem(event, value());
  };
  const state: ItemState = {
    get disabled() {
      return disabled();
    },
    get selected() {
      return selected();
    },
    get highlighted() {
      return highlighted();
    },
  };
  return (
    <ItemContext value={{ selected }}>
      {renderElement("div", rest, {
        state,
        attributes: {
          "data-disabled": (s) => s.disabled,
          "data-selected": (s) => s.selected,
          "data-highlighted": (s) => s.highlighted,
        },
        props: {
          get id() {
            const at = index();
            return at === undefined ? itemId : `${combobox.id()}-${at}`;
          },
          role: row ? "gridcell" : "option",
          ref: (own: HTMLElement) => {
            combobox.values.set(own, value);
            setElement(own);
          },
          get "aria-selected"() {
            return selectable() ? String(selected()) : undefined;
          },
          get "aria-disabled"() {
            return disabled() ? "true" : undefined;
          },
          onPointerDown: (event: PointerEvent) => {
            const target = event.currentTarget;
            if (event.isPrimary && target instanceof Element)
              combobox.pointerDownItem.set(target);
            event.preventDefault();
          },
          onMouseDown: (event: MouseEvent) => event.preventDefault(),
          onClick: commit,
          onMouseUp: (event: MouseEvent) => {
            const started =
              combobox.pointerDownItem.get() === event.currentTarget;
            combobox.pointerDownItem.set(null);
            if (event.button !== 0 || started || !highlighted()) return;
            commit(event);
          },
          onPointerMove: (event: PointerEvent) => {
            if (
              event.pointerType === "touch" ||
              !(combobox.props.highlightItemOnHover ?? true)
            )
              return;
            const target = event.currentTarget;
            if (target instanceof HTMLElement)
              combobox.highlight(target, "pointer", event);
          },
        },
      })}
    </ItemContext>
  );
}

export namespace Item {
  export type Props = ItemProps;
  export type State = ItemState;
}

export type ItemIndicatorState = {
  selected: boolean;
  transitionStatus: TransitionStatus;
};
export type ItemIndicatorProps = Html<HTMLSpanElement> &
  BaseProps<ItemIndicatorState> & { keepMounted?: boolean };

export function ItemIndicator(props: ItemIndicatorProps) {
  const item = useContext(ItemContext);
  if (!item)
    throw new Error(
      "Base UI: <Combobox.ItemIndicator> must be placed within <Combobox.Item>.",
    );
  const rest = omit(props, "keepMounted");
  const [element, setElement] = createSignal<HTMLElement>();
  const transition = createTransitionStatus(item.selected, element);
  const state: ItemIndicatorState = {
    get selected() {
      return item.selected();
    },
    get transitionStatus() {
      return transition.status();
    },
  };
  return (
    <Show when={props.keepMounted || item.selected()}>
      {renderElement("span", rest, {
        state,
        attributes: {
          "data-selected": (s) => s.selected,
          ...transitionAttributes<ItemIndicatorState>(),
        },
        props: {
          "aria-hidden": "true",
          children: "✔️",
          ref: (node: HTMLElement) => setElement(node),
        },
      })}
    </Show>
  );
}

export namespace ItemIndicator {
  export type Props = ItemIndicatorProps;
  export type State = ItemIndicatorState;
}

// Group, GroupLabel, Row, Separator, Empty, Status

const GroupContext = createContext<{
  labelId: () => string | undefined;
  setLabelId: (id: string | undefined) => void;
} | null>(null);

export type GroupProps = Html &
  BaseProps<Record<string, never>> & { items?: readonly unknown[] };

export function Group(props: GroupProps) {
  const combobox = useCombobox("Group");
  const rest = omit(props, "items");
  const [labelId, setLabelId] = createSignal<string>();
  return (
    <GroupContext value={{ labelId, setLabelId }}>
      <GroupItemsContext
        value={{
          get items() {
            return props.items ?? [];
          },
        }}
      >
        {renderElement("div", rest, {
          state: {},
          props: {
            get role() {
              return combobox.props.grid ? "rowgroup" : "group";
            },
            get "aria-labelledby"() {
              return labelId();
            },
          },
        })}
      </GroupItemsContext>
    </GroupContext>
  );
}

export namespace Group {
  export type Props = GroupProps;
  export type State = Record<string, never>;
}

export type GroupLabelProps = Html & BaseProps<Record<string, never>>;

export function GroupLabel(props: GroupLabelProps) {
  const group = useContext(GroupContext);
  const generated = useId("base-ui-combobox-group-label");
  return renderElement("div", omit(props, "id"), {
    state: {},
    props: {
      get id() {
        return props.id ?? generated;
      },
      "aria-hidden": "true",
      ref: () => {
        group?.setLabelId(props.id || generated);
      },
    },
  });
}

export namespace GroupLabel {
  export type Props = GroupLabelProps;
  export type State = Record<string, never>;
}

export type RowProps = Html & BaseProps<Record<string, never>>;

export function Row(props: RowProps) {
  return (
    <RowContext value={true}>
      {renderElement("div", props, { state: {}, props: { role: "row" } })}
    </RowContext>
  );
}

export namespace Row {
  export type Props = RowProps;
  export type State = Record<string, never>;
}

export type SeparatorState = { orientation: "horizontal" | "vertical" };
export type SeparatorProps = Html &
  BaseProps<SeparatorState> & { orientation?: "horizontal" | "vertical" };

export function Separator(props: SeparatorProps) {
  const state: SeparatorState = {
    get orientation() {
      return props.orientation ?? "horizontal";
    },
  };
  return renderElement("div", omit(props, "orientation"), {
    state,
    attributes: { "data-orientation": (s) => s.orientation },
    props: { role: "presentation" },
  });
}

export namespace Separator {
  export type Props = SeparatorProps;
  export type State = SeparatorState;
}

export type EmptyProps = Html & BaseProps<Record<string, never>>;

export function Empty(props: EmptyProps) {
  const combobox = useCombobox("Empty");
  const rest = omit(props, "children");
  const empty = createMemo(() =>
    combobox.listEmpty() ? props.children : null,
  );
  return renderElement("div", rest, {
    state: {},
    props: {
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
      ref: (element: HTMLElement) => (combobox.els.empty = element),
      get children() {
        return empty();
      },
    },
  });
}

export namespace Empty {
  export type Props = EmptyProps;
  export type State = Record<string, never>;
}

export type StatusProps = Html & BaseProps<Record<string, never>>;

export function Status(props: StatusProps) {
  return renderElement("div", props, {
    state: {},
    props: { role: "status", "aria-live": "polite", "aria-atomic": "true" },
  });
}

export namespace Status {
  export type Props = StatusProps;
  export type State = Record<string, never>;
}

// Chips

type ChipsContext = {
  chips: Set<HTMLElement>;
  ordered: () => HTMLElement[];
};

const ChipsContext = createContext<ChipsContext | null>(null);

export type ChipsProps = Html & BaseProps<Record<string, never>>;

export function Chips(props: ChipsProps) {
  const combobox = useCombobox("Chips");
  const chips = new Set<HTMLElement>();
  const context: ChipsContext = {
    chips,
    ordered: () =>
      [...chips]
        .filter((chip) => chip.isConnected)
        .toSorted((a, b) =>
          a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1,
        ),
  };
  return (
    <ChipsContext value={context}>
      {renderElement("div", props, {
        state: {},
        props: {
          get role() {
            return combobox.selectedArray().length > 0 ? "toolbar" : undefined;
          },
          ref: (element: HTMLElement) => (combobox.els.chips = element),
          onMouseDown: (event: MouseEvent) =>
            pressInput(combobox, event, combobox.disabled()),
        },
      })}
    </ChipsContext>
  );
}

export namespace Chips {
  export type Props = ChipsProps;
  export type State = Record<string, never>;
}

const ChipContext = createContext<{ index: () => number } | null>(null);

export type ChipState = { disabled: boolean };
export type ChipProps = Html & BaseProps<ChipState>;

export function Chip(props: ChipProps) {
  const combobox = useCombobox("Chip");
  const chips = useContext(ChipsContext);
  if (!chips)
    throw new Error(
      "Base UI: <Combobox.Chip> must be placed within <Combobox.Chips>.",
    );
  let own: HTMLElement | undefined;
  const index = () => (own ? chips.ordered().indexOf(own) : -1);
  onSettled(() => () => {
    if (own) chips.chips.delete(own);
  });
  const state: ChipState = {
    get disabled() {
      return combobox.disabled();
    },
  };
  const focusInput = () => combobox.els.input?.focus();
  const onKeyDown = (event: KeyboardEvent) => {
    if (combobox.disabled() || combobox.readOnly()) return;
    const list = chips.ordered();
    const at = index();
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const next = at + (event.key === "ArrowRight" ? 1 : -1);
      const target = list[next];
      if (next >= 0 && target) target.focus();
      else focusInput();
      return;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      event.stopPropagation();
      const value = combobox.selectedArray();
      const next = at >= value.length - 1 ? value.length - 2 : at;
      combobox.highlight(undefined, "keyboard", event);
      combobox.setSelectedValue(
        value.filter((_, i) => i !== at),
        changeDetails("none", event),
      );
      const remaining = list.filter((chip) => chip !== own);
      const target = next >= 0 ? remaining[next] : undefined;
      if (target) target.focus();
      else focusInput();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      focusInput();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      combobox.setOpen(true, changeDetails("list-navigation", event));
      focusInput();
      return;
    }
    if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    )
      focusInput();
  };
  return (
    <ChipContext value={{ index }}>
      {renderElement("div", props, {
        state,
        attributes: { "data-disabled": (s) => s.disabled },
        props: {
          tabindex: -1,
          ref: (element: HTMLElement) => {
            own = element;
            chips.chips.add(element);
          },
          get "aria-disabled"() {
            return combobox.disabled() ? "true" : undefined;
          },
          get "aria-readonly"() {
            return combobox.readOnly() ? "true" : undefined;
          },
          onKeyDown,
        },
      })}
    </ChipContext>
  );
}

export namespace Chip {
  export type Props = ChipProps;
  export type State = ChipState;
}

export type ChipRemoveState = { disabled: boolean };
export type ChipRemoveProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<ChipRemoveState> & { disabled?: boolean; nativeButton?: boolean };

export function ChipRemove(props: ChipRemoveProps) {
  const combobox = useCombobox("ChipRemove");
  const chip = useContext(ChipContext);
  if (!chip)
    throw new Error(
      "Base UI: <Combobox.ChipRemove> must be placed within <Combobox.Chip>.",
    );
  const rest = omit(props, "disabled", "nativeButton", ...BUTTON_HANDLERS);
  const disabled = () => combobox.disabled() || (props.disabled ?? false);
  const remove = (event: Event) => {
    const details = changeDetails("chip-remove-press", event);
    const value = combobox.selectedArray();
    const at = chip.index();
    const removed = value[at];
    if (
      combobox.currentIndex() !== null &&
      combobox.equal(combobox.highlightedValue(), removed)
    )
      combobox.highlight(
        undefined,
        event instanceof KeyboardEvent ? "keyboard" : "pointer",
        event,
      );
    combobox.setSelectedValue(
      value.filter((_, i) => i !== at),
      details,
    );
    combobox.els.input?.focus();
    return details;
  };
  const state: ChipRemoveState = {
    get disabled() {
      return disabled();
    },
  };
  const removeProps = merge(
    mergeProps(
      {
        onMouseDown: (event: MouseEvent) => event.preventDefault(),
        onClick: (event: MouseEvent) => {
          if (disabled() || combobox.readOnly()) return;
          if (!remove(event).isPropagationAllowed) event.stopPropagation();
        },
        onKeyDown: (event: KeyboardEvent) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          if (disabled() || combobox.readOnly()) return;
          if (!remove(event).isPropagationAllowed) {
            event.preventDefault();
            event.stopPropagation();
          }
        },
      },
      buttonProps({
        disabled: () => disabled() || combobox.readOnly(),
        focusableWhenDisabled: () => true,
        native: () => props.nativeButton ?? true,
        props,
      }),
    ),
    { tabindex: -1 },
  );
  return renderElement("button", rest, {
    state,
    attributes: { "data-disabled": (s) => s.disabled },
    props: removeProps,
  });
}

export namespace ChipRemove {
  export type Props = ChipRemoveProps;
  export type State = ChipRemoveState;
}

/** The filtered items of the closest Root, as an accessor. */
export function useFilteredItems(): () => readonly unknown[] {
  return useCombobox("useFilteredItems").filteredItems;
}

export type { ComboboxActions as Actions, ItemGroup as Group, ItemCollection };

export type ComboboxPrimitiveValue = string | number | bigint | boolean;

const isGroupOf = <Item,>(
  entry: Item | { items: readonly Item[] },
): entry is { items: readonly Item[] } =>
  typeof entry === "object" &&
  entry !== null &&
  Array.isArray(Reflect.get(entry, "items"));

export type CreateItemsOptions<Item, Value extends ComboboxPrimitiveValue> = {
  /** The primitive selection value of an item, unique per item. */
  getValue: (item: Item) => Value;
  /** The label shown in the input and matched against the query. */
  getLabel: (item: Item) => string;
};

/**
 * Builds a collection for the root's `items`: the list renders the source items while selection
 * works with their primitive values, and a selected value finds its label even while unmounted.
 */
export function createItems<Item, Value extends ComboboxPrimitiveValue>(
  data: readonly Item[] | readonly { items: readonly Item[] }[] | undefined,
  options: CreateItemsOptions<Item, Value>,
): ItemCollection<Item, Value> {
  let byValue: Map<Value, Item> | undefined;
  const lookup = () => {
    if (byValue) return byValue;
    byValue = new Map();
    const entries: readonly (Item | { items: readonly Item[] })[] = data ?? [];
    for (const entry of entries)
      for (const item of isGroupOf(entry) ? entry.items : [entry]) {
        if (item == null) continue;
        const value = options.getValue(item);
        if (!byValue.has(value)) byValue.set(value, item);
      }
    return byValue;
  };
  const find = (value: Value, equal: (a: unknown, b: unknown) => boolean) => {
    const map = lookup();
    const exact = map.get(value);
    if (exact !== undefined) return exact;
    for (const [candidate, item] of map)
      if (equal(candidate, value)) return item;
    return undefined;
  };
  return {
    data,
    value: options.getValue,
    itemLabel: options.getLabel,
    label(value, equal, fallback) {
      const item = find(value, equal);
      if (item !== undefined) return options.getLabel(item);
      return fallback ? fallback(value) : stringifyAsLabel(value);
    },
  };
}
