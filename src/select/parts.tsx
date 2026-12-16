import type { JSX } from "@solidjs/web";
import {
  For,
  Show,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  flush,
  merge,
  omit,
  onCleanup,
  onSettled,
  useContext,
} from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { createListNavigation, lockScroll } from "../internals/composite";
import {
  fieldAttributes,
  useField,
  type FieldContext,
  type FieldState,
} from "../internals/field";
import {
  Portal as PopupPortal,
  type PortalProps as CorePortalProps,
  type PortalState,
  createPopupStore,
  positionerStyle,
  renderBackdrop,
  type Align,
  type OpenChangeDetails,
  type PopupState,
  type PopupStore,
  type PositionerOptions,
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
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";
import {
  VISUALLY_HIDDEN,
  VISUALLY_HIDDEN_INPUT,
  applyFinalFocus,
  cutoutClipPath,
  interactionType,
  type Closing,
  type FocusTarget,
  type InteractionType,
} from "../internals/listbox";
import { createTransitionStatus } from "../internals/transition";
import { alignWithTrigger, clearAlignment, growAligned } from "./align";
import {
  equalItems,
  hasNullItemLabel,
  resolveLabel,
  resolveLabels,
  stringifyAsLabel,
  stringifyAsValue,
  type ItemsInput,
  type Stringify,
} from "./values";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Span = Omit<JSX.HTMLAttributes<HTMLSpanElement>, "class" | "style">;
type Empty = Record<string, never>;

export type SelectChangeEventReason =
  | "trigger-press"
  | "outside-press"
  | "escape-key"
  | "window-resize"
  | "item-press"
  | "focus-out"
  | "list-navigation"
  | "cancel-open"
  | "imperative-action"
  | "none";
export type SelectChangeEventDetails =
  BaseChangeEventDetails<SelectChangeEventReason>;

type OpenMethod = InteractionType;
type FinalFocus = FocusTarget;

export type SelectOpenChangeEventDetails = OpenChangeDetails & {
  /** Keeps the popup mounted after closing until `actionsRef.current.unmount()` is called. */
  preventUnmountOnClose: () => void;
};
type PopupSide = Side | "none";

type ItemRecord = {
  value: () => unknown;
  disabled: () => boolean;
  label: () => string | undefined;
  text: () => HTMLElement | undefined;
};

type SelectContext = {
  store: PopupStore;
  field: FieldContext | null;
  id: () => string;
  listId: () => string;
  value: () => unknown;
  setValue: (next: unknown, details: SelectChangeEventDetails) => void;
  hasSelectedValue: () => boolean;
  isSelected: (itemValue: unknown) => boolean;
  equal: (itemValue: unknown, value: unknown) => boolean;
  items: () => ItemsInput | undefined;
  toLabel: (value: unknown) => string;
  labelFn: () => Stringify;
  multiple: () => boolean;
  disabled: () => boolean;
  readOnly: () => boolean;
  required: () => boolean;
  highlightItemOnHover: () => boolean;
  labelId: () => string | undefined;
  setLabelId: (id: string | undefined) => void;
  valueElement: () => HTMLElement | undefined;
  setValueElement: (element: HTMLElement) => void;
  list: () => HTMLElement | undefined;
  setList: (element: HTMLElement | undefined) => void;
  openMethod: () => OpenMethod | undefined;
  setOpenMethod: (method: OpenMethod) => void;
  /** Where focus goes when the popup opens and nothing is selected. */
  openFocus: { current: "auto" | "first" | "last" };
  aligned: () => boolean;
  /** Set by the Positioner, so the root can derive the aligned mode without relaying it. */
  setAlignPreference: (preference: boolean) => void;
  modal: () => boolean;
  /** Base UI mounts the portal on the first trigger focus, so closed typeahead finds the items. */
  forceMount: () => boolean;
  mountItems: () => void;
  finalFocus: { current: FinalFocus };
  /** Aligned placement of the current open, grown while the list scrolls until it is maxed. */
  alignment: { placed: boolean; maxed: boolean };
  setFallback: (fallback: boolean) => void;
  side: () => PopupSide;
  registry: Map<Element, ItemRecord>;
  options: () => HTMLElement[];
  selectedOption: () => HTMLElement | undefined;
  focusInitial: () => void;
  selection: {
    allowSelectedMouseUp: boolean;
    allowUnselectedMouseUp: boolean;
    dragY: number;
  };
  arrowUp: () => boolean;
  arrowDown: () => boolean;
  updateArrows: (scroller?: HTMLElement) => void;
  handleScroll: (scroller: HTMLElement) => void;
  arrowCount: () => number;
  setArrowCount: (update: (count: number) => number) => void;
};

const SelectContext = createContext<SelectContext | null>(null);

function useSelect(part: string): SelectContext {
  const select = useContext(SelectContext);
  if (!select)
    throw new Error(
      `Base UI: <Select.${part}> must be placed within <Select.Root>.`,
    );
  return select;
}

const NO_FIELD: FieldState = {
  disabled: false,
  touched: false,
  dirty: false,
  valid: null,
  filled: false,
  focused: false,
};

const LIST_STYLES: JSX.CSSProperties = {
  position: "relative",
  "max-height": "100%",
  "overflow-x": "hidden",
  "overflow-y": "auto",
};

// Root

/** Method syntax keeps callbacks bivariant, so `(value: string) => ...` is accepted like in Base UI. */
type Callback<Arg, Result> = {
  bivarianceHack(value: Arg): Result;
}["bivarianceHack"];

type InputValue<Value, Multiple> = Multiple extends true
  ? readonly Value[]
  : Value;
type OutputValue<Value, Multiple> = Multiple extends true
  ? Value[]
  : Value | null;

export type SelectActions = { unmount: () => void; close: () => void };

export type RootProps<
  Value = unknown,
  Multiple extends boolean | undefined = false,
> = {
  children?: JSX.Element;
  id?: string;
  name?: string;
  form?: string;
  autoComplete?: string;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  multiple?: Multiple;
  modal?: boolean;
  highlightItemOnHover?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: SelectOpenChangeEventDetails) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  value?: InputValue<Value, Multiple> | null;
  defaultValue?: InputValue<Value, Multiple> | null;
  onValueChange?: (
    value: OutputValue<Value, Multiple>,
    details: SelectChangeEventDetails,
  ) => void;
  items?: ItemsInput;
  itemToStringLabel?: Callback<Value, string>;
  itemToStringValue?: Callback<Value, string>;
  isItemEqualToValue?: (itemValue: Value, value: Value) => boolean;
  inputRef?: (element: HTMLInputElement) => void;
  actionsRef?: { current: SelectActions | null };
};

