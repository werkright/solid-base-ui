import type { JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  merge,
  onSettled,
  useContext,
} from "solid-js";
import { useField, type FieldContext, type ValidationMode } from "./field";
import type { TransitionStatus } from "./render";
import { useId } from "./state";

export type FormErrors = Record<string, string | string[]>;
export type FormValues = Record<string, unknown>;

/** What a Field.Root registers with its Form. */
export type FormField = {
  name: () => string | undefined;
  disabled: () => boolean;
  value: () => unknown;
  /** Marks the field dirty and validates, the synchronous verdict is readable through `valid`. */
  validate: () => void;
  /** The latest verdict including the `invalid` prop and Form errors. */
  valid: () => boolean | null;
  focusTarget: () => HTMLElement | undefined;
};

export type FormContext = {
  errors: () => FormErrors;
  clearErrors: (name: string | undefined) => void;
  validationMode: () => ValidationMode;
  submitCount: () => number;
  element: () => HTMLFormElement | undefined;
  register: (field: FormField) => () => void;
  values: () => FormValues;
};

export const FormContext = createContext<FormContext | null>(null);

export type FieldsetContext = {
  disabled: () => boolean;
  legendId: () => string | undefined;
  registerLegend: (id: () => string | undefined) => () => void;
};

export const FieldsetContext = createContext<FieldsetContext | null>(null);

export type ValidityFlags = {
  badInput: boolean;
  customError: boolean;
  patternMismatch: boolean;
  rangeOverflow: boolean;
  rangeUnderflow: boolean;
  stepMismatch: boolean;
  tooLong: boolean;
  tooShort: boolean;
  typeMismatch: boolean;
  valueMissing: boolean;
  valid: boolean | null;
};

export type FieldValidityData = {
  state: ValidityFlags;
  error: string;
  errors: string[];
  value: unknown;
  initialValue: unknown;
};

/** An id that a part registers while mounted, `undefined` while it does not claim it. */
export type IdSource<T = string> = () => T | undefined;

/**
 * A labelable scope like Base UI's LabelableProvider, one per Field.Root and Field.Item. Parts
 * register accessors once, so the ids derive in the same flush as their sources.
 */
export type LabelScope = {
  /** `null` when the control takes its name from `aria-labelledby`, so labels omit `for`. */
  controlId: () => string | null;
  registerControlId: (id: IdSource<string | null>) => () => void;
  labelId: () => string | undefined;
  registerLabel: (id: IdSource) => () => void;
  messageIds: () => string[];
  registerMessage: (id: IdSource) => () => void;
};

/** A set of accessors, added and removed while parts mount. */
function createRegistry<T>() {
  const [entries, setEntries] = createSignal<IdSource<T>[]>([]);
  return {
    values: () =>
      entries()
        .map((entry) => entry())
        .filter((value): value is T => value !== undefined),
    add: (entry: IdSource<T>) => {
      setEntries((current) => [...current, entry]);
      return () =>
        setEntries((current) => current.filter((item) => item !== entry));
    },
  };
}

/** Field internals beyond the public contract, used by Field parts and this package's controls. */
export type FieldInternals = {
  scope: LabelScope;
  validity: () => FieldValidityData;
  formError: () => string | string[] | null;
  /** Inputs whose native validity represents the field, like a checkbox group's hidden inputs. */
  registerInput: (
    input: HTMLInputElement,
    focusTarget: () => HTMLElement | undefined,
  ) => () => void;
};

export const FieldInternalsContext = createContext<FieldInternals | null>(null);

export const useFieldInternals = () => useContext(FieldInternalsContext);

export function createLabelScope(parent?: LabelScope): LabelScope {
  const fallback = useId();
  const controls = createRegistry<string | null>();
  const labels = createRegistry<string>();
  const messages = createRegistry<string>();
  return {
    controlId: () => {
      const registered = controls.values();
      return registered.length ? (registered[0] ?? null) : fallback;
    },
    registerControlId: controls.add,
    labelId: () => labels.values()[0],
    registerLabel: labels.add,
    messageIds: () => [...(parent?.messageIds() ?? []), ...messages.values()],
    registerMessage: messages.add,
  };
}

/**
 * The id a control renders, registered with the field's label scope so Field.Label's `for`
 * follows an explicit `id` prop. `enabled` false leaves the scope to another control.
 */
export function useControlId(
  id: () => string | undefined,
  enabled: () => boolean = () => true,
) {
  const scope = useFieldInternals()?.scope;
  const fallback = useId();
  if (scope)
    onSettled(() =>
      scope.registerControlId(() => (enabled() ? id() : undefined)),
    );
  return () => {
    const explicit = id();
    if (explicit) return explicit;
    return (scope && enabled() ? scope.controlId() : null) ?? fallback;
  };
}

