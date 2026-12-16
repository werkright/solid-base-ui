import type { JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  flush,
  omit,
  onSettled,
  useContext,
} from "solid-js";
import { useDirection } from "../direction-provider/parts";
import { resolveChildren } from "../internals/children";
import { fieldAttributes, useField, type FieldState } from "../internals/field";
import { visuallyHidden, visuallyHiddenInput } from "../internals/number";
import { renderElement, type BaseProps } from "../internals/render";
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";

export { Separator } from "../separator";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type InputMode =
  | "decimal"
  | "email"
  | "none"
  | "numeric"
  | "search"
  | "tel"
  | "text"
  | "url";
type Validation = "numeric" | "alpha" | "alphanumeric" | "none";
type ChangeReason = "input-change" | "input-clear" | "input-paste" | "keyboard";
type InputReason = "input-change" | "input-paste";
type ChangeDetails = BaseChangeEventDetails<ChangeReason>;
type InputDetails = BaseChangeEventDetails<InputReason>;

const VALIDATION: Record<
  Exclude<Validation, "none">,
  {
    slot: string;
    root: (length: number) => string;
    reject: RegExp;
    inputMode: "numeric" | "text";
  }
> = {
  numeric: {
    slot: "\\d{1}",
    root: (n) => `\\d{${n}}`,
    reject: /[^\d]/g,
    inputMode: "numeric",
  },
  alpha: {
    slot: "[a-zA-Z]{1}",
    root: (n) => `[a-zA-Z]{${n}}`,
    reject: /[^a-zA-Z]/g,
    inputMode: "text",
  },
  alphanumeric: {
    slot: "[a-zA-Z0-9]{1}",
    root: (n) => `[a-zA-Z0-9]{${n}}`,
    reject: /[^a-zA-Z0-9]/g,
    inputMode: "text",
  },
};

const config = (type: Validation) =>
  type === "none" ? null : VALIDATION[type];

/** The value cut to `length` with rejected characters removed, and whether any were rejected. */
function normalize(
  raw: string | null | undefined,
  length: number,
  type: Validation,
  custom?: (value: string) => string,
): readonly [string, boolean] {
  const stripped = (raw ?? "").replace(/\s/g, "");
  const rule = config(type);
  const apply = (value: string) =>
    rule ? value.replace(rule.reject, "") : value;
  let value = apply(stripped);
  let rejected = stripped.length > value.length;
  if (custom) {
    const customized = custom(value);
    rejected ||= value.length > customized.length;
    value = apply(customized);
    rejected ||= customized.length > value.length;
  }
  const chars = Array.from(value);
  const max = Math.max(length, 0);
  return [chars.slice(0, max).join(""), rejected || chars.length > max];
}

type OTPFieldRootState = FieldState & {
  complete: boolean;
  disabled: boolean;
  length: number;
  readOnly: boolean;
  required: boolean;
  value: string;
};

type OTPFieldInputState = OTPFieldRootState & { index: number };

const attributes = (state: OTPFieldRootState) => ({
  ...Object.fromEntries(
    Object.entries(fieldAttributes).map(([name, read]) => [name, read(state)]),
  ),
  "data-complete": state.complete,
  "data-readonly": state.readOnly,
  "data-required": state.required,
});

type OTPContext = {
  state: OTPFieldRootState;
  length: () => number;
  value: () => string;
  activeIndex: () => number;
  inputs: () => HTMLInputElement[];
  register: (element: HTMLInputElement) => () => void;
  nextIndex: () => number;
  inputId: (index: number) => string;
  inputLabelledBy: () => string | undefined;
  inputMode: () => InputMode | undefined;
  pattern: () => string | undefined;
  autoComplete: () => string;
  mask: () => boolean;
  form: () => string | undefined;
  invalid: () => boolean;
  normalize: (raw: string) => readonly [string, boolean];
  setValue: (next: string, details: ChangeDetails) => string | null;
  reportInvalid: (raw: string, details: InputDetails) => void;
  focusInput: (index: number) => void;
  focusAfter: (index: number, value: string) => void;
  onInputFocus: (index: number, event: FocusEvent) => void;
  onInputBlur: (event: FocusEvent) => void;
};

const OTPContext = createContext<OTPContext | null>(null);