type AnyRootProps = {
  [Key in keyof RootProps]: Key extends
    | "onValueChange"
    | "itemToStringLabel"
    | "itemToStringValue"
    | "isItemEqualToValue"
    ? unknown
    : RootProps<unknown, boolean | undefined>[Key];
};

const call = (fn: unknown, ...args: unknown[]): unknown =>
  typeof fn === "function" ? fn(...args) : undefined;

export function Root<Value, Multiple extends boolean | undefined = false>(
  props: RootProps<Value, Multiple>,
): JSX.Element;
export function Root(props: AnyRootProps): JSX.Element {
  const field = useField();
  const generatedId = useId("select");
  const id = () => props.id ?? field?.controlId() ?? generatedId;
  const multiple = () => props.multiple ?? false;
  const disabled = () =>
    (field?.disabled() ?? false) || (props.disabled ?? false);
  const name = () => field?.name() ?? props.name;
  const labelFn = (): Stringify => {
    const format = props.itemToStringLabel;
    return typeof format === "function"
      ? (item) => String(call(format, item) ?? "")
      : undefined;
  };
  const toLabel = (value: unknown) => stringifyAsLabel(value, labelFn());
  const toValue = (value: unknown) => {
    const format = props.itemToStringValue;
    return stringifyAsValue(
      value,
      typeof format === "function"
        ? (item) => String(call(format, item) ?? "")
        : undefined,
    );
  };
  const equal = (itemValue: unknown, value: unknown) => {
    const compare = props.isItemEqualToValue;
    return equalItems(itemValue, value, (a, b) =>
      typeof compare === "function"
        ? Boolean(call(compare, a, b))
        : Object.is(a, b),
    );
  };
  const modal = () => props.modal ?? true;
  // Set from the close request, applied once the popup finished closing.
  const closing: Closing = {
    hold: undefined,
    type: "mouse",
    hadFocus: false,
  };
  const finalFocus: { current: FinalFocus } = { current: undefined };

  const store = createPopupStore({
    get open() {
      return props.open;
    },
    get defaultOpen() {
      return props.defaultOpen;
    },
    onOpenChange: (open, base) => {
      let prevented = false;
      const details: SelectOpenChangeEventDetails = Object.assign(base, {
        preventUnmountOnClose: () => (prevented = true),
      });
      props.onOpenChange?.(open, details);
      if (open || details.isCanceled) return;
      const popup = store.popup();
      closing.type = interactionType(details.event);
      closing.hadFocus = Boolean(popup?.contains(document.activeElement));
      if (prevented && popup)
        closing.hold = popup.animate([], {
          duration: Number.POSITIVE_INFINITY,
        });
      if (!field) return;
      if (
        details.reason === "focus-out" ||
        details.reason === "outside-press"
      ) {
        field.setTouched(true);
        field.setFocused(false);
        if (field.validationMode() === "onBlur") field.validate();
      }
    },
    onOpenChangeComplete: (open) => {
      if (!open) {
        closing.hold = undefined;
        applyFinalFocus(finalFocus.current, closing, store.trigger());
      }
      props.onOpenChangeComplete?.(open);
    },
  });

  const [value, setValueRaw] = createControllable<
    unknown,
    SelectChangeEventReason
  >({
    value: () => props.value,
    defaultValue: () => props.defaultValue ?? (multiple() ? [] : null),
    onChange: (next, details) => call(props.onValueChange, next, details),
  });

  const hasSelectedValue = createMemo(() => {
    const current = value();
    if (current == null) return false;
    if (multiple() && Array.isArray(current)) return current.length > 0;
    return toValue(current) !== "";
  });

  const isSelected = (itemValue: unknown) => {
    const current = value();
    if (multiple())
      return (
        Array.isArray(current) &&
        current.some((selected) => equal(itemValue, selected))
      );
    return equal(itemValue, current);
  };

  const [labelId, setLabelId] = createSignal<string>();
  const [valueElement, setValueElement] = createSignal<HTMLElement>();
  const [list, setList] = createSignal<HTMLElement>();
  const [openMethod, setOpenMethod] = createSignal<OpenMethod>();
  const [fallback, setFallback] = createSignal(false);
  const [alignPreference, setAlignPreference] = createSignal(true);
  const [forceMount, setForceMount] = createSignal(false);
  // Not derived from `open`, so the aligned placement survives the exit animation.
  const aligned = createMemo(
    () => alignPreference() && openMethod() !== "touch" && !fallback(),
  );
  const [arrowUp, setArrowUp] = createSignal(false);
  const [arrowDown, setArrowDown] = createSignal(false);
  const [arrowCount, setArrowCount] = createSignal(0);
  const [input, setInput] = createSignal<HTMLInputElement>();
  const registry = new Map<Element, ItemRecord>();
  let initialValue: unknown;

  const options = () => {
    const root = store.positioner();
    return root
      ? [...root.querySelectorAll<HTMLElement>("[role=option]")].filter(
          (option) => registry.has(option),
        )
      : [];
  };

  const ctx: SelectContext = {
    store,
    field,
    id,
    listId: () => `${id()}-list`,
    value,
    // Field state follows in the same handler, an effect relaying it would tear the first frame.
    setValue: (next, details) => {
      if (!setValueRaw(next, details) || !field) return;
      const start = initialValue;
      field.setDirty(
        Array.isArray(next) && Array.isArray(start)
          ? next.length !== start.length ||
              next.some((item, index) => !equal(item, start[index]))
          : next !== start,
      );
      field.setFilled(
        next != null &&
          (Array.isArray(next) && multiple()
            ? next.length > 0
            : toValue(next) !== ""),
      );
      if (field.validationMode() === "onChange")
        queueMicrotask(() => field.validate());
    },
    hasSelectedValue,
    isSelected,
    equal,
    items: () => props.items,
    toLabel,
    labelFn,
    multiple,
    disabled,
    readOnly: () => props.readOnly ?? false,
    required: () => props.required ?? false,
    highlightItemOnHover: () => props.highlightItemOnHover ?? true,
    labelId,
    setLabelId: (next) => setLabelId(next),
    valueElement,
    setValueElement: (element) => setValueElement(element),
    list,
    setList: (element) => setList(element),
    openMethod,
    setOpenMethod: (method) => {
      setOpenMethod(method);
      setFallback(false);
    },
    openFocus: { current: "auto" },
    aligned,
    setAlignPreference: (preference) => setAlignPreference(preference),
    modal,
    forceMount,
    mountItems: () => setForceMount(true),
    finalFocus,
    alignment: { placed: false, maxed: false },
    setFallback: (next) => setFallback(next),
    side: () => (aligned() ? "none" : store.side()),
    registry,
    options,
    selectedOption: () =>
      options().find((option) => {
        const record = registry.get(option);
        return record !== undefined && isSelected(record.value());
      }),
    focusInitial: () => {
      const popup = store.popup();
      // Keys pressed before this frame already moved the highlight.
      if (
        popup?.contains(document.activeElement) &&
        popup !== document.activeElement
      )
        return;
      const all = options();
      let target = ctx.selectedOption();
      if (!target) {
        const focus = ctx.openFocus.current;
        if (focus === "last") target = all.at(-1);
        else if (
          focus === "first" ||
          openMethod() === "keyboard" ||
          (aligned() && ctx.highlightItemOnHover())
        )
          target = all[0];
      }
      (target ?? store.popup())?.focus({ preventScroll: true });
      if (target && !aligned()) target.scrollIntoView({ block: "nearest" });
    },
    selection: {
      allowSelectedMouseUp: false,
      allowUnselectedMouseUp: false,
      dragY: 0,
    },
    arrowUp,
    arrowDown,
    updateArrows: (scroller = list() ?? store.popup()) => {
      if (!scroller) return;
      const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      setArrowUp(scroller.scrollTop > 1);
      setArrowDown(scroller.scrollTop < max - 1);
    },
    handleScroll: (scroller) => {
      const positioner = store.positioner();
      const popup = store.popup();
      const alignment = ctx.alignment;
      if (
        aligned() &&
        alignment.placed &&
        !alignment.maxed &&
        positioner &&
        popup
      )
        alignment.maxed = growAligned(positioner, popup, scroller);
      ctx.updateArrows(scroller);
    },
    arrowCount,
    setArrowCount: (update) => setArrowCount(update),
  };

  createEffect(
    () => store.open(),
    (open) => {
      if (!open) {
        ctx.selection.allowSelectedMouseUp = false;
        ctx.selection.allowUnselectedMouseUp = false;
        ctx.selection.dragY = 0;
        setArrowUp(false);
        setArrowDown(false);
        return;
      }
      // Keeps the release of the opening press from selecting what opened under the pointer.
      const timer = setTimeout(() => {
        ctx.selection.allowSelectedMouseUp = true;
        ctx.selection.allowUnselectedMouseUp = true;
      }, 400);
      return () => clearTimeout(timer);
    },
  );

  // A touch opened popup keeps the page scrollable unless it spans the viewport, like iOS.
  createEffect(
    () =>
      store.open() && (modal() || aligned())
        ? { touch: openMethod() === "touch", positioner: store.positioner() }
        : null,
    (lock) => {
      if (!lock) return;
      if (!lock.touch) return lockScroll();
      let release: (() => void) | undefined;
      const frame = requestAnimationFrame(() => {
        const width = lock.positioner?.offsetWidth ?? 0;
        if (width && width >= document.documentElement.clientWidth - 20)
          release = lockScroll();
      });
      return () => {
        cancelAnimationFrame(frame);
        release?.();
      };
    },
  );

  if (field) {
    onSettled(() => {
      initialValue = value();
      field.setFilled(hasSelectedValue());
    });
    onSettled(() =>
      field.registerControl({
        element: input,
        value: () => {
          const current = value();
          return multiple() && Array.isArray(current)
            ? current.map(toValue)
            : toValue(current);
        },
      }),
    );
  }

  createEffect(
    () => props.actionsRef,
    (ref) => {
      if (!ref) return;
      ref.current = {
        unmount: () => {
          const hold = closing.hold;
          closing.hold = undefined;
          hold?.cancel();
          if (store.transitionStatus() !== "ending") return;
          for (const animation of store
            .popup()
            ?.getAnimations({ subtree: true }) ?? [])
            animation.finish();
        },
        close: () => {
          store.setOpen(false, eventDetails("imperative-action"));
        },
      };
    },
  );

  const hiddenValues = () => {
    const current = value();
    return multiple() && Array.isArray(current) && name() ? current : [];
  };

  const onAutofill = (event: Event) => {
    const target = event.currentTarget;
    if (
      event.defaultPrevented ||
      disabled() ||
      ctx.readOnly() ||
      multiple() ||
      !(target instanceof HTMLInputElement)
    )
      return;
    const typed = target.value.toLowerCase();
    setForceMount(true);
    flush();
    const records = options().flatMap((option) => registry.get(option) ?? []);
    const match =
      records.find(
        (record) =>
          toValue(record.value()).toLowerCase() === typed ||
          toLabel(record.value()).toLowerCase() === typed,
      ) ??
      records.find(
        (record) =>
          (record.label() ?? record.text()?.textContent ?? "")
            .trim()
            .toLowerCase() === typed,
      );
    if (match && match.value() != null)
      ctx.setValue(match.value(), eventDetails("none", event));
  };

  return (
    <SelectContext value={ctx}>
      {props.children}
      <input
        ref={(element) => {
          setInput(element);
          props.inputRef?.(element);
        }}
        id={name() == null || multiple() ? `${id()}-hidden-input` : undefined}
        form={props.form}
        name={multiple() ? undefined : name()}
        autocomplete={props.autoComplete}
        value={multiple() ? "" : toValue(value())}
        disabled={disabled()}
        required={ctx.required() && !(multiple() && hasSelectedValue())}
        readonly={ctx.readOnly()}
        style={name() ? VISUALLY_HIDDEN_INPUT : VISUALLY_HIDDEN}
        tabindex={-1}
        aria-hidden="true"
        onFocus={() => store.trigger()?.focus()}
        onChange={onAutofill}
      />
      <For each={hiddenValues()}>
        {(item) => (
          <input
            type="hidden"
            form={props.form}
            name={name()}
            value={toValue(item)}
            disabled={disabled()}
          />
        )}
      </For>
    </SelectContext>
  );
}

