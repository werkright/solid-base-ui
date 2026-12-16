import { Portal, isServer, type JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createEffect,
  createSignal,
  flush,
  omit,
  onCleanup,
  onSettled,
  useContext,
} from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { resolveChildren } from "../internals/children";
import { fieldAttributes, useField, type FieldState } from "../internals/field";
import {
  formatNumber,
  visuallyHidden,
  visuallyHiddenInput,
} from "../internals/number";
import { renderElement, type BaseProps } from "../internals/render";
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";
import {
  ANY_MINUS_DETECT_RE,
  ANY_MINUS_RE,
  ANY_PLUS_DETECT_RE,
  ANY_PLUS_RE,
  BASE_NON_NUMERIC_SYMBOLS,
  FORMAT_CONTROL_DETECT_RE,
  MINUS_SIGNS,
  PERCENTAGES,
  PERMILLE,
  PLUS_SIGNS,
  SPACE_SEPARATOR_RE,
  getFormatParts,
  getNumberLocaleDetails,
  hasRoundingOptions,
  isNumeralChar,
  parseNumber,
  removeFloatingPointErrors,
  toValidatedNumber,
} from "./parse";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Span = Omit<JSX.HTMLAttributes<HTMLSpanElement>, "class" | "style">;
type Direction = -1 | 1;

type ChangeReason =
  | "input-change"
  | "input-clear"
  | "input-blur"
  | "input-paste"
  | "keyboard"
  | "increment-press"
  | "decrement-press"
  | "wheel"
  | "scrub"
  | "none";
type CommitReason = Exclude<ChangeReason, "input-change" | "input-paste">;
type ChangeDetails = BaseChangeEventDetails<ChangeReason> & {
  direction?: Direction;
};
type CommitDetails = BaseChangeEventDetails<CommitReason>;
type StepReason =
  | "increment-press"
  | "decrement-press"
  | "wheel"
  | "scrub"
  | "keyboard";

type NumberFieldRootState = FieldState & {
  value: number | null;
  inputValue: string;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  scrubbing: boolean;
};

const attributes = (state: NumberFieldRootState) => ({
  ...Object.fromEntries(
    Object.entries(fieldAttributes).map(([name, read]) => [name, read(state)]),
  ),
  "data-scrubbing": state.scrubbing,
  "data-readonly": state.readOnly,
  "data-required": state.required,
});

type NumberFieldContext = {
  state: NumberFieldRootState;
  id: () => string;
  min: () => number | undefined;
  max: () => number | undefined;
  minOrDefault: () => number;
  maxOrDefault: () => number;
  locale: () => Intl.LocalesArgument | undefined;
  format: () => Intl.NumberFormatOptions | undefined;
  inputMode: () => "numeric" | "decimal" | "text";
  sync: {
    allowInput: boolean;
    lastChanged: number | null;
    pendingCommit: boolean;
  };
  setInputValue: (text: string) => void;
  setValue: (value: number | null, details: ChangeDetails) => boolean;
  increment: (
    amount: number,
    options: {
      direction: Direction;
      event?: Event;
      reason: StepReason;
      current?: number | null;
    },
  ) => boolean;
  stepAmount: (event?: { altKey?: boolean; shiftKey?: boolean }) => number;
  allowedKeys: () => Set<string>;
  commit: (value: number | null, details: CommitDetails) => void;
  input: () => HTMLInputElement | undefined;
  setInput: (element: HTMLInputElement) => void;
  focusInput: () => void;
  setScrubbing: (scrubbing: boolean) => void;
  field: ReturnType<typeof useField>;
};

const NumberFieldContext = createContext<NumberFieldContext | null>(null);

function useNumberField(part: string): NumberFieldContext {
  const context = useContext(NumberFieldContext);
  if (!context)
    throw new Error(
      `Base UI: NumberFieldRootContext is missing. NumberField parts must be placed within <NumberField.Root>. (${part})`,
    );
  return context;
}

const directed = (
  reason: ChangeReason,
  event: Event | undefined,
  direction?: Direction,
) =>
  Object.assign(
    eventDetails<ChangeReason>(reason, event),
    direction ? { direction } : {},
  );

// Root

type NumberFieldChangeReason = ChangeReason;
type NumberFieldChangeDetails = ChangeDetails;
type NumberFieldCommitReason = CommitReason;
type NumberFieldCommitDetails = CommitDetails;