function useOTP(part: string): OTPContext {
  const context = useContext(OTPContext);
  if (!context)
    throw new Error(
      `Base UI: OTPFieldRootContext is missing. OTPField parts must be placed within <OTPField.Root>. (${part})`,
    );
  return context;
}

// Root

type OTPChangeReason = ChangeReason;
type OTPChangeDetails = ChangeDetails;
type OTPInputReason = InputReason;
type OTPInputDetails = InputDetails;

export type OTPFieldRootProps = Omit<Div, "onChange" | "inputMode"> &
  BaseProps<OTPFieldRootState> & {
    id?: string;
    length: number;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string, details: ChangeDetails) => void;
    onValueComplete?: (value: string, details: InputDetails) => void;
    onValueInvalid?: (value: string, details: InputDetails) => void;
    autoComplete?: string;
    autoSubmit?: boolean;
    mask?: boolean;
    inputMode?: InputMode;
    validationType?: Validation;
    normalizeValue?: (value: string) => string;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    form?: string;
  };

export function Root(props: OTPFieldRootProps) {
  const field = useField();
  const rest = omit(
    props,
    "id",
    "length",
    "value",
    "defaultValue",
    "onValueChange",
    "onValueComplete",
    "onValueInvalid",
    "autoComplete",
    "autoSubmit",
    "mask",
    "inputMode",
    "validationType",
    "normalizeValue",
    "disabled",
    "readOnly",
    "required",
    "name",
    "form",
    "aria-labelledby",
    "aria-describedby",
    "children",
  );
  const fallbackId = useId("otp");
  const id = () => field?.controlId() || props.id || fallbackId;
  const disabled = () =>
    (field?.disabled() ?? false) || (props.disabled ?? false);
  const readOnly = () => props.readOnly ?? false;
  const type = () => props.validationType ?? "numeric";
  const normalizeRaw = (raw: string | null | undefined) =>
    normalize(raw, props.length, type(), props.normalizeValue);
  const [raw, setRaw] = createControllable<string, ChangeReason>({
    value: () => props.value,
    defaultValue: () => props.defaultValue ?? "",
  });
  const value = createMemo(() => normalizeRaw(raw())[0]);
  const [inputs, setInputs] = createSignal<HTMLInputElement[]>([]);
  const [focusedIndex, setFocusedIndex] = createSignal(0);
  const [focused, setFocused] = createSignal(false);
  const [fallbackLabel, setFallbackLabel] = createSignal<string>();
  const [root, setRoot] = createSignal<HTMLElement>();
  const [hidden, setHidden] = createSignal<HTMLInputElement>();
  const [initial, setInitial] = createSignal<string>();
  let pendingFocus: { index: number; value: string } | null = null;
  let created = 0;

  const labelledBy = () =>
    props["aria-labelledby"] || field?.labelId() || fallbackLabel();

  const state: OTPFieldRootState = {
    get complete() {
      return value().length === props.length;
    },
    get disabled() {
      return disabled();
    },
    get length() {
      return props.length;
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
    get filled() {
      return value() !== "";
    },
    get focused() {
      return focused();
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
  };

  const focusInput = (index: number) => {
    const list = inputs();
    const target =
      list[Math.min(Math.max(index, 0), Math.max(list.length - 1, 0))];
    target?.focus();
    target?.select();
  };

  const requestSubmit = () => {
    let form = hidden()?.form ?? inputs()[0]?.form ?? null;
    if (props.form) {
      const associated = document.getElementById(props.form);
      if (associated instanceof HTMLFormElement) form = associated;
    }
    form?.requestSubmit();
  };
  const complete = (completed: string, details: InputDetails) => {
    props.onValueComplete?.(completed, details);
    if (props.autoSubmit) requestSubmit();
  };

  const context: OTPContext = {
    state,
    length: () => props.length,
    value,
    activeIndex: () =>
      focused()
        ? Math.min(focusedIndex(), Math.max(props.length - 1, 0))
        : Math.min(value().length, props.length - 1),
    inputs,
    register: (element) => {
      setInputs((list) =>
        [...list, element].toSorted((a, b) =>
          a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1,
        ),
      );
      return () => setInputs((list) => list.filter((item) => item !== element));
    },
    nextIndex: () => created++,
    inputId: (index) => (index === 0 ? id() : `${id()}-${index + 1}`),
    inputLabelledBy: () =>
      props["aria-labelledby"] == null ? labelledBy() : undefined,
    inputMode: () => props.inputMode ?? config(type())?.inputMode,
    pattern: () => config(type())?.slot,
    autoComplete: () => props.autoComplete ?? "one-time-code",
    mask: () => props.mask ?? false,
    form: () => props.form,
    invalid: () => field?.invalid() ?? false,
    normalize: normalizeRaw,
    setValue: (next, details) => {
      const normalized = normalizeRaw(next)[0];
      const current = value();
      const canComplete =
        details.reason === "input-change" || details.reason === "input-paste";
      const completeDetails =
        canComplete &&
        normalized.length === props.length &&
        (current.length !== props.length || details.reason === "input-paste")
          ? eventDetails<InputReason>(
              details.reason === "input-paste" ? "input-paste" : "input-change",
              details.event,
            )
          : null;
      if (normalized === current) {
        if (completeDetails) complete(normalized, completeDetails);
        return null;
      }
      props.onValueChange?.(normalized, details);
      if (details.isCanceled) return null;
      setRaw(normalized, details);
      flush();
      field?.setDirty(normalized !== initial());
      if (field?.validationMode() === "onChange") field.validate();
      if (pendingFocus) {
        const target = pendingFocus;
        pendingFocus = null;
        if (target.value === value()) focusInput(target.index);
      }
      if (completeDetails && value() === normalized)
        complete(normalized, completeDetails);
      return normalized;
    },
    reportInvalid: (invalid, details) =>
      props.onValueInvalid?.(invalid, details),
    focusInput,
    focusAfter: (index, next) => {
      if (next === value()) focusInput(index);
      else pendingFocus = { index, value: next };
    },
    onInputFocus: (index, event) => {
      setFocused(true);
      field?.setFocused(true);
      if (index > value().length) {
        focusInput(Math.min(value().length, props.length - 1));
        return;
      }
      setFocusedIndex(index);
      if (event.currentTarget instanceof HTMLInputElement)
        event.currentTarget.select();
    },
    onInputBlur: (event) => {
      const next = event.relatedTarget;
      if (next instanceof Node && root()?.contains(next)) return;
      field?.setTouched(true);
      setFocused(false);
      field?.setFocused(false);
      if (field?.validationMode() === "onBlur") field.validate();
    },
  };

  onSettled(() => {
    setInitial(value());
    if (!field) return;
    return field.registerControl({ element: () => inputs()[0], value });
  });
  if (field)
    createEffect(
      () => value() !== "",
      (filled) => {
        field.setFilled(filled);
      },
    );

  // Without a Field label, the first input's own `<label>` labels the group, like Base UI.
  createEffect(
    () => ({
      first: inputs()[0],
      explicit: props["aria-labelledby"] || field?.labelId(),
      id: id(),
    }),
    ({ first, explicit, id: base }) => {
      if (explicit || !first) {
        setFallbackLabel(undefined);
        return;
      }
      const parent = first.parentElement;
      const label =
        parent instanceof HTMLLabelElement
          ? parent
          : (first.labels?.[0] ?? undefined);
      if (label && !label.id) label.id = `${base}-label`;
      setFallbackLabel(label?.id || undefined);
    },
  );

  const Part = () => {
    const content = resolveChildren(props);
    return renderElement("div", rest, {
      state,
      attributes,
      props: {
        ref: setRoot,
        role: "group",
        get "aria-labelledby"() {
          return labelledBy();
        },
        get "aria-describedby"() {
          const ids = [
            props["aria-describedby"] || undefined,
            field?.describedBy(),
          ].flatMap((item) => item?.split(/\s+/).filter(Boolean) ?? []);
          return ids.length ? [...new Set(ids)].join(" ") : undefined;
        },
        get children() {
          return content();
        },
      },
    });
  };

  const name = () => field?.name() ?? props.name;

  return (
    <OTPContext value={context}>
      <Part />
      <input
        ref={setHidden}
        type="text"
        aria-hidden="true"
        tabindex={-1}
        id={name() == null ? `${id()}-hidden-input` : undefined}
        form={props.form}
        name={name()}
        value={value()}
        autocomplete={context.autoComplete()}
        inputmode={context.inputMode()}
        minlength={props.length}
        maxlength={props.length}
        pattern={config(type())?.root(props.length)}
        disabled={disabled()}
        readonly={readOnly()}
        required={props.required}
        style={name() ? visuallyHiddenInput : visuallyHidden}
        onFocus={() => focusInput(0)}
        onInput={(event) => {
          if (event.defaultPrevented || disabled() || readOnly()) return;
          const rawValue = event.currentTarget.value;
          const [normalized, rejected] = normalizeRaw(rawValue);
          if (rejected)
            context.reportInvalid(
              rawValue,
              eventDetails("input-change", event),
            );
          const committed = context.setValue(
            normalized,
            eventDetails("input-change", event),
          );
          if (committed) context.focusAfter(committed.length - 1, committed);
        }}
      />
    </OTPContext>
  );
}

export namespace Root {
  export type Props = OTPFieldRootProps;
  export type State = OTPFieldRootState;
  export type ValidationType = Validation;
  export type ChangeEventReason = OTPChangeReason;
  export type ChangeEventDetails = OTPChangeDetails;
  export type InvalidEventReason = OTPInputReason;
  export type InvalidEventDetails = OTPInputDetails;
  export type CompleteEventReason = OTPInputReason;
  export type CompleteEventDetails = OTPInputDetails;
}

// Input

export type OTPFieldInputProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "class" | "style"
> &
  BaseProps<OTPFieldInputState>;

export function Input(props: OTPFieldInputProps) {
  const otp = useOTP("Input");
  const direction = useDirection();
  const rest = omit(props, "aria-label", "aria-labelledby");
  let self: HTMLInputElement | undefined;
  // Creation order until the input registers, then its DOM position.
  const guess = otp.nextIndex();
  const [composing, setComposing] = createSignal<string | null>(null);
  const index = () => {
    const position = self ? otp.inputs().indexOf(self) : -1;
    return position === -1 ? guess : position;
  };
  const slot = () => otp.value()[index()] ?? "";
  const state: OTPFieldInputState = Object.create(otp.state, {
    index: { get: index, enumerable: true },
    value: { get: slot, enumerable: true },
    filled: { get: () => slot() !== "", enumerable: true },
  });

  onSettled(() => (self ? otp.register(self) : undefined));

  const commit = (
    rawValue: string,
    reason: InputReason,
    event: Event,
    input: HTMLInputElement,
  ) => {
    const [next, rejected] = otp.normalize(rawValue);
    if (rejected) otp.reportInvalid(rawValue, eventDetails(reason, event));
    const i = index();
    if (next === "") {
      if (reason === "input-change") {
        if (rawValue === "") {
          const current = otp.value();
          otp.setValue(
            current.slice(0, i) + current.slice(i + 1),
            eventDetails("input-clear", event),
          );
        } else {
          input.value = slot();
          if (slot() !== "") input.select();
        }
      }
      return;
    }
    const current = otp.value();
    const replaced = otp.normalize(
      current.slice(0, i) + next + current.slice(i + next.length),
    )[0];
    const committed = otp.setValue(replaced, eventDetails(reason, event));
    if (committed != null)
      otp.focusAfter(Math.min(i + next.length, otp.length() - 1), committed);
    else input.value = slot();
  };

  return renderElement("input", rest, {
    state,
    attributes: (current: OTPFieldInputState) => attributes(current),
    props: {
      ref: (element: HTMLInputElement) => (self = element),
      get id() {
        return otp.inputId(index());
      },
      get value() {
        return composing() ?? slot();
      },
      get type() {
        return otp.mask() ? "password" : "text";
      },
      get inputmode() {
        return otp.inputMode();
      },
      get autocomplete() {
        return index() === 0 ? otp.autoComplete() : "off";
      },
      autocorrect: "off",
      spellcheck: false,
      get enterkeyhint() {
        return index() === otp.length() - 1 ? "done" : "next";
      },
      get maxlength() {
        return index() === 0 ? otp.length() : undefined;
      },
      get tabindex() {
        return otp.activeIndex() === index() ? 0 : -1;
      },
      get disabled() {
        return otp.state.disabled;
      },
      get form() {
        return otp.form();
      },
      get pattern() {
        return otp.pattern();
      },
      get readonly() {
        return otp.state.readOnly;
      },
      get required() {
        return otp.state.required;
      },
      get "aria-label"() {
        return index() === 0 ? undefined : props["aria-label"];
      },
      get "aria-labelledby"() {
        const label = index() === 0 ? undefined : props["aria-label"];
        return label == null
          ? (props["aria-labelledby"] ?? otp.inputLabelledBy())
          : undefined;
      },
      get "aria-invalid"() {
        return !otp.state.disabled && otp.invalid() ? "true" : undefined;
      },
      onMouseDown: (event: MouseEvent) => {
        if (event.defaultPrevented || otp.state.disabled) return;
        event.preventDefault();
        otp.focusInput(index());
      },
      onFocus: (event: FocusEvent) => {
        if (event.defaultPrevented || otp.state.disabled) return;
        otp.onInputFocus(index(), event);
      },
      onBlur: (event: FocusEvent) => {
        if (!event.defaultPrevented) otp.onInputBlur(event);
      },
      onCompositionStart: () => setComposing(slot()),
      onCompositionEnd: (event: CompositionEvent) => {
        if (composing() == null) return;
        setComposing(null);
        const input = event.currentTarget;
        if (
          !otp.state.disabled &&
          !otp.state.readOnly &&
          input instanceof HTMLInputElement
        )
          commit(input.value, "input-change", event, input);
      },
      onInput: (event: InputEvent) => {
        const input = event.currentTarget;
        if (
          event.defaultPrevented ||
          otp.state.disabled ||
          otp.state.readOnly ||
          !(input instanceof HTMLInputElement)
        )
          return;
        if (composing() != null) {
          setComposing(input.value);
          return;
        }
        commit(input.value, "input-change", event, input);
      },
      onKeyDown: (event: KeyboardEvent) => {
        const input = event.currentTarget;
        if (
          event.defaultPrevented ||
          otp.state.disabled ||
          composing() != null ||
          !(input instanceof HTMLInputElement)
        )
          return;
        const i = index();
        const last = Math.max(otp.length() - 1, 0);
        const value = otp.value();
        const end = Math.min(value.length, last);
        const boundary = (event.ctrlKey || event.metaKey) && !event.altKey;
        const rtl = direction() === "rtl";
        const stop = () => {
          event.preventDefault();
          event.stopPropagation();
        };
        if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
          stop();
          otp.focusInput(boundary ? 0 : Math.max(0, i - 1));
          return;
        }
        if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) {
          stop();
          otp.focusInput(boundary ? end : Math.min(last, i + 1));
          return;
        }
        if (event.key === "Home" || event.key === "ArrowUp") {
          stop();
          otp.focusInput(0);
          return;
        }
        if (event.key === "End" || event.key === "ArrowDown") {
          stop();
          otp.focusInput(end);
          return;
        }
        if (otp.state.readOnly) return;
        const setKeyboard = (next: string, target: number) => {
          const committed = otp.setValue(next, eventDetails("keyboard", event));
          if (committed != null) otp.focusAfter(target, committed);
        };
        if (event.key === "Backspace" && boundary) {
          stop();
          setKeyboard("", 0);
          return;
        }
        if (event.key === "Delete") {
          stop();
          setKeyboard(value.slice(0, i) + value.slice(i + 1), i);
          return;
        }
        const whole =
          input.selectionStart === 0 &&
          input.selectionEnd === input.value.length;
        if (event.key.length === 1 && whole && slot() === event.key) {
          stop();
          if (i < otp.length() - 1) otp.focusInput(i + 1);
          return;
        }
        if (event.key === "Backspace") {
          stop();
          const target = Math.max(0, i - 1);
          const remove = slot() === "" ? target : i;
          setKeyboard(value.slice(0, remove) + value.slice(remove + 1), target);
        }
      },
      onPaste: (event: ClipboardEvent) => {
        const input = event.currentTarget;
        if (
          event.defaultPrevented ||
          otp.state.disabled ||
          otp.state.readOnly ||
          !(input instanceof HTMLInputElement)
        )
          return;
        event.preventDefault();
        commit(
          event.clipboardData?.getData("text/plain") ?? "",
          "input-paste",
          event,
          input,
        );
      },
    },
  });
}

export namespace Input {
  export type Props = OTPFieldInputProps;
  export type State = OTPFieldInputState;
}