export namespace Root {
  export type Props<
    Value = unknown,
    Multiple extends boolean | undefined = false,
  > = RootProps<Value, Multiple>;
  export type State = Empty;
  export type Actions = SelectActions;
  export type ChangeEventReason = SelectChangeEventReason;
  export type ChangeEventDetails = SelectChangeEventDetails;
  export type OpenChangeEventDetails = SelectOpenChangeEventDetails;
}

// Label

export type LabelProps = Omit<Div, "id"> & BaseProps<FieldState>;

export function Label(props: LabelProps) {
  const ctx = useSelect("Label");
  const labelId = () => `${ctx.id()}-label`;
  createEffect(labelId, (next) => {
    ctx.setLabelId(next);
    return () => ctx.setLabelId(undefined);
  });
  return renderElement("div", props, {
    state: ctx.field?.state ?? NO_FIELD,
    attributes: ctx.field ? fieldAttributes : {},
    props: {
      get id() {
        return labelId();
      },
      onMouseDown: (event: MouseEvent) => {
        if (event.detail > 1) event.preventDefault();
      },
      onClick: () => ctx.store.trigger()?.focus(),
    },
  });
}

export namespace Label {
  export type Props = LabelProps;
  export type State = FieldState;
}

// Trigger

export type TriggerState = FieldState & {
  open: boolean;
  disabled: boolean;
  readOnly: boolean;
  value: unknown;
  popupSide: PopupSide | null;
  placeholder: boolean;
};
export type TriggerProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & { disabled?: boolean; nativeButton?: boolean };