export type NumberFieldRootProps = Omit<Div, "onChange" | "defaultValue"> &
  BaseProps<NumberFieldRootState> & {
    id?: string;
    min?: number;
    max?: number;
    allowOutOfRange?: boolean;
    smallStep?: number;
    step?: number | "any";
    largeStep?: number;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    name?: string;
    form?: string;
    value?: number | null;
    defaultValue?: number;
    allowWheelScrub?: boolean;
    snapOnStep?: boolean;
    format?: Intl.NumberFormatOptions;
    locale?: Intl.LocalesArgument;
    onValueChange?: (value: number | null, details: ChangeDetails) => void;
    onValueCommitted?: (value: number | null, details: CommitDetails) => void;
    inputRef?: (element: HTMLInputElement) => void;
  };

export function Root(props: NumberFieldRootProps) {
  const field = useField();
  const rest = omit(
    props,
    "id",
    "min",
    "max",
    "allowOutOfRange",
    "smallStep",
    "step",
    "largeStep",
    "required",
    "disabled",
    "readOnly",
    "name",
    "form",
    "value",
    "defaultValue",
    "allowWheelScrub",
    "snapOnStep",
    "format",
    "locale",
    "onValueChange",
    "onValueCommitted",
    "inputRef",
    "children",
  );
  const fallbackId = useId("number-field");
  const disabled = () =>
    (field?.disabled() ?? false) || (props.disabled ?? false);
  const readOnly = () => props.readOnly ?? false;
  const step = () =>
    props.step === "any" || props.step === undefined ? 1 : props.step;
  const minOrDefault = () => props.min ?? Number.MIN_SAFE_INTEGER;
  const maxOrDefault = () => props.max ?? Number.MAX_SAFE_INTEGER;
  const [value, setStored] = createControllable<number | null, ChangeReason>({
    value: () => props.value,
    defaultValue: () => props.defaultValue ?? null,
  });
  const sync: NumberFieldContext["sync"] = {
    allowInput: true,
    lastChanged: null,
    pendingCommit: false,
  };
  // Follows the value while the text is in sync, keeps the typed text otherwise.
  const [inputValue, setInputValue] = createSignal<string>((previous) => {
    const next = formatNumber(value(), props.locale, props.format);
    return sync.allowInput || previous === undefined ? next : previous;
  });
  const [scrubbing, setScrubbing] = createSignal(false);
  const [input, setInput] = createSignal<HTMLInputElement>();
  const [initial, setInitial] = createSignal<number | null>(null);

  const state: NumberFieldRootState = {
    get disabled() {
      return disabled();
    },
    get readOnly() {
      return readOnly();
    },
    get required() {
      return props.required ?? false;
    },
    get value() {
      return value();
    },
    get inputValue() {
      return inputValue();
    },
    get scrubbing() {
      return scrubbing();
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
      return value() !== null;
    },
    get focused() {
      return field?.state.focused ?? false;
    },
  };

  const stepAmount = (event?: { altKey?: boolean; shiftKey?: boolean }) =>
    event?.altKey
      ? (props.smallStep ?? 0.1)
      : event?.shiftKey
        ? (props.largeStep ?? 10)
        : step();

  const context: NumberFieldContext = {
    state,
    id: () => field?.controlId() ?? props.id ?? fallbackId,
    min: () => props.min,
    max: () => props.max,
    minOrDefault,
    maxOrDefault,
    locale: () => props.locale,
    format: () => props.format,
    inputMode: () => "numeric",
    sync,
    setInputValue,
    setValue: (raw, details) => {
      const event = details.event;
      const alt =
        event instanceof MouseEvent || event instanceof KeyboardEvent
          ? event.altKey
          : false;
      const shift =
        event instanceof MouseEvent || event instanceof KeyboardEvent
          ? event.shiftKey
          : false;
      const typed =
        details.reason.startsWith("input-") || details.reason === "none";
      const current = value();
      const validated = toValidatedNumber(raw, {
        step: details.direction
          ? stepAmount({ altKey: alt, shiftKey: shift }) * details.direction
          : undefined,
        min: minOrDefault(),
        max: maxOrDefault(),
        minOrZero: props.min ?? 0,
        format: props.format,
        snapOnStep: props.snapOnStep ?? false,
        small: alt,
        clamp: !(props.allowOutOfRange ?? false) || !typed,
      });
      const fire =
        validated !== current ||
        (typed && (raw !== current || !sync.allowInput));
      if (fire) {
        props.onValueChange?.(validated, details);
        if (details.isCanceled) return false;
        setStored(validated, details);
        field?.setDirty(validated !== initial());
        sync.pendingCommit = true;
      }
      sync.lastChanged = validated;
      if (sync.allowInput)
        setInputValue(formatNumber(validated, props.locale, props.format));
      flush();
      return fire;
    },
    increment: (amount, options) => {
      const previous = options.current == null ? value() : options.current;
      if (typeof previous !== "number")
        return context.setValue(0, directed(options.reason, options.event));
      return context.setValue(
        previous + amount * options.direction,
        directed(options.reason, options.event, options.direction),
      );
    },
    stepAmount,
    allowedKeys: () => {
      const format = props.format;
      const parts = getFormatParts(props.locale, format);
      const keys = new Set<string>(BASE_NON_NUMERIC_SYMBOLS);
      keys.add(
        parts.find((part) => part.type === "decimal")?.value ??
          getNumberLocaleDetails(props.locale, format).decimal,
      );
      for (const part of parts) {
        if (
          ["integer", "fraction", "exponentInteger", "compact"].includes(
            part.type,
          )
        )
          continue;
        for (const char of part.value) keys.add(char);
        if (SPACE_SEPARATOR_RE.test(part.value)) keys.add(" ");
      }
      const style = format?.style;
      if (
        style === "percent" ||
        (style === "unit" && format?.unit === "percent")
      )
        for (const char of PERCENTAGES) keys.add(char);
      if (
        style === "percent" ||
        (style === "unit" && format?.unit === "permille")
      )
        for (const char of PERMILLE) keys.add(char);
      for (const char of PLUS_SIGNS) keys.add(char);
      if (minOrDefault() < 0 || props.allowOutOfRange)
        for (const char of MINUS_SIGNS) keys.add(char);
      return keys;
    },
    commit: (next, details) => {
      sync.pendingCommit = false;
      props.onValueCommitted?.(next, details);
    },
    input,
    setInput,
    focusInput: () => {
      const element = input();
      if (!element) return;
      element.setSelectionRange(element.value.length, element.value.length);
      element.focus();
    },
    setScrubbing,
    field,
  };

  onSettled(() => {
    setInitial(value());
    if (!field) return;
    return field.registerControl({ element: input, value });
  });
  if (field)
    createEffect(
      () => value() !== null,
      (filled) => {
        field.setFilled(filled);
      },
    );

  createEffect(
    () => {
      const element = input();
      return element && !disabled() && !readOnly() && props.allowWheelScrub
        ? element
        : undefined;
    },
    (element) => {
      if (!element) return;
      const onWheel = (event: WheelEvent) => {
        if (event.ctrlKey || document.activeElement !== element) return;
        const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
        const delta =
          event.shiftKey && horizontal ? event.deltaX : event.deltaY;
        if (delta === 0 || (!event.shiftKey && horizontal)) return;
        event.preventDefault();
        sync.allowInput = true;
        const changed = context.increment(stepAmount(event), {
          direction: delta > 0 ? -1 : 1,
          event,
          reason: "wheel",
        });
        if (changed)
          context.commit(sync.lastChanged, eventDetails("wheel", event));
      };
      element.addEventListener("wheel", onWheel, { passive: false });
      return () => element.removeEventListener("wheel", onWheel);
    },
  );

  const Element = () => {
    const content = resolveChildren(props);
    return renderElement("div", rest, {
      state,
      attributes,
      props: {
        get children() {
          return content();
        },
      },
    });
  };

  return (
    <NumberFieldContext value={context}>
      <Element />
      <input
        ref={props.inputRef}
        type="number"
        aria-hidden="true"
        tabindex={-1}
        form={props.form}
        name={field?.name() ?? props.name}
        value={value() ?? ""}
        min={props.min}
        max={props.max}
        step={props.step}
        disabled={disabled()}
        readonly={readOnly()}
        required={props.required}
        style={
          (field?.name() ?? props.name) ? visuallyHiddenInput : visuallyHidden
        }
        onFocus={() => context.focusInput()}
        onChange={(event) => {
          if (event.defaultPrevented || disabled() || readOnly()) return;
          const next = event.currentTarget.valueAsNumber;
          context.setValue(
            Number.isNaN(next) ? null : next,
            directed("none", event),
          );
          if (field?.validationMode() === "onChange") field.validate();
        }}
      />
    </NumberFieldContext>
  );
}