/** Field state for a control, with Base UI's defaults outside a Field, merged with its own state. */
export function controlState<Own extends object>(
  field: FieldContext | null,
  own: Own,
) {
  return merge(
    {
      get disabled() {
        return field?.state.disabled ?? false;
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
    },
    own,
  );
}

/** `aria-describedby`, `aria-invalid` for a control inside a Field. */
export const fieldAria = (
  field: FieldContext | null,
  state: { disabled: boolean },
) => ({
  get "aria-describedby"() {
    return field?.describedBy();
  },
  get "aria-invalid"() {
    return field?.invalid() && !state.disabled ? "true" : undefined;
  },
});

/**
 * `aria-labelledby` like Base UI's useAriaLabelledBy: the explicit prop, the field label, or
 * else the `<label>` already associated with the hidden input, which gets an id if it lacks one.
 */
export function createLabelledBy(options: {
  explicit: () => string | undefined;
  ariaLabel: () => string | undefined;
  input: () => HTMLInputElement | undefined;
  enabled: () => boolean;
}) {
  const field = useField();
  const generated = useId();
  const [found, setFound] = createSignal<string>();
  createEffect(
    () => ({
      input: options.input(),
      skip:
        Boolean(options.explicit()) ||
        Boolean(field?.labelId()) ||
        Boolean(options.ariaLabel()?.trim()) ||
        !options.enabled(),
    }),
    ({ input, skip }) => {
      const label = skip ? undefined : findLabel(input);
      if (label && !label.id) label.id = generated;
      setFound(label?.id || undefined);
    },
  );
  return () =>
    options.explicit() ??
    (options.ariaLabel()?.trim() ? undefined : field?.labelId()) ??
    found();
}

function findLabel(input: HTMLInputElement | undefined) {
  if (!input) return undefined;
  const parent = input.parentElement;
  if (parent instanceof HTMLLabelElement) return parent;
  return input.labels?.[0];
}

export const visuallyHidden: JSX.CSSProperties = {
  "clip-path": "inset(50%)",
  overflow: "hidden",
  "white-space": "nowrap",
  border: "0",
  padding: "0",
  width: "1px",
  height: "1px",
  margin: "0",
  position: "fixed",
  top: "0",
  left: "0",
};

export const visuallyHiddenInput: JSX.CSSProperties = {
  ...visuallyHidden,
  margin: "-1px",
  position: "absolute",
  top: undefined,
  left: undefined,
};

/** Forwards a click to the hidden input with the original modifier keys. */
export function clickInput(
  input: HTMLInputElement | undefined,
  source: MouseEvent,
) {
  input?.dispatchEvent(
    new PointerEvent("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
      shiftKey: source.shiftKey,
      ctrlKey: source.ctrlKey,
      altKey: source.altKey,
      metaKey: source.metaKey,
    }),
  );
}

/** Enter on a checkbox or switch submits its form like a text input does. */
export function submitOnEnter(form: HTMLFormElement | null | undefined) {
  const submitter = form?.querySelector<HTMLElement>(
    "button:not([type]),button[type=submit],input[type=submit],input[type=image]",
  );
  if (submitter && !submitter.matches(":disabled")) submitter.click();
}

/**
 * Mount state for parts that animate out, like Base UI's useTransitionStatus: `starting` for the
 * first frame, `ending` until the element's animations finish. Only those timed events write.
 */
export function createPresence(
  present: () => boolean,
  element: () => Element | undefined,
) {
  const change = createMemo<{ present: boolean; count: number }>((previous) => {
    const now = present();
    if (!previous) return { present: now, count: 0 };
    return previous.present === now
      ? previous
      : { present: now, count: previous.count + 1 };
  });
  const [settled, setSettled] = createSignal(0);
  const pending = () => change().count > settled();
  const mounted = () => change().present || pending();
  const status = (): TransitionStatus =>
    pending() ? (change().present ? "starting" : "ending") : undefined;
  createEffect(
    () => ({ ...change(), node: element() }),
    ({ present: isPresent, count, node }) => {
      if (count === 0) return;
      requestAnimationFrame(() => {
        const animations =
          isPresent || !node ? [] : node.getAnimations({ subtree: true });
        void Promise.all(
          animations.map((animation) => animation.finished.catch(() => {})),
        ).then(() => setSettled((current) => Math.max(current, count)));
      });
    },
  );
  return { mounted, status };
}

export const transitionAttributes = (status: TransitionStatus) => ({
  "data-starting-style": status === "starting",
  "data-ending-style": status === "ending",
});

export const sameValue = (a: unknown, b: unknown) =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length &&
      a.every((item, index) => Object.is(item, b[index]))
    : Object.is(a, b);

export const isFilled = (value: unknown) =>
  value != null &&
  value !== "" &&
  value !== false &&
  !(Array.isArray(value) && value.length === 0);

export const serializeValue = (value: unknown): string => {
  if (value == null) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};