export function Trigger(props: TriggerProps) {
  const ctx = useSelect("Trigger");
  const store = ctx.store;
  const field = ctx.field;
  const rest = omit(props, "disabled", "nativeButton", ...BUTTON_HANDLERS);
  const disabled = () => ctx.disabled() || (props.disabled ?? false);
  let pointerType = "";
  let typed = "";
  let typedAt = 0;

  const open = (
    method: OpenMethod,
    focus: SelectContext["openFocus"]["current"],
    event: Event,
  ) => {
    ctx.setOpenMethod(method);
    ctx.openFocus.current = focus;
    store.setOpen(true, eventDetails("trigger-press", event, store.trigger()));
  };
  const close = (event: Event) =>
    store.setOpen(false, eventDetails("trigger-press", event, store.trigger()));

  // Closed typeahead selects like a native select, without opening.
  const typeahead = (event: KeyboardEvent) => {
    const now = event.timeStamp;
    typed =
      now - typedAt > 500
        ? event.key.toLowerCase()
        : typed + event.key.toLowerCase();
    typedAt = now;
    if (typed === " ") return;
    event.preventDefault();
    ctx.mountItems();
    flush();
    const options = ctx
      .options()
      .flatMap((option) => ctx.registry.get(option) ?? [])
      .filter((record) => !record.disabled());
    const selected = options.findIndex((record) =>
      ctx.isSelected(record.value()),
    );
    const start = typed.length === 1 ? selected + 1 : Math.max(selected, 0);
    const match = [...options.slice(start), ...options.slice(0, start)].find(
      (record) =>
        (record.label() ?? record.text()?.textContent ?? "")
          .trim()
          .toLowerCase()
          .startsWith(typed),
    );
    if (match) ctx.setValue(match.value(), eventDetails("none", event));
  };

  const state: TriggerState = {
    get disabled() {
      return disabled();
    },
    get touched() {
      return field?.state.touched ?? false;
    },
    get dirty() {
      return field?.state.dirty ?? false;
    },
    get valid() {
      return field?.state.valid ?? null;
    },
    get filled() {
      return field?.state.filled ?? false;
    },
    get focused() {
      return field?.state.focused ?? false;
    },
    get open() {
      return store.open();
    },
    get readOnly() {
      return ctx.readOnly();
    },
    get value() {
      return ctx.value();
    },
    get popupSide() {
      return store.open() ? ctx.side() : null;
    },
    get placeholder() {
      return !ctx.hasSelectedValue();
    },
  };

  const triggerProps = merge(
    mergeProps(
      {
        get id() {
          return ctx.id();
        },
        "aria-haspopup": "listbox",
        get "aria-expanded"() {
          return store.open() ? "true" : "false";
        },
        get "aria-controls"() {
          return store.open() ? (ctx.list()?.id ?? ctx.listId()) : undefined;
        },
        get "aria-labelledby"() {
          return (
            [field?.labelId(), ctx.labelId()].filter(Boolean).join(" ") ||
            undefined
          );
        },
        get "aria-describedby"() {
          return field?.describedBy();
        },
        get "aria-invalid"() {
          return field?.invalid() ? "true" : undefined;
        },
        get "aria-readonly"() {
          return ctx.readOnly() ? "true" : undefined;
        },
        get "aria-required"() {
          return ctx.required() ? "true" : undefined;
        },
        ref: store.setTrigger,
        onPointerDown: (event: PointerEvent) => {
          pointerType = event.pointerType;
        },
        onMouseDown: (event: MouseEvent) => {
          if (event.button !== 0 || disabled() || pointerType === "touch")
            return;
          if (store.open()) {
            close(event);
            return;
          }
          open(pointerType === "pen" ? "pen" : "mouse", "auto", event);
          const trigger = event.currentTarget;
          if (!(trigger instanceof HTMLElement)) return;
          // Firefox can deliver the mouseup listener the same mousedown otherwise.
          setTimeout(() =>
            document.addEventListener(
              "mouseup",
              (up) => {
                const target = up.target;
                if (
                  target instanceof Node &&
                  (trigger.contains(target) ||
                    store.positioner()?.contains(target))
                )
                  return;
                const box = trigger.getBoundingClientRect();
                if (
                  up.clientX >= box.left &&
                  up.clientX <= box.right &&
                  up.clientY >= box.top &&
                  up.clientY <= box.bottom
                )
                  return;
                store.setOpen(false, eventDetails("cancel-open", up));
              },
              { once: true },
            ),
          );
        },
        onClick: (event: MouseEvent) => {
          if (disabled()) return;
          const keyboard = event.detail === 0;
          if (!keyboard && (pointerType === "mouse" || pointerType === "pen"))
            return;
          if (store.open()) close(event);
          else open(keyboard ? "keyboard" : "touch", "auto", event);
        },
        onKeyDown: (event: KeyboardEvent) => {
          if (disabled()) return;
          if (store.open() && event.key === "Tab") {
            store.setOpen(false, eventDetails("focus-out", event));
            return;
          }
          if (store.open()) {
            // Arrows pressed before focus reached the popup still move the highlight.
            const step =
              event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
            if (!step) return;
            event.preventDefault();
            ctx.focusInitial();
            const all = ctx.options();
            const index = all.findIndex(
              (item) => item === document.activeElement,
            );
            all[Math.min(Math.max(index + step, 0), all.length - 1)]?.focus();
            return;
          }
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            open("keyboard", event.key === "ArrowUp" ? "last" : "first", event);
            return;
          }
          if (
            event.key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey &&
            !ctx.readOnly() &&
            !ctx.multiple()
          )
            typeahead(event);
        },
        onFocus: () => {
          field?.setFocused(true);
          setTimeout(ctx.mountItems);
        },
        onBlur: (event: FocusEvent) => {
          const next = event.relatedTarget;
          if (next instanceof Node && store.positioner()?.contains(next))
            return;
          if (!field) return;
          field.setTouched(true);
          field.setFocused(false);
          if (field.validationMode() === "onBlur") field.validate();
        },
      },
      buttonProps({
        disabled,
        native: () => props.nativeButton ?? true,
        props,
      }),
    ),
    // Toolbar.Button render={<Select.Trigger />} must not overwrite the combobox role.
    {
      role: "combobox",
      get tabindex() {
        return disabled() ? -1 : 0;
      },
    },
  );
  return renderElement("button", rest, {
    state,
    attributes: {
      ...(field ? fieldAttributes : {}),
      "data-popup-open": (s: TriggerState) => s.open,
      "data-pressed": (s: TriggerState) => s.open,
      "data-disabled": (s: TriggerState) => s.disabled,
      "data-readonly": (s: TriggerState) => s.readOnly,
      "data-popup-side": (s: TriggerState) => s.popupSide ?? undefined,
      "data-placeholder": (s: TriggerState) => s.placeholder,
      "data-required": () => ctx.required(),
    },
    props: triggerProps,
  });
}