export namespace Root {
  export type Props = NumberFieldRootProps;
  export type State = NumberFieldRootState;
  export type ChangeEventReason = NumberFieldChangeReason;
  export type ChangeEventDetails = NumberFieldChangeDetails;
  export type CommitEventReason = NumberFieldCommitReason;
  export type CommitEventDetails = NumberFieldCommitDetails;
}

// Group

export type NumberFieldGroupProps = Div & BaseProps<NumberFieldRootState>;

export function Group(props: NumberFieldGroupProps) {
  const numberField = useNumberField("Group");
  const content = resolveChildren(props);
  return renderElement("div", omit(props, "children"), {
    state: numberField.state,
    attributes,
    props: {
      role: "group",
      get children() {
        return content();
      },
    },
  });
}

export namespace Group {
  export type Props = NumberFieldGroupProps;
  export type State = NumberFieldRootState;
}

// Input

export type NumberFieldInputProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "class" | "style"
> &
  BaseProps<NumberFieldRootState>;

const NAVIGATE_KEYS = new Set([
  "Backspace",
  "Delete",
  "ArrowLeft",
  "ArrowRight",
  "Tab",
  "Enter",
  "Escape",
]);

export function Input(props: NumberFieldInputProps) {
  const numberField = useNumberField("Input");
  const { state, sync, field } = numberField;
  let pendingCaret: number | null = null;
  const locale = numberField.locale;
  const format = numberField.format;

  createEffect(
    () => state.value,
    () => {
      if (pendingCaret == null) return;
      const caret = pendingCaret;
      pendingCaret = null;
      numberField.input()?.setSelectionRange(caret, caret);
    },
  );

  return renderElement("input", props, {
    state,
    attributes,
    props: {
      ref: numberField.setInput,
      type: "text",
      autocomplete: "off",
      autocorrect: "off",
      spellcheck: false,
      "aria-roledescription": "Number field",
      get id() {
        return numberField.id();
      },
      get required() {
        return state.required;
      },
      get disabled() {
        return state.disabled;
      },
      get readOnly() {
        return state.readOnly;
      },
      get inputmode() {
        return numberField.inputMode();
      },
      get value() {
        return state.inputValue;
      },
      get "aria-invalid"() {
        return !state.disabled && field?.invalid() ? "true" : undefined;
      },
      get "aria-labelledby"() {
        return field?.labelId();
      },
      get "aria-describedby"() {
        return field?.describedBy();
      },
      onFocus: (event: FocusEvent) => {
        if (event.defaultPrevented || state.disabled) return;
        field?.setFocused(true);
      },
      onBlur: (event: FocusEvent) => {
        if (event.defaultPrevented || state.disabled) return;
        field?.setTouched(true);
        field?.setFocused(false);
        if (state.readOnly) return;
        const manual = !sync.allowInput;
        const pending = sync.pendingCommit;
        sync.allowInput = true;
        const text = state.inputValue;
        const value = state.value;
        const validateOnBlur = () => {
          if (field?.validationMode() === "onBlur") field.validate();
        };
        if (text.trim() === "") {
          const details = directed("input-clear", event);
          numberField.setValue(null, details);
          if (details.isCanceled) return;
          validateOnBlur();
          if (manual || pending || value !== null)
            numberField.commit(null, eventDetails("input-clear", event));
          return;
        }
        const parsed = parseNumber(text, locale(), format());
        if (parsed === null) return;
        const rounding = hasRoundingOptions(format());
        const committed =
          !manual && !rounding
            ? value
            : rounding
              ? removeFloatingPointErrors(parsed, format())
              : parsed;
        let final = committed;
        if (value !== committed) {
          const details = directed("input-blur", event);
          numberField.setValue(committed, details);
          if (details.isCanceled) return;
          final = sync.lastChanged;
        }
        validateOnBlur();
        if (manual || value !== committed || pending)
          numberField.commit(final, eventDetails("input-blur", event));
        const canonical = formatNumber(final, locale(), format());
        if (state.inputValue !== canonical)
          numberField.setInputValue(canonical);
      },
      onInput: (event: InputEvent) => {
        const element = event.currentTarget;
        if (event.defaultPrevented || !(element instanceof HTMLInputElement))
          return;
        sync.allowInput = false;
        const text = element.value;
        if (text.trim() === "") {
          numberField.setInputValue(text);
          numberField.setValue(null, directed("input-clear", event));
          if (field?.validationMode() === "onChange") field.validate();
          return;
        }
        const allowed = numberField.allowedKeys();
        const valid = Array.from(text).every(
          (char) =>
            isNumeralChar(char) ||
            ANY_MINUS_DETECT_RE.test(char) ||
            allowed.has(char) ||
            FORMAT_CONTROL_DETECT_RE.test(char),
        );
        if (!valid) {
          element.value = state.inputValue;
          return;
        }
        const parsed = parseNumber(text, locale(), format());
        numberField.setInputValue(text);
        if (parsed !== null)
          numberField.setValue(parsed, directed("input-change", event));
        if (field?.validationMode() === "onChange") field.validate();
      },
      onKeyDown: (event: KeyboardEvent) => {
        const element = event.currentTarget;
        if (
          event.defaultPrevented ||
          state.readOnly ||
          state.disabled ||
          !(element instanceof HTMLInputElement)
        )
          return;
        const manual = !sync.allowInput;
        const allowed = numberField.allowedKeys();
        let allowedKey = allowed.has(event.key);
        const text = state.inputValue;
        const { decimal, currency, percentSign } = getNumberLocaleDetails(
          locale(),
          format(),
        );
        const start = element.selectionStart;
        const end = element.selectionEnd;
        const allSelected = start === 0 && end === text.length;
        const selected = (index: number) =>
          start != null && end != null && index >= start && index < end;
        for (const [detect, global] of [
          [ANY_MINUS_DETECT_RE, ANY_MINUS_RE],
          [ANY_PLUS_DETECT_RE, ANY_PLUS_RE],
        ] as const) {
          if (
            detect.test(event.key) &&
            Array.from(allowed).some((key) => detect.test(key))
          ) {
            const existing = text.search(global);
            allowedKey =
              !(
                ANY_MINUS_DETECT_RE.test(text) || ANY_PLUS_DETECT_RE.test(text)
              ) ||
              allSelected ||
              (existing !== -1 && selected(existing));
          }
        }
        for (const symbol of [decimal, currency, percentSign])
          if (event.key === symbol) {
            const index = text.indexOf(symbol);
            allowedKey = index === -1 || allSelected || selected(index);
          }
        const stepKey = event.key === "ArrowUp" || event.key === "ArrowDown";
        if (
          event.isComposing ||
          event.keyCode === 229 ||
          (event.altKey && !stepKey) ||
          event.ctrlKey ||
          event.metaKey ||
          allowedKey ||
          isNumeralChar(event.key) ||
          NAVIGATE_KEYS.has(event.key)
        )
          return;
        const min = numberField.min();
        const max = numberField.max();
        const boundary =
          event.key === "Home" && min != null
            ? min
            : event.key === "End" && max != null
              ? max
              : null;
        if (event.key.length > 1 && !stepKey && boundary === null) return;
        const current = manual ? parseNumber(text, locale(), format()) : null;
        event.preventDefault();
        event.stopPropagation();
        let changed = false;
        if (stepKey || boundary !== null) sync.allowInput = true;
        if (stepKey) {
          if (!manual) sync.lastChanged = state.value;
          changed = numberField.increment(numberField.stepAmount(event), {
            direction: event.key === "ArrowUp" ? 1 : -1,
            current,
            event,
            reason: "keyboard",
          });
        } else if (boundary !== null)
          changed = numberField.setValue(boundary, directed("keyboard", event));
        if (changed)
          numberField.commit(sync.lastChanged, eventDetails("keyboard", event));
      },
      onPaste: (event: ClipboardEvent) => {
        const element = event.currentTarget;
        if (
          event.defaultPrevented ||
          state.readOnly ||
          state.disabled ||
          !(element instanceof HTMLInputElement)
        )
          return;
        const pasted = event.clipboardData?.getData("text/plain") ?? "";
        event.preventDefault();
        const text = state.inputValue;
        const start = element.selectionStart ?? text.length;
        const end = element.selectionEnd ?? text.length;
        const next = text.slice(0, start) + pasted + text.slice(end);
        const parsed = parseNumber(next, locale(), format());
        if (parsed === null) return;
        sync.allowInput = false;
        pendingCaret = start + pasted.length;
        numberField.setValue(parsed, directed("input-paste", event));
        numberField.setInputValue(next);
        element.value = next;
        element.setSelectionRange(pendingCaret, pendingCaret);
      },
    },
  });
}

