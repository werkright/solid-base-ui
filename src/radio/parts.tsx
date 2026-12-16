import type { JSX } from "@solidjs/web";
import { BUTTON_HANDLERS } from "../internals/button";
import {
  Show,
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  onSettled,
  useContext,
} from "solid-js";
import { useField, type FieldState } from "../internals/field";
import {
  controlState,
  createLabelledBy,
  createPresence,
  fieldAria,
  serializeValue,
  transitionAttributes,
  useControlId,
  useFieldInternals,
  visuallyHidden,
  visuallyHiddenInput,
} from "../internals/form";
import {
  renderElement,
  type BaseProps,
  type TransitionStatus,
} from "../internals/render";
import { eventDetails, useId } from "../internals/state";
import {
  checkedAttributes,
  inputClick,
  toggleProps,
} from "../internals/toggle";
import { RadioGroupContext } from "../radio-group/context";

export type RootState = FieldState & {
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
};

export type RootProps<Value = unknown> = Omit<
  JSX.HTMLAttributes<HTMLSpanElement>,
  "class" | "style"
> &
  BaseProps<RootState> & {
    value: Value;
    id?: string;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    inputRef?: JSX.Ref<HTMLInputElement>;
    nativeButton?: boolean;
  };

const RootContext = createContext<RootState | null>(null);

export function Root<Value = unknown>(props: RootProps<Value>) {
  const field = useField();
  const internals = useFieldInternals();
  const group = useContext(RadioGroupContext);
  const rest = omit(
    props,
    "value",
    "id",
    "disabled",
    "readOnly",
    "required",
    "inputRef",
    "nativeButton",
    "aria-labelledby",
    ...BUTTON_HANDLERS,
  );
  const disabled = () =>
    (field?.disabled() ?? false) ||
    (group?.disabled() ?? false) ||
    (props.disabled ?? false);
  const readOnly = () =>
    (group?.readOnly() ?? false) || (props.readOnly ?? false);
  const required = () =>
    (group?.required() ?? false) || (props.required ?? false);
  const native = () => props.nativeButton ?? false;
  const checked = () =>
    group ? group.value() === props.value : props.value === "";
  const rootId = useId();
  const inputId = useControlId(() => props.id || undefined);
  const [input, setInput] = createSignal<HTMLInputElement>();
  const [root, setRoot] = createSignal<HTMLElement>();
  let rootElement: HTMLElement | undefined;
  // Set after render, the tab stop read in the same spread would feed back into the ref write.
  onSettled(() => {
    setRoot(rootElement);
  });

  if (group)
    onSettled(() =>
      group.register({ element: root, value: () => props.value, disabled }),
    );
  if (internals)
    createEffect(input, (element) =>
      element ? internals.registerInput(element, root) : undefined,
    );

  const change = (_: boolean, event: MouseEvent) => {
    if (!group || checked()) return true;
    if (!group.setValue(props.value, eventDetails("none", event))) return false;
    field?.setTouched(true);
    return true;
  };

  const labelledBy = createLabelledBy({
    explicit: () => props["aria-labelledby"] || undefined,
    ariaLabel: () => props["aria-label"] || undefined,
    input,
    enabled: () => !native(),
  });

  const state: RootState = controlState(field, {
    get checked() {
      return checked();
    },
    get disabled() {
      return disabled();
    },
    get readOnly() {
      return readOnly();
    },
    get required() {
      return required();
    },
  });

  const base = toggleProps({
    field,
    disabled,
    readOnly,
    native,
    input,
    enterSubmits: false,
    props,
    ownBlur: () => !group,
  });

  const ownProps = merge(base, fieldAria(field, state), {
    ref: (element: HTMLElement) => (rootElement = element),
    role: "radio",
    get tabindex() {
      if (!group || native()) return base.tabindex;
      return !disabled() && group.tabStop() === root() ? 0 : -1;
    },
    get id() {
      return native() ? inputId() : rootId;
    },
    get "aria-checked"() {
      return checked() ? "true" : "false";
    },
    get "aria-labelledby"() {
      return labelledBy();
    },
    get "data-composite-item-active"() {
      return group && checked() ? "" : undefined;
    },
  });

  return (
    <RootContext value={state}>
      {renderElement("span", rest, {
        state,
        attributes: (s) => checkedAttributes(s),
        props: ownProps,
      })}
      <input
        ref={[setInput, props.inputRef]}
        type="radio"
        tabindex={-1}
        aria-hidden="true"
        checked={checked()}
        disabled={disabled()}
        required={required()}
        readonly={readOnly()}
        form={group?.form()}
        name={group?.name()}
        id={native() ? undefined : inputId()}
        value={
          props.value === undefined ? undefined : serializeValue(props.value)
        }
        style={group?.name() ? visuallyHiddenInput : visuallyHidden}
        {...fieldAria(field, state)}
        onClick={inputClick({
          blocked: () => disabled() || readOnly() || props.value === undefined,
          change,
          checked,
        })}
        onFocus={() => root()?.focus()}
      />
    </RootContext>
  );
}

export namespace Root {
  export type Props<Value = unknown> = RootProps<Value>;
  export type State = RootState;
}

export type IndicatorState = RootState & { transitionStatus: TransitionStatus };
export type IndicatorProps = Omit<
  JSX.HTMLAttributes<HTMLSpanElement>,
  "class" | "style"
> &
  BaseProps<IndicatorState> & { keepMounted?: boolean };

export function Indicator(props: IndicatorProps) {
  const root = useContext(RootContext);
  if (!root)
    throw new Error(
      "Base UI: RadioRootContext is missing. Radio parts must be placed within <Radio.Root>.",
    );
  const rest = omit(props, "keepMounted");
  const [element, setElement] = createSignal<HTMLElement>();
  const presence = createPresence(() => root.checked, element);
  const state: IndicatorState = merge(root, {
    get transitionStatus() {
      return presence.status();
    },
  });
  return (
    <Show when={props.keepMounted || presence.mounted()}>
      {renderElement("span", rest, {
        state,
        attributes: (s) => ({
          ...checkedAttributes(s),
          ...transitionAttributes(s.transitionStatus),
        }),
        props: { ref: setElement },
      })}
    </Show>
  );
}

export namespace Indicator {
  export type Props = IndicatorProps;
  export type State = IndicatorState;
}