export namespace Trigger {
  export type Props = TriggerProps;
  export type State = TriggerState;
}

// Value

export type ValueState = { value: unknown; placeholder: boolean };
export type ValueProps = Omit<Span, "children"> &
  BaseProps<ValueState> & {
    children?: JSX.Element | Callback<unknown, JSX.Element>;
    placeholder?: JSX.Element;
  };

export function Value(props: ValueProps) {
  const ctx = useSelect("Value");
  const rest = omit(props, "children", "placeholder");
  const state: ValueState = {
    get value() {
      return ctx.value();
    },
    get placeholder() {
      return !ctx.hasSelectedValue();
    },
  };
  const content = (): JSX.Element => {
    const children = props.children;
    const value = ctx.value();
    if (typeof children === "function") return children(value);
    if (children != null) return children;
    if (
      !ctx.hasSelectedValue() &&
      props.placeholder != null &&
      !hasNullItemLabel(ctx.items())
    )
      return props.placeholder;
    if (Array.isArray(value))
      return resolveLabels(value, ctx.items(), ctx.labelFn());
    return resolveLabel(value, ctx.items(), ctx.labelFn());
  };
  return renderElement("span", rest, {
    state,
    attributes: { "data-placeholder": (s) => s.placeholder },
    props: {
      ref: ctx.setValueElement,
      get children() {
        return content();
      },
    },
  });
}

export namespace Value {
  export type Props = ValueProps;
  export type State = ValueState;
}

// Icon

export type IconState = { open: boolean };
export type IconProps = Span & BaseProps<IconState>;

export function Icon(props: IconProps) {
  const ctx = useSelect("Icon");
  const state: IconState = {
    get open() {
      return ctx.store.open();
    },
  };
  return renderElement("span", props, {
    state,
    attributes: { "data-popup-open": (s) => s.open },
    props: { "aria-hidden": "true", children: "▼" },
  });
}

export namespace Icon {
  export type Props = IconProps;
  export type State = IconState;
}

// Portal, Backdrop

export type PortalProps = Omit<CorePortalProps, "keepMounted">;

export function Portal(props: PortalProps) {
  const ctx = useSelect("Portal");
  return (
    <Show when={ctx.store.mounted() || ctx.forceMount()}>
      <PopupPortal {...props} />
    </Show>
  );
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = PortalState;
}

export type BackdropState = {
  open: boolean;
  transitionStatus: TransitionStatus;
};
export type BackdropProps = Div & BaseProps<PopupState>;

export function Backdrop(props: BackdropProps) {
  return renderBackdrop(useSelect("Backdrop").store, props);
}

export namespace Backdrop {
  export type Props = BackdropProps;
  export type State = BackdropState;
}

// Positioner

export type PositionerState = {
  open: boolean;
  side: PopupSide;
  align: Align;
  anchorHidden: boolean;
};
export type PositionerProps = Div &
  BaseProps<PositionerState> &
  PositionerOptions & {
    alignItemWithTrigger?: boolean;
    anchor?: unknown;
    collisionPadding?: number;
    collisionBoundary?: unknown;
    sticky?: boolean;
    arrowPadding?: number;
    disableAnchorTracking?: boolean;
  };

const ALIGNED_STYLE: JSX.CSSProperties = {
  position: "fixed",
  inset: "auto",
  margin: "0",
  padding: "0",
  border: "0",
  background: "transparent",
  color: "inherit",
  overflow: "visible",
};