export namespace Input {
  export type Props = NumberFieldInputProps;
  export type State = NumberFieldRootState;
}

// Increment, Decrement

export type NumberFieldButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<NumberFieldRootState> & {
    disabled?: boolean;
    nativeButton?: boolean;
  };

const isTouchLike = (type: string) => type === "touch" || type === "pen";

function stepper(props: NumberFieldButtonProps, increment: boolean) {
  const numberField = useNumberField(increment ? "Increment" : "Decrement");
  const { state, sync } = numberField;
  const content = resolveChildren(props);
  const rest = omit(
    props,
    "disabled",
    "nativeButton",
    "children",
    ...BUTTON_HANDLERS,
  );
  const reason = increment ? "increment-press" : "decrement-press";
  const direction: Direction = increment ? 1 : -1;
  const disabled = () => {
    const value = state.value;
    const boundary =
      value != null &&
      (increment
        ? value >= numberField.maxOrDefault()
        : value <= numberField.minOrDefault());
    return (props.disabled ?? false) || state.disabled || boundary;
  };
  const blocked = () => disabled() || state.readOnly;
  const buttonState: NumberFieldRootState = Object.create(state, {
    disabled: { get: disabled, enumerable: true },
  });

  let startTimer = 0;
  let tickTimer = 0;
  let pressed = false;
  let pointerType = "";
  let ignoreClick = false;
  let releaseListener: (() => void) | undefined;
  const stopAuto = () => {
    clearTimeout(startTimer);
    clearInterval(tickTimer);
  };
  const tick = (event?: Event) =>
    numberField.increment(
      numberField.stepAmount(event instanceof MouseEvent ? event : undefined),
      { direction, event, reason },
    );
  const startAuto = (event: Event) => {
    stopAuto();
    releaseListener?.();
    const onRelease = (up: PointerEvent) => {
      pressed = false;
      stopAuto();
      releaseListener = undefined;
      numberField.commit(
        sync.lastChanged ?? state.value,
        eventDetails(reason, up),
      );
    };
    window.addEventListener("pointerup", onRelease, { once: true });
    releaseListener = () => window.removeEventListener("pointerup", onRelease);
    if (!tick(event)) {
      stopAuto();
      return;
    }
    startTimer = window.setTimeout(() => {
      tickTimer = window.setInterval(() => {
        if (!tick(event)) stopAuto();
      }, 60);
    }, 400);
  };
  onCleanup(() => {
    stopAuto();
    releaseListener?.();
  });
  createEffect(blocked, (isBlocked) => {
    if (isBlocked) {
      pressed = false;
      stopAuto();
    }
  });

  const commitTyped = (event: Event) => {
    const typed = !sync.allowInput;
    sync.allowInput = true;
    if (!typed) {
      sync.lastChanged = state.value;
      return;
    }
    const parsed = parseNumber(
      state.inputValue,
      numberField.locale(),
      numberField.format(),
    );
    if (parsed !== null) numberField.setValue(parsed, directed(reason, event));
  };

  const button = buttonProps({
    disabled: blocked,
    focusableWhenDisabled: () => true,
    native: () => props.nativeButton ?? true,
    props,
  });

  return renderElement("button", rest, {
    state: buttonState,
    attributes,
    props: {
      get type() {
        return button.type;
      },
      get role() {
        return button.role;
      },
      get disabled() {
        return button.disabled;
      },
      get "aria-disabled"() {
        return button["aria-disabled"];
      },
      onMouseDown: button.onMouseDown,
      onKeyDown: button.onKeyDown,
      onKeyUp: button.onKeyUp,
      tabindex: -1,
      get "aria-label"() {
        return increment ? "Increase" : "Decrease";
      },
      get "aria-controls"() {
        return numberField.id();
      },
      style: { "user-select": "none", "-webkit-user-select": "none" },
      get children() {
        return content();
      },
      onClick: (event: MouseEvent) => {
        button.onClick(event);
        if (event.defaultPrevented || blocked()) return;
        const skip = isTouchLike(pointerType)
          ? ignoreClick
          : event.detail !== 0;
        if (skip) return;
        commitTyped(event);
        const previous = state.value;
        numberField.increment(numberField.stepAmount(event), {
          direction,
          event,
          reason,
        });
        const committed = sync.lastChanged ?? state.value;
        if (committed !== previous)
          numberField.commit(committed, eventDetails(reason, event));
      },
      onPointerDown: (event: PointerEvent) => {
        button.onPointerDown(event);
        if (event.button || blocked()) return;
        commitTyped(event);
        sync.lastChanged = null;
        if (!isTouchLike(event.pointerType)) numberField.focusInput();
        pointerType = event.pointerType;
        ignoreClick = false;
        pressed = true;
        if (!isTouchLike(event.pointerType)) {
          event.preventDefault();
          startAuto(event);
        } else
          startTimer = window.setTimeout(() => {
            if (!pressed) return;
            startAuto(event);
            ignoreClick = true;
          }, 50);
      },
      onPointerUp: (event: PointerEvent) => {
        if (isTouchLike(event.pointerType)) pressed = false;
      },
      onMouseEnter: (event: MouseEvent) => {
        if (
          event.defaultPrevented ||
          blocked() ||
          !pressed ||
          isTouchLike(pointerType)
        )
          return;
        startAuto(event);
      },
      onMouseLeave: () => stopAuto(),
      onMouseUp: () => stopAuto(),
    },
  });
}

