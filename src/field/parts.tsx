import type { JSX } from "@solidjs/web";
import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  merge,
  flush,
  omit,
  onSettled,
  useContext,
} from "solid-js";
import {
  FieldContext,
  fieldAttributes,
  useField,
  type FieldState,
  type ValidationMode,
} from "../internals/field";
import {
  FieldInternalsContext,
  FieldsetContext,
  FormContext,
  controlState,
  createLabelScope,
  createPresence,
  fieldAria,
  isFilled,
  sameValue,
  transitionAttributes,
  useControlId,
  useFieldInternals,
  type FieldInternals,
  type FieldValidityData,
  type FormValues,
  type ValidityFlags,
} from "../internals/form";
import {
  renderElement,
  type BaseProps,
  type TransitionStatus,
} from "../internals/render";
import {
  eventDetails,
  useId,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;

const VALIDITY_KEYS = [
  "badInput",
  "customError",
  "patternMismatch",
  "rangeOverflow",
  "rangeUnderflow",
  "stepMismatch",
  "tooLong",
  "tooShort",
  "typeMismatch",
  "valueMissing",
] as const;

const emptyFlags = (): ValidityFlags => ({
  badInput: false,
  customError: false,
  patternMismatch: false,
  rangeOverflow: false,
  rangeUnderflow: false,
  stepMismatch: false,
  tooLong: false,
  tooShort: false,
  typeMismatch: false,
  valueMissing: false,
  valid: null,
});

type Validatable = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isValidatable = (node: unknown): node is Validatable =>
  node instanceof HTMLInputElement ||
  node instanceof HTMLSelectElement ||
  node instanceof HTMLTextAreaElement;

const hasError = (error: string | string[] | null) =>
  Array.isArray(error) ? error.length > 0 : Boolean(error);

type RegisteredControl = {
  element: () => HTMLElement | undefined;
  value: () => unknown;
  name?: () => string | undefined;
};

// Root

export type ValidateResult = string | string[] | null | void;

export type FieldRootActions = { validate: () => void };

export type RootProps = Div &
  BaseProps<FieldState> & {
    name?: string;
    disabled?: boolean;
    invalid?: boolean;
    dirty?: boolean;
    touched?: boolean;
    validate?: (
      value: unknown,
      formValues: FormValues,
    ) => ValidateResult | Promise<ValidateResult>;
    validationMode?: ValidationMode;
    validationDebounceTime?: number;
    actionsRef?:
      | { current: FieldRootActions | null }
      | ((actions: FieldRootActions) => void);
  };

export function Root(props: RootProps) {
  const form = useContext(FormContext);
  const fieldset = useContext(FieldsetContext);
  const rest = omit(
    props,
    "name",
    "disabled",
    "invalid",
    "dirty",
    "touched",
    "validate",
    "validationMode",
    "validationDebounceTime",
    "actionsRef",
  );
  const scope = createLabelScope();
  const [touchedLocal, setTouchedLocal] = createSignal(false);
  const [dirtyLocal, setDirtyLocal] = createSignal(false);
  const [filled, setFilled] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  const [control, setControl] = createSignal<RegisteredControl>();
  const inputs = new Map<HTMLInputElement, () => HTMLElement | undefined>();
  let current: FieldValidityData = {
    state: emptyFlags(),
    error: "",
    errors: [],
    value: null,
    initialValue: null,
  };
  const [validity, setValidityData] = createSignal(current);
  const publish = (next: FieldValidityData) => {
    current = next;
    setValidityData(next);
  };
  let markedDirty = false;
  let commitId = 0;
  let timer = 0;
  // The element Base UI set a custom message on, the message, and the one it displaced.
  let custom: [Validatable, string, string] | undefined;

  const disabled = () =>
    (fieldset?.disabled() ?? false) || (props.disabled ?? false);
  const name = () => props.name ?? control()?.name?.();
  const mode = (): ValidationMode =>
    props.validationMode ?? form?.validationMode() ?? "onSubmit";
  const formError = () => {
    const key = name();
    const errors = form?.errors();
    return key && errors && Object.hasOwn(errors, key)
      ? (errors[key] ?? null)
      : null;
  };
  const externalInvalid = () => props.invalid === true || hasError(formError());
  const valid = () =>
    externalInvalid() ? false : disabled() ? null : validity().state.valid;

  const eligible = (input: HTMLInputElement) => {
    if (input.matches(":disabled")) return false;
    const owner = form?.element();
    return (
      !owner ||
      input.form === owner ||
      (input.form === null && !input.hasAttribute("form"))
    );
  };
  const representative = (): Validatable | undefined => {
    if (inputs.size) {
      let fallback: HTMLInputElement | undefined;
      const ordered = [...inputs.keys()].toSorted((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
          ? -1
          : 1,
      );
      for (const input of ordered) {
        if (!eligible(input)) continue;
        if (!input.validity.valid) return input;
        fallback ??= input;
      }
      return fallback;
    }
    const element = control()?.element();
    if (isValidatable(element)) return element;
    // Base UI controls render their hidden input right after the visible element.
    const sibling = element?.nextElementSibling;
    return isValidatable(sibling) ? sibling : undefined;
  };
  const focusTarget = () => {
    const input = inputs.size ? representative() : undefined;
    if (input instanceof HTMLInputElement) return inputs.get(input)?.();
    return control()?.element();
  };

  const readFlags = (element: Validatable | undefined): ValidityFlags => {
    if (!element?.willValidate) return { ...emptyFlags(), valid: true };
    const flags = emptyFlags();
    for (const key of VALIDITY_KEYS) flags[key] = element.validity[key];
    flags.valid = element.validity.valid;
    const others = VALIDITY_KEYS.some(
      (key) => key !== "valueMissing" && flags[key],
    );
    // A missing value only counts once the field was changed, to reduce noise.
    if (!others && flags.valueMissing && !markedDirty) {
      flags.valid = true;
      flags.valueMissing = false;
    }
    return flags;
  };
  const nativeErrors = (element: Validatable | undefined) =>
    element?.validationMessage ? [element.validationMessage] : [];
  const clearCustom = () => {
    const record = custom;
    custom = undefined;
    if (
      record &&
      (!record[0].willValidate || record[0].validationMessage === record[1])
    )
      record[0].setCustomValidity(record[2]);
  };
  const setCustom = (element: Validatable, message: string) => {
    const displaced = element.validity.customError
      ? element.validationMessage
      : "";
    element.setCustomValidity(message);
    custom = [element, message, displaced];
  };
  const make = (
    state: ValidityFlags,
    errors: string[],
    value: unknown,
  ): FieldValidityData => {
    const shown = state.valid === false ? errors : [];
    return {
      state,
      error: shown[0] ?? "",
      errors: shown,
      value,
      initialValue: current.initialValue,
    };
  };
  const validateOnChange = () =>
    mode() === "onChange" ||
    (mode() === "onSubmit" && (form?.submitCount() ?? 0) > 0);

  const commit = (value: unknown, revalidate = false) => {
    const id = ++commitId;
    let element = representative();
    if (revalidate) {
      if (current.state.valid !== false || !element) return;
      if (!element.validity.valueMissing) {
        clearCustom();
        const now = representative();
        const foreign = now?.validity.customError ? nativeErrors(now) : [];
        publish(
          make(
            {
              ...emptyFlags(),
              valid: foreign.length === 0,
              customError: foreign.length > 0,
            },
            foreign,
            value,
          ),
        );
        return;
      }
      const deferred = VALIDITY_KEYS.some(
        (key) =>
          key !== "valueMissing" &&
          key !== "customError" &&
          element?.validity[key],
      );
      if (deferred) return;
    }
    clearTimeout(timer);
    clearCustom();
    element = representative();
    let state = readFlags(element);
    let errors = nativeErrors(element);
    const finish = (result: ValidateResult) => {
      const messages = result
        ? ([] as string[]).concat(result).filter(Boolean)
        : [];
      if (messages.length) {
        state.valid = false;
        state.customError = true;
        if (element?.willValidate) setCustom(element, messages.join("\n"));
        errors = messages;
      } else errors = nativeErrors(element);
      publish(make(state, errors, value));
    };
    if (errors.length && !validateOnChange()) {
      publish(make(state, errors, value));
      return;
    }
    const result = props.validate?.(value, form?.values() ?? {});
    if (result instanceof Promise) {
      // Neutral while the validator runs, keeping what must block submission synchronously.
      if (state.valid === false) publish(make(state, errors, value));
      else if (mode() === "onSubmit" || !current.state.customError)
        publish(make({ ...state, valid: null }, errors, value));
      result.then(
        (resolved) => {
          if (id !== commitId) return;
          element = representative();
          state = readFlags(element);
          finish(resolved);
        },
        () => {},
      );
      return;
    }
    finish(result);
  };

  const change = (value: unknown) => {
    clearTimeout(timer);
    commitId++;
    const onChange = validateOnChange();
    const delay = props.validationDebounceTime ?? 0;
    if (onChange && value !== "" && delay)
      timer = window.setTimeout(() => commit(value), delay);
    else commit(value, !onChange);
  };

  const setDirty = (dirty: boolean) => {
    if (props.dirty !== undefined) return;
    if (dirty) markedDirty = true;
    setDirtyLocal(dirty);
  };
  const currentValue = () => control()?.value() ?? current.value;
  const validateNow = () => {
    markedDirty = true;
    commit(currentValue());
  };

  let tracked: RegisteredControl | undefined;
  let captured = false;
  const onValue = (registered: RegisteredControl, value: unknown) => {
    if (registered !== tracked) {
      tracked = registered;
      setFilled(isFilled(value));
      if (captured) return;
      captured = true;
      current = { ...current, initialValue: value };
      setValidityData(current);
      return;
    }
    setFilled(isFilled(value));
    setDirty(!sameValue(value, current.initialValue));
    form?.clearErrors(name());
    change(value);
  };
  createEffect(
    () => {
      const registered = control();
      return registered ? { registered, value: registered.value() } : undefined;
    },
    (next) => {
      // Handled outside the effect, the reaction reads props and other fields.
      if (next) queueMicrotask(() => onValue(next.registered, next.value));
    },
  );

  createEffect(
    () => props.dirty,
    (dirty) => {
      if (dirty !== undefined) markedDirty = dirty;
    },
  );

  createEffect(
    () => props.actionsRef,
    (ref) => {
      const actions = { validate: validateNow };
      if (typeof ref === "function") ref(actions);
      else if (ref) ref.current = actions;
    },
  );

  if (form)
    onSettled(() =>
      form.register({
        name,
        disabled,
        value: currentValue,
        focusTarget,
        validate: validateNow,
        valid: () => (externalInvalid() ? false : current.state.valid),
      }),
    );

  const state: FieldState = {
    get disabled() {
      return disabled();
    },
    get touched() {
      return props.touched ?? touchedLocal();
    },
    get dirty() {
      return props.dirty ?? dirtyLocal();
    },
    get valid() {
      return valid();
    },
    get filled() {
      return filled();
    },
    get focused() {
      return focused();
    },
  };

  const field: FieldContext = {
    name,
    disabled,
    invalid: () => valid() === false,
    validationMode: mode,
    state,
    controlId: () => scope.controlId() ?? "",
    labelId: scope.labelId,
    describedBy: () => scope.messageIds().join(" ") || undefined,
    setTouched: (touched) => {
      if (props.touched === undefined) setTouchedLocal(touched);
    },
    setDirty,
    setFilled,
    setFocused,
    registerControl: (registered: RegisteredControl) => {
      setControl(() => registered);
      return () => {
        if (tracked === registered) tracked = undefined;
        setControl((now) => (now === registered ? undefined : now));
      };
    },
    validate: () => commit(currentValue()),
  };

  const internals: FieldInternals = {
    scope,
    validity: () => ({
      ...validity(),
      state: {
        ...validity().state,
        valid: externalInvalid() ? false : validity().state.valid,
      },
    }),
    formError,
    registerInput: (input, target) => {
      inputs.set(input, target);
      return () => inputs.delete(input);
    },
  };

  return (
    <FieldContext value={field}>
      <FieldInternalsContext value={internals}>
        {renderElement("div", rest, { state, attributes: fieldAttributes })}
      </FieldInternalsContext>
    </FieldContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = FieldState;
  export type Actions = FieldRootActions;
}

/** State of a part inside a Field, with Base UI's defaults outside one. */
function partState(disabled?: () => boolean): FieldState {
  const field = useField();
  return controlState(field, {
    get disabled() {
      return (field?.disabled() ?? false) || (disabled?.() ?? false);
    },
  });
}

// Label

const interactive = (event: MouseEvent) => {
  const target = event.composedPath()[0];
  return (
    target instanceof Element &&
    target.closest("button,input,select,textarea") !== null
  );
};

// Double clicks would select the label text.
const preventSelection = (event: MouseEvent) => {
  if (!event.defaultPrevented && event.detail > 1) event.preventDefault();
};

/** Looks the control up from the label's shadow root outwards, then in the document. */
function controlById(label: Element, id: string) {
  let root = label.getRootNode();
  while (root instanceof ShadowRoot) {
    const element = root.getElementById(id);
    if (element) return element;
    root = root.host.getRootNode();
  }
  return label.ownerDocument.getElementById(id);
}

export type LabelProps = Omit<
  JSX.LabelHTMLAttributes<HTMLLabelElement>,
  "class" | "style"
> &
  BaseProps<FieldState> & { nativeLabel?: boolean };

export function Label(props: LabelProps) {
  const scope = useFieldInternals()?.scope;
  const rest = omit(props, "nativeLabel", "id");
  const generated = useId();
  const id = () => props.id || generated;
  if (scope) onSettled(() => scope.registerLabel(id));
  const native = () => props.nativeLabel ?? true;
  const focusControl = (event: MouseEvent) => {
    const target = scope?.controlId();
    if (!target || !(event.currentTarget instanceof Element)) return;
    const control = controlById(event.currentTarget, target);
    if (control instanceof HTMLElement) control.focus({ focusVisible: true });
  };
  return renderElement("label", rest, {
    state: partState(),
    attributes: fieldAttributes,
    props: {
      get id() {
        return id();
      },
      get for() {
        return native() ? (scope?.controlId() ?? undefined) : undefined;
      },
      onMouseDown: (event: MouseEvent) => {
        if (native() && !interactive(event)) preventSelection(event);
      },
      onClick: (event: MouseEvent) => {
        if (native() || interactive(event)) return;
        preventSelection(event);
        focusControl(event);
      },
      onPointerDown: (event: PointerEvent) => {
        if (!native()) event.preventDefault();
      },
    },
  });
}

export namespace Label {
  export type Props = LabelProps;
  export type State = FieldState;
}

// Description

export type DescriptionProps = Omit<
  JSX.HTMLAttributes<HTMLParagraphElement>,
  "class" | "style"
> &
  BaseProps<FieldState>;

export function Description(props: DescriptionProps) {
  const scope = useFieldInternals()?.scope;
  const rest = omit(props, "id");
  const generated = useId();
  const id = () => props.id || generated;
  if (scope) onSettled(() => scope.registerMessage(id));
  return renderElement("p", rest, {
    state: partState(),
    attributes: fieldAttributes,
    props: {
      get id() {
        return id();
      },
    },
  });
}

export namespace Description {
  export type Props = DescriptionProps;
  export type State = FieldState;
}

// Error

export type ErrorState = FieldState & { transitionStatus: TransitionStatus };
export type ErrorProps = Div &
  BaseProps<ErrorState> & {
    match?: boolean | Exclude<keyof ValidityFlags, "valid"> | "valid";
  };

export function Error(props: ErrorProps) {
  const internals = useFieldInternals();
  const rest = omit(props, "match", "id");
  const generated = useId();
  const id = () => props.id || generated;
  const base = partState();
  const rendered = createMemo(() => {
    const match = props.match;
    if (match === true) return true;
    if (!internals || base.disabled) return false;
    const data = internals.validity();
    if (typeof match === "string") return Boolean(data.state[match]);
    return hasError(internals.formError()) || data.state.valid === false;
  });
  const message = createMemo<string | string[]>((previous) => {
    if (!rendered()) return previous ?? "";
    const data = internals?.validity();
    const formError = internals?.formError();
    if (typeof props.match !== "string" && formError && hasError(formError))
      return formError;
    if (data && data.errors.length > 1) return data.errors;
    return data?.error ?? "";
  });
  const [element, setElement] = createSignal<HTMLElement>();
  const presence = createPresence(rendered, element);
  const messageId = createMemo(() => (rendered() ? id() : undefined));
  if (internals) onSettled(() => internals.scope.registerMessage(messageId));
  const state = controlState(useField(), {
    get disabled() {
      return base.disabled;
    },
    get transitionStatus() {
      return presence.status();
    },
  });
  const content = () => {
    const value = message();
    if (!Array.isArray(value)) return value;
    if (value.length < 2) return value[0];
    return (
      <ul>
        <For each={value}>{(item) => <li>{item}</li>}</For>
      </ul>
    );
  };
  return (
    <Show when={presence.mounted()}>
      {renderElement("div", rest, {
        state,
        attributes: (s) => ({
          ...mapField(s),
          ...transitionAttributes(s.transitionStatus),
        }),
        props: {
          ref: setElement,
          get id() {
            return id();
          },
          get children() {
            return content();
          },
        },
      })}
    </Show>
  );
}

const mapField = (state: FieldState) =>
  Object.fromEntries(
    Object.entries(fieldAttributes).map(([key, read]) => [key, read(state)]),
  );

export namespace Error {
  export type Props = ErrorProps;
  export type State = ErrorState;
}

// Validity

export type ValidityState = Omit<FieldValidityData, "state"> & {
  validity: ValidityFlags;
  transitionStatus: TransitionStatus;
};

export type ValidityProps = {
  children: (state: ValidityState) => JSX.Element;
};

export function Validity(props: ValidityProps) {
  const internals = useFieldInternals();
  const data = () =>
    internals?.validity() ?? {
      state: emptyFlags(),
      error: "",
      errors: [],
      value: null,
      initialValue: null,
    };
  const presence = createPresence(
    () => data().state.valid === false,
    () => undefined,
  );
  const state: ValidityState = {
    get validity() {
      return data().state;
    },
    get error() {
      return data().error;
    },
    get errors() {
      return data().errors;
    },
    get value() {
      return data().value;
    },
    get initialValue() {
      return data().initialValue;
    },
    get transitionStatus() {
      return presence.status();
    },
  };
  return <>{props.children(state)}</>;
}

export namespace Validity {
  export type Props = ValidityProps;
  export type State = ValidityState;
}

// Item

export type ItemProps = Div & BaseProps<FieldState> & { disabled?: boolean };

export function Item(props: ItemProps) {
  const parent = useField();
  const parentInternals = useFieldInternals();
  const rest = omit(props, "disabled");
  const scope = createLabelScope(parentInternals?.scope);
  const disabled = () =>
    (parent?.disabled() ?? false) || (props.disabled ?? false);
  const state = controlState(parent, {
    get disabled() {
      return disabled();
    },
  });
  const field: FieldContext | null = parent && {
    ...parent,
    disabled,
    state,
    controlId: () => scope.controlId() ?? "",
    labelId: scope.labelId,
    describedBy: () => scope.messageIds().join(" ") || undefined,
  };
  return (
    <FieldContext value={field}>
      <FieldInternalsContext
        value={parentInternals && { ...parentInternals, scope }}
      >
        {renderElement("div", rest, { state, attributes: fieldAttributes })}
      </FieldInternalsContext>
    </FieldContext>
  );
}

export namespace Item {
  export type Props = ItemProps;
  export type State = FieldState;
}

// Control

export type ControlChangeEventDetails = BaseChangeEventDetails<"none">;

export type ControlProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "class" | "style" | "value" | "defaultValue"
> &
  BaseProps<FieldState> & {
    value?: string | number | string[];
    defaultValue?: string | number | string[];
    onValueChange?: (value: string, details: ControlChangeEventDetails) => void;
  };

export function Control(props: ControlProps) {
  const field = useField();
  const form = useContext(FormContext);
  const rest = omit(
    props,
    "id",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "disabled",
  );
  const disabled = () =>
    (field?.disabled() ?? false) || Boolean(props.disabled);
  const name = () => field?.name() ?? props.name;
  const id = useControlId(() => props.id || undefined);
  const [input, setInput] = createSignal<HTMLInputElement>();
  const serialize = (value: ControlProps["value"]) =>
    value == null ? undefined : String(value);
  const [typed, setTyped] = createSignal(
    () => serialize(props.defaultValue) ?? "",
  );
  const value = () => serialize(props.value) ?? typed();
  if (field)
    onSettled(() => {
      const registration: RegisteredControl = {
        element: input,
        value,
        name: () => props.name || undefined,
      };
      return field.registerControl(registration);
    });
  createEffect(
    () => ({ element: input(), controlled: serialize(props.value) }),
    ({ element, controlled }) => {
      if (element && controlled !== undefined && element.value !== controlled)
        element.value = controlled;
    },
  );
  let enterTimer = 0;
  const state = controlState(field, {
    get disabled() {
      return disabled();
    },
  });
  const ownProps = merge(fieldAria(field, state), {
    ref: setInput,
    get id() {
      return id();
    },
    get name() {
      return name();
    },
    get disabled() {
      return disabled();
    },
    get "aria-labelledby"() {
      return field?.labelId();
    },
    get defaultValue() {
      return serialize(props.defaultValue);
    },
    onInput: (event: InputEvent) => {
      if (!(event.currentTarget instanceof HTMLInputElement)) return;
      const next = event.currentTarget.value;
      const element = event.currentTarget;
      props.onValueChange?.(next, eventDetails("none", event));
      if (props.value === undefined) {
        setTyped(next);
        return;
      }
      // Like React, a controlled input shows the value the owner kept.
      flush();
      const kept = serialize(props.value);
      if (kept !== undefined && element.value !== kept) element.value = kept;
    },
    onFocus: () => {
      if (!disabled()) field?.setFocused(true);
    },
    onBlur: () => {
      field?.setTouched(true);
      field?.setFocused(false);
      if (field?.validationMode() === "onBlur") field.validate();
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "Enter" || !field) return;
      field.setTouched(true);
      const owner = event.currentTarget;
      const formElement = owner instanceof HTMLInputElement ? owner.form : null;
      if (!formElement || formElement !== form?.element()) {
        field.validate();
        return;
      }
      const count = form.submitCount();
      clearTimeout(enterTimer);
      // Implicit submission follows keydown, validate only when the Form did not.
      enterTimer = window.setTimeout(() => {
        if (form.submitCount() === count) field.validate();
      });
    },
  });

  return renderElement("input", rest, {
    state,
    attributes: fieldAttributes,
    props: ownProps,
  });
}

export namespace Control {
  export type Props = ControlProps;
  export type State = FieldState;
  export type ChangeEventReason = "none";
  export type ChangeEventDetails = ControlChangeEventDetails;
}

export type ValidityData = FieldValidityData;