export function Positioner(props: PositionerProps) {
  const ctx = useSelect("Positioner");
  const store = ctx.store;
  const rest = omit(
    props,
    "alignItemWithTrigger",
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
  createEffect(
    () => props.arrowPadding ?? 5,
    (padding) => {
      store.arrowPadding.current = padding;
    },
  );

  createEffect(
    () => props.alignItemWithTrigger ?? true,
    (preference) => {
      ctx.setAlignPreference(preference);
    },
  );

  createEffect(
    () => store.open(),
    (opened) => {
      ctx.alignment.placed = false;
      ctx.alignment.maxed = false;
      if (!opened) return;
      const frame = requestAnimationFrame(() => {
        const positioner = store.positioner();
        const popup = store.popup();
        const trigger = store.trigger();
        if (positioner && popup) clearAlignment(positioner, popup);
        if (positioner && popup && trigger && ctx.aligned()) {
          const text = ctx.selectedOption() ?? ctx.options()[0];
          const placed = alignWithTrigger({
            trigger,
            positioner,
            popup,
            scroller: ctx.list() ?? popup,
            value: ctx.valueElement(),
            text: text ? ctx.registry.get(text)?.text() : undefined,
          });
          ctx.alignment.placed = placed;
          if (!placed) {
            clearAlignment(positioner, popup);
            ctx.setFallback(true);
            requestAnimationFrame(() => {
              ctx.focusInitial();
              ctx.updateArrows();
            });
            return;
          }
        }
        ctx.focusInitial();
        ctx.updateArrows();
      });
      return () => cancelAnimationFrame(frame);
    },
  );

  const onResize = (event: UIEvent) =>
    store.setOpen(false, eventDetails("window-resize", event));
  createEffect(
    () => store.open() && ctx.aligned(),
    (on) => {
      if (!on) return;
      addEventListener("resize", onResize);
      return () => removeEventListener("resize", onResize);
    },
  );

  const state: PositionerState = {
    get open() {
      return store.open();
    },
    get side() {
      return ctx.side();
    },
    get align() {
      return store.align();
    },
    get anchorHidden() {
      return store.anchorHidden();
    },
  };
  const positioner = renderElement("div", rest, {
    state,
    attributes: {
      "data-anchor-hidden": (s) => s.anchorHidden,
      ...openAttributes<PositionerState>(),
      "data-side": (s) => s.side,
      "data-align": (s) => s.align,
    },
    props: {
      id: store.id,
      popover: "manual",
      role: "presentation",
      ref: store.setPositioner,
      get inert() {
        return !store.open();
      },
      get style() {
        return ctx.aligned()
          ? ALIGNED_STYLE
          : positionerStyle({
              side: props.side ?? "bottom",
              align: props.align ?? "center",
              sideOffset: props.sideOffset ?? 0,
              alignOffset: props.alignOffset ?? 0,
              collisionAvoidance: props.collisionAvoidance,
              positionMethod: props.positionMethod,
            });
      },
    },
  });
  return (
    <>
      {positioner}
      {/* After the positioner, so showing it never moves the open popover. */}
      <Show when={ctx.modal() && store.mounted()}>
        <div
          role="presentation"
          data-base-ui-inert=""
          inert={!store.open()}
          style={{
            position: "fixed",
            inset: "0",
            "user-select": "none",
            "-webkit-user-select": "none",
            "clip-path": store.open()
              ? cutoutClipPath(store.trigger())
              : undefined,
          }}
        />
      </Show>
    </>
  );
}

export namespace Positioner {
  export type Props = PositionerProps;
  export type State = PositionerState;
}

// Popup

export type SelectPopupState = {
  open: boolean;
  side: PopupSide;
  align: Align;
  transitionStatus: TransitionStatus;
};
export type PopupProps = Div &
  BaseProps<SelectPopupState> & { finalFocus?: FocusTarget };

export function Popup(props: PopupProps) {
  const ctx = useSelect("Popup");
  const store = ctx.store;
  const rest = omit(props, "finalFocus");
  const navigation = createListNavigation({
    items: ctx.options,
    orientation: () => "vertical",
    loop: () => false,
  });
  let typingUntil = 0;
  let hovered = false;
  createEffect(
    () => props.finalFocus,
    (target) => {
      ctx.finalFocus.current = target;
    },
  );
  const state: SelectPopupState = {
    get open() {
      return store.open();
    },
    get side() {
      return ctx.side();
    },
    get align() {
      return store.align();
    },
    get transitionStatus() {
      return store.transitionStatus();
    },
  };
  return renderElement("div", rest, {
    state,
    attributes: {
      ...openAttributes<SelectPopupState>(),
      ...transitionAttributes<SelectPopupState>(),
      "data-side": (s) => s.side,
      "data-align": (s) => s.align,
    },
    props: {
      get role() {
        return ctx.list() ? "presentation" : "listbox";
      },
      get id() {
        return ctx.list() ? undefined : ctx.listId();
      },
      get "aria-multiselectable"() {
        return !ctx.list() && ctx.multiple() ? "true" : undefined;
      },
      get "aria-readonly"() {
        return !ctx.list() && ctx.readOnly() ? "true" : undefined;
      },
      tabindex: -1,
      ref: store.setPopup,
      get style() {
        if (!ctx.aligned()) return undefined;
        return ctx.list() ? { height: "100%" } : LIST_STYLES;
      },
      onKeyDown: (event: KeyboardEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        if (event.key === "Tab") {
          store.setOpen(false, eventDetails("focus-out", event));
          // The default action then moves on from the trigger, like leaving a native select.
          store.trigger()?.focus({ preventScroll: true });
          return;
        }
        const option = target.closest("[role=option]");
        if (
          option instanceof HTMLElement &&
          (event.key === "Enter" ||
            (event.key === " " && event.timeStamp > typingUntil))
        ) {
          event.preventDefault();
          option.click();
          return;
        }
        if (event.key.length === 1 && event.key !== " ")
          typingUntil = event.timeStamp + 500;
        navigation.onKeyDown(event);
      },
      onPointerMove: () => {
        hovered = true;
      },
      onPointerLeave: (event: PointerEvent) => {
        const popup = store.popup();
        // Layout moving the popup away from a resting pointer is not a leave.
        if (!hovered) return;
        hovered = false;
        if (
          popup &&
          event.pointerType !== "touch" &&
          popup.contains(document.activeElement) &&
          popup !== document.activeElement
        )
          popup.focus({ preventScroll: true });
      },
      onScroll: (event: Event) => {
        if (!ctx.list() && event.currentTarget instanceof HTMLElement)
          ctx.handleScroll(event.currentTarget);
      },
    },
  });
}

export namespace Popup {
  export type Props = PopupProps;
  export type State = SelectPopupState;
}

// List

export type ListProps = Div & BaseProps<Empty>;

export function List(props: ListProps) {
  const ctx = useSelect("List");
  return renderElement("div", props, {
    state: {},
    props: {
      get id() {
        return ctx.listId();
      },
      role: "listbox",
      get "aria-multiselectable"() {
        return ctx.multiple() ? "true" : undefined;
      },
      get "aria-readonly"() {
        return ctx.readOnly() ? "true" : undefined;
      },
      ref: ctx.setList,
      get style() {
        const hideScrollbar =
          ctx.arrowCount() > 0 && ctx.openMethod() !== "touch"
            ? { "scrollbar-width": "none" }
            : {};
        return ctx.aligned()
          ? { ...LIST_STYLES, ...hideScrollbar }
          : hideScrollbar;
      },
      onScroll: (event: Event) => {
        if (event.currentTarget instanceof HTMLElement)
          ctx.handleScroll(event.currentTarget);
      },
    },
  });
}

export namespace List {
  export type Props = ListProps;
  export type State = Empty;
}

// Item

export type ItemState = {
  disabled: boolean;
  selected: boolean;
  highlighted: boolean;
};
export type ItemProps = Omit<Div, "id"> &
  BaseProps<ItemState> & {
    value?: unknown;
    disabled?: boolean;
    label?: string;
    nativeButton?: boolean;
  };

type ItemContext = {
  selected: () => boolean;
  setText: (element: HTMLElement) => void;
};

const ItemContext = createContext<ItemContext | null>(null);

function useItem(part: string): ItemContext {
  const item = useContext(ItemContext);
  if (!item)
    throw new Error(
      `Base UI: <Select.${part}> must be placed within <Select.Item>.`,
    );
  return item;
}

export function Item(props: ItemProps) {
  const ctx = useSelect("Item");
  const store = ctx.store;
  const rest = omit(props, "value", "disabled", "label", "nativeButton");
  const [text, setText] = createSignal<HTMLElement>();
  const [highlighted, setHighlighted] = createSignal(false);
  const itemValue = () => props.value ?? null;
  const disabled = () => ctx.disabled() || (props.disabled ?? false);
  const selected = () => ctx.isSelected(itemValue());
  const record: ItemRecord = {
    value: itemValue,
    disabled,
    label: () => props.label,
    text,
  };
  let element: HTMLElement | undefined;
  let pointerType = "mouse";
  let pressedHere = false;
  onCleanup(() => {
    if (element) ctx.registry.delete(element);
  });

  const commit = (event: Event) => {
    if (ctx.disabled() || ctx.readOnly()) return;
    const value = itemValue();
    if (ctx.multiple()) {
      const current = ctx.value();
      const list = Array.isArray(current) ? current : [];
      ctx.setValue(
        selected()
          ? list.filter((entry) => !ctx.equal(value, entry))
          : [...list, value],
        eventDetails("item-press", event),
      );
    } else {
      ctx.setValue(value, eventDetails("item-press", event));
      store.setOpen(false, eventDetails("item-press", event));
    }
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
    <ItemContext value={{ selected, setText: (node) => setText(node) }}>
      {renderElement("div", rest, {
        state,
        attributes: {
          "data-disabled": (s) => s.disabled,
          "data-selected": (s) => s.selected,
          "data-highlighted": (s) => s.highlighted,
        },
        props: {
          role: "option",
          ref: (node: HTMLElement) => {
            element = node;
            ctx.registry.set(node, record);
          },
          get "aria-selected"() {
            return selected() ? "true" : "false";
          },
          get "aria-disabled"() {
            return disabled() ? "true" : undefined;
          },
          get "data-label"() {
            return props.label;
          },
          get tabindex() {
            return highlighted() ? 0 : -1;
          },
          onFocus: () => setHighlighted(true),
          onBlur: () => setHighlighted(false),
          onPointerEnter: (event: PointerEvent) => {
            pointerType = event.pointerType;
          },
          onPointerDown: (event: PointerEvent) => {
            pointerType = event.pointerType;
            pressedHere = true;
            ctx.selection.dragY = 0;
          },
          onPointerMove: (event: PointerEvent) => {
            pointerType = event.pointerType;
            if (event.pointerType === "mouse" && event.buttons === 1) {
              ctx.selection.dragY += event.movementY;
              if (ctx.selection.dragY ** 2 >= 64)
                ctx.selection.allowUnselectedMouseUp = true;
            }
            const target = event.currentTarget;
            if (
              event.pointerType !== "touch" &&
              ctx.highlightItemOnHover() &&
              target instanceof HTMLElement &&
              document.activeElement !== target
            )
              target.focus({ preventScroll: true });
          },
          onMouseUp: (event: MouseEvent) => {
            ctx.selection.dragY = 0;
            if (disabled() || pointerType === "touch" || pressedHere) return;
            const allowed = selected()
              ? ctx.selection.allowSelectedMouseUp
              : ctx.selection.allowUnselectedMouseUp;
            if (!allowed) return;
            commit(event);
          },
          onClick: (event: MouseEvent) => {
            const fromPointer = pointerType !== "touch" && event.detail !== 0;
            const valid = !fromPointer || pressedHere;
            pressedHere = false;
            if (disabled() || !valid) return;
            commit(event);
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

// ItemText, ItemIndicator

export type ItemTextProps = Div & BaseProps<Empty>;

export function ItemText(props: ItemTextProps) {
  const item = useItem("ItemText");
  return renderElement("div", props, {
    state: {},
    props: { ref: item.setText },
  });
}

export namespace ItemText {
  export type Props = ItemTextProps;
  export type State = Empty;
}

export type ItemIndicatorState = {
  selected: boolean;
  transitionStatus: TransitionStatus;
};
export type ItemIndicatorProps = Span &
  BaseProps<ItemIndicatorState> & { keepMounted?: boolean };

export function ItemIndicator(props: ItemIndicatorProps) {
  const item = useItem("ItemIndicator");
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

// Group, GroupLabel, Separator

const GroupContext = createContext<{
  setLabelId: (id: string | undefined) => void;
} | null>(null);

export type GroupProps = Div & BaseProps<Empty>;

export function Group(props: GroupProps) {
  const [labelId, setLabelId] = createSignal<string>();
  return (
    <GroupContext value={{ setLabelId: (id) => setLabelId(id) }}>
      {renderElement("div", props, {
        state: {},
        props: {
          role: "group",
          get "aria-labelledby"() {
            return labelId();
          },
        },
      })}
    </GroupContext>
  );
}

export namespace Group {
  export type Props = GroupProps;
  export type State = Empty;
}

export type GroupLabelProps = Div & BaseProps<Empty>;

export function GroupLabel(props: GroupLabelProps) {
  const group = useContext(GroupContext);
  const generated = useId("select-group-label");
  const id = () => (typeof props.id === "string" ? props.id : generated);
  createEffect(id, (next) => {
    group?.setLabelId(next);
    return () => group?.setLabelId(undefined);
  });
  return renderElement("div", props, {
    state: {},
    props: {
      get id() {
        return id();
      },
      "aria-hidden": "true",
    },
  });
}

export namespace GroupLabel {
  export type Props = GroupLabelProps;
  export type State = Empty;
}

export type SeparatorState = { orientation: "horizontal" | "vertical" };
export type SeparatorProps = Div &
  BaseProps<SeparatorState> & { orientation?: "horizontal" | "vertical" };

export function Separator(props: SeparatorProps) {
  const rest = omit(props, "orientation");
  const state: SeparatorState = {
    get orientation() {
      return props.orientation ?? "horizontal";
    },
  };
  return renderElement("div", rest, {
    state,
    attributes: { "data-orientation": (s) => s.orientation },
    props: { role: "presentation" },
  });
}

export namespace Separator {
  export type Props = SeparatorProps;
  export type State = SeparatorState;
}

// Scroll arrows

export type ScrollArrowState = {
  direction: "up" | "down";
  visible: boolean;
  side: PopupSide;
  transitionStatus: TransitionStatus;
};
export type ScrollArrowProps = Div &
  BaseProps<ScrollArrowState> & { keepMounted?: boolean };

function targetScrollTop(
  items: HTMLElement[],
  up: boolean,
  scroller: HTMLElement,
  arrowHeight: number,
  max: number,
) {
  const top = scroller.scrollTop;
  if (up) {
    const first = items.findIndex(
      (item) => item.offsetTop >= top + arrowHeight - 1,
    );
    const target = items[Math.max(0, first - 1)];
    return first > 0 && target
      ? Math.min(Math.max(target.offsetTop - arrowHeight, 0), max)
      : 0;
  }
  const bottom = top + scroller.clientHeight - arrowHeight + 1;
  const after = items.findIndex(
    (item) => item.offsetTop + item.offsetHeight > bottom,
  );
  const target = after === -1 ? undefined : items[after];
  return target
    ? Math.min(
        Math.max(
          target.offsetTop +
            target.offsetHeight -
            scroller.clientHeight +
            arrowHeight,
          0,
        ),
        max,
      )
    : max;
}

function ScrollArrow(props: ScrollArrowProps, direction: "up" | "down") {
  const ctx = useSelect(
    direction === "up" ? "ScrollUpArrow" : "ScrollDownArrow",
  );
  const rest = omit(props, "keepMounted");
  const up = direction === "up";
  const visible = () =>
    (up ? ctx.arrowUp() : ctx.arrowDown()) && ctx.openMethod() !== "touch";
  let timer = 0;
  const [arrow, setArrow] = createSignal<HTMLElement>();
  const transition = createTransitionStatus(visible, arrow);
  onSettled(() => {
    ctx.setArrowCount((count) => count + 1);
    return () => {
      clearTimeout(timer);
      ctx.setArrowCount((count) => count - 1);
    };
  });
  const step = () => {
    const scroller = ctx.list() ?? ctx.store.popup();
    if (!scroller) return;
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    if (up ? scroller.scrollTop <= 0 : scroller.scrollTop >= max - 1) {
      timer = 0;
      ctx.updateArrows(scroller);
      return;
    }
    scroller.scrollTop = targetScrollTop(
      ctx.options(),
      up,
      scroller,
      arrow()?.offsetHeight ?? 0,
      max,
    );
    ctx.updateArrows(scroller);
    timer = window.setTimeout(step, 40);
  };
  const state: ScrollArrowState = {
    direction,
    get visible() {
      return visible();
    },
    get side() {
      return ctx.side();
    },
    get transitionStatus() {
      return transition.status();
    },
  };
  return (
    <Show when={props.keepMounted || transition.mounted()}>
      {renderElement("div", rest, {
        state,
        attributes: {
          "data-direction": (s) => s.direction,
          "data-visible": (s) => s.visible,
          "data-side": (s) => s.side,
          ...transitionAttributes<ScrollArrowState>(),
        },
        props: {
          "aria-hidden": "true",
          children: up ? "▲" : "▼",
          style: { position: "absolute" },
          ref: (node: HTMLElement) => setArrow(node),
          onMouseMove: (event: MouseEvent) => {
            if ((event.movementX === 0 && event.movementY === 0) || timer)
              return;
            ctx.store.popup()?.focus({ preventScroll: true });
            timer = window.setTimeout(step, 40);
          },
          onMouseLeave: () => {
            clearTimeout(timer);
            timer = 0;
          },
        },
      })}
    </Show>
  );
}

export function ScrollUpArrow(props: ScrollArrowProps) {
  return ScrollArrow(props, "up");
}

export namespace ScrollUpArrow {
  export type Props = ScrollArrowProps;
  export type State = ScrollArrowState;
}

export function ScrollDownArrow(props: ScrollArrowProps) {
  return ScrollArrow(props, "down");
}

export namespace ScrollDownArrow {
  export type Props = ScrollArrowProps;
  export type State = ScrollArrowState;
}

// Arrow

export type ArrowState = {
  open: boolean;
  side: PopupSide;
  align: Align;
  uncentered: boolean;
};
export type ArrowProps = Div & BaseProps<ArrowState>;

export function Arrow(props: ArrowProps) {
  const ctx = useSelect("Arrow");
  const store = ctx.store;
  const state: ArrowState = {
    get open() {
      return store.open();
    },
    get side() {
      return ctx.side();
    },
    get align() {
      return store.align();
    },
    get uncentered() {
      return store.arrowUncentered();
    },
  };
  return (
    <Show when={!ctx.aligned()}>
      {renderElement("div", props, {
        state,
        attributes: {
          "data-uncentered": (s) => s.uncentered,
          ...openAttributes<ArrowState>(),
          "data-side": (s) => s.side,
          "data-align": (s) => s.align,
        },
        props: {
          "aria-hidden": "true",
          ref: store.setArrow,
          get style() {
            return store.arrowStyle();
          },
        },
      })}
    </Show>
  );
}

export namespace Arrow {
  export type Props = ArrowProps;
  export type State = ArrowState;
}