export function Increment(props: NumberFieldButtonProps) {
  return stepper(props, true);
}

export namespace Increment {
  export type Props = NumberFieldButtonProps;
  export type State = NumberFieldRootState;
}

export function Decrement(props: NumberFieldButtonProps) {
  return stepper(props, false);
}

export namespace Decrement {
  export type Props = NumberFieldButtonProps;
  export type State = NumberFieldRootState;
}

// ScrubArea, ScrubAreaCursor

type ScrubContext = {
  scrubbing: () => boolean;
  locked: () => boolean;
  setCursor: (element: HTMLElement) => void;
};

const ScrubContext = createContext<ScrubContext | null>(null);

export type NumberFieldScrubAreaProps = Span &
  BaseProps<NumberFieldRootState> & {
    direction?: "horizontal" | "vertical";
    pixelSensitivity?: number;
    teleportDistance?: number;
  };

export function ScrubArea(props: NumberFieldScrubAreaProps) {
  const numberField = useNumberField("ScrubArea");
  const { state, sync } = numberField;
  const rest = omit(
    props,
    "direction",
    "pixelSensitivity",
    "teleportDistance",
    "children",
  );
  const [scrubbing, setScrubbing] = createSignal(false);
  const [locked, setLocked] = createSignal(false);
  let area: HTMLElement | undefined;
  let cursor: HTMLElement | undefined;
  let active = false;
  let moved = false;
  let downTarget: EventTarget | null = null;
  let nativeClick = false;
  let coords = { x: 0, y: 0 };
  let delta = 0;

  const place = (x: number, y: number) => {
    if (!cursor) return;
    const scale = window.visualViewport?.scale ?? 1;
    cursor.style.transform = `translate3d(${x}px,${y}px,0) scale(${1 / scale})`;
  };
  const bounds = () => {
    const teleport = props.teleportDistance;
    if (teleport != null && area) {
      const rect = area.getBoundingClientRect();
      return {
        left: rect.left - teleport / 2,
        top: rect.top - teleport / 2,
        right: rect.right + teleport / 2,
        bottom: rect.bottom + teleport / 2,
      };
    }
    const viewport = window.visualViewport;
    return viewport
      ? {
          left: viewport.offsetLeft,
          top: viewport.offsetTop,
          right: viewport.offsetLeft + viewport.width,
          bottom: viewport.offsetTop + viewport.height,
        }
      : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  };
  const wrap = (value: number, half: number, low: number, high: number) =>
    value + half < low ? high - half : value + half > high ? low - half : value;

  const onMove = (event: PointerEvent) => {
    if (!active) return;
    event.preventDefault();
    if (cursor) {
      const rect = bounds();
      coords = {
        x: wrap(
          Math.round(coords.x + event.movementX),
          cursor.offsetWidth / 2,
          rect.left,
          rect.right,
        ),
        y: wrap(
          Math.round(coords.y + event.movementY),
          cursor.offsetHeight / 2,
          rect.top,
          rect.bottom,
        ),
      };
      place(coords.x, coords.y);
    }
    const vertical = props.direction === "vertical";
    delta += vertical ? event.movementY : event.movementX;
    if (Math.abs(delta) < (props.pixelSensitivity ?? 2)) return;
    delta = 0;
    moved = true;
    const amount =
      (vertical ? -event.movementY : event.movementX) *
      numberField.stepAmount(event);
    if (amount === 0) return;
    sync.allowInput = true;
    numberField.increment(Math.abs(amount), {
      direction: amount >= 0 ? 1 : -1,
      event,
      reason: "scrub",
    });
  };

  const finish = (event: PointerEvent) => {
    if (document.pointerLockElement) document.exitPointerLock();
    active = false;
    setScrubbing(false);
    numberField.setScrubbing(false);
    setLocked(false);
    stop();
    numberField.commit(
      sync.lastChanged ?? state.value,
      eventDetails("scrub", event),
    );
    const target = downTarget;
    if (!moved && target)
      setTimeout(() => {
        if (!nativeClick)
          target.dispatchEvent(
            new MouseEvent("click", { bubbles: true, cancelable: true }),
          );
      });
    moved = false;
    downTarget = null;
  };
  const onUp = (event: PointerEvent) => finish(event);
  const stop = () => {
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
  };
  onCleanup(() => {
    stop();
    if (active) {
      numberField.setScrubbing(false);
      if (document.pointerLockElement) document.exitPointerLock();
    }
  });

  const scrub: ScrubContext = {
    scrubbing,
    locked,
    setCursor: (element) => {
      cursor = element;
      place(coords.x, coords.y);
    },
  };

  const Element = () => {
    const content = resolveChildren(props);
    return renderElement("span", rest, {
      state,
      attributes,
      props: {
        ref: (element: HTMLElement) => (area = element),
        role: "presentation",
        style: {
          "touch-action": "none",
          "user-select": "none",
          "-webkit-user-select": "none",
        },
        get children() {
          return content();
        },
        onClickCapture: () => (nativeClick = true),
        onPointerDown: (event: PointerEvent) => {
          if (
            event.defaultPrevented ||
            state.readOnly ||
            event.button ||
            state.disabled
          )
            return;
          const touch = event.pointerType === "touch";
          if (event.pointerType === "mouse") {
            event.preventDefault();
            numberField.focusInput();
          }
          active = true;
          moved = false;
          nativeClick = false;
          downTarget = event.target;
          delta = 0;
          coords = { x: event.clientX, y: event.clientY };
          setScrubbing(true);
          numberField.setScrubbing(true);
          window.addEventListener("pointermove", onMove, true);
          window.addEventListener("pointerup", onUp, true);
          if (touch) return;
          document.body
            .requestPointerLock()
            .then(() => {
              if (active) setLocked(true);
            })
            .catch(() => setLocked(false));
        },
      },
    });
  };
  return (
    <ScrubContext value={scrub}>
      <Element />
    </ScrubContext>
  );
}

export namespace ScrubArea {
  export type Props = NumberFieldScrubAreaProps;
  export type State = NumberFieldRootState;
}

export type NumberFieldScrubAreaCursorProps = Span &
  BaseProps<NumberFieldRootState>;

export function ScrubAreaCursor(props: NumberFieldScrubAreaCursorProps) {
  const numberField = useNumberField("ScrubAreaCursor");
  const scrub = useContext(ScrubContext);
  if (!scrub)
    throw new Error(
      "Base UI: NumberFieldScrubAreaContext is missing. NumberFieldScrubArea parts must be placed within <NumberField.ScrubArea>.",
    );
  const content = resolveChildren(props);
  // Only while the pointer is locked: the browser hides the real cursor then.
  return (
    <Show when={!isServer && scrub.scrubbing() && scrub.locked()}>
      <Portal mount={document.body}>
        {renderElement("span", omit(props, "children"), {
          state: numberField.state,
          attributes,
          props: {
            ref: scrub.setCursor,
            role: "presentation",
            style: {
              position: "fixed",
              top: "0",
              left: "0",
              "pointer-events": "none",
            },
            get children() {
              return content();
            },
          },
        })}
      </Portal>
    </Show>
  );
}

export namespace ScrubAreaCursor {
  export type Props = NumberFieldScrubAreaCursorProps;
  export type State = NumberFieldRootState;
}
