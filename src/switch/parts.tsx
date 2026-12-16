import type { JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  useContext,
} from "solid-js";
import { useField, type FieldState } from "../internals/field";
import {
  controlState,
  createLabelledBy,
  fieldAria,
  useControlId,
  useFieldInternals,
  visuallyHidden,
  visuallyHiddenInput,
} from "../internals/form";
import { BUTTON_HANDLERS } from "../internals/button";
import { renderElement, type BaseProps } from "../internals/render";
import {
  eventDetails,
  useId,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";
import {
  checkedAttributes,
  inputClick,
  toggleProps,
} from "../internals/toggle";

export type RootState = FieldState & {
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
};

export type RootProps = Omit<
  JSX.HTMLAttributes<HTMLSpanElement>,
  "class" | "style" | "onChange"
> &
  BaseProps<RootState> & {
    id?: string;
    name?: string;
    form?: string;
    value?: string;
    uncheckedValue?: string;
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (
      checked: boolean,
      details: BaseChangeEventDetails<"none">,
    ) => void;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    inputRef?: JSX.Ref<HTMLInputElement>;
    nativeButton?: boolean;
  };

const RootContext = createContext<RootState | null>(null);

export function Root(props: RootProps) {
  const field = useField();
  const internals = useFieldInternals();
  const rest = omit(
    props,
    "id",
    "name",
    "form",
    "value",
    "uncheckedValue",
    "checked",
    "defaultChecked",
    "onCheckedChange",
    "disabled",
    "readOnly",
    "required",
    "inputRef",
    "nativeButton",
    "aria-labelledby",
    ...BUTTON_HANDLERS,
  );
  const disabled = () =>
    (field?.disabled() ?? false) || (props.disabled ?? false);
  const readOnly = () => props.readOnly ?? false;
  const native = () => props.nativeButton ?? false;
  const name = () => field?.name() ?? props.name;
  const rootId = useId();
  const controlId = useControlId(() => props.id || undefined);
  const [input, setInput] = createSignal<HTMLInputElement>();
  const [root, setRoot] = createSignal<HTMLElement>();
  const [local, setLocal] = createSignal(() => props.defaultChecked ?? false);
  const checked = () => props.checked ?? local();

  const change = (next: boolean, event: Event) => {
    const details = eventDetails("none", event);
    props.onCheckedChange?.(next, details);
    if (details.isCanceled) return false;
    setLocal(next);
    return true;
  };

  if (field)
    createEffect(
      () => !disabled(),
      (on) =>
        on
          ? field.registerControl({ element: root, value: checked })
          : undefined,
    );
  if (internals)
    createEffect(input, (element) =>
      element ? internals.registerInput(element, root) : undefined,
    );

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
      return props.required ?? false;
    },
  });

  const ownProps = merge(
    toggleProps({
      field,
      disabled,
      readOnly,
      native,
      input,
      enterSubmits: true,
      props,
      ownBlur: () => true,
    }),
    fieldAria(field, state),
    {
      ref: setRoot,
      role: "switch",
      get id() {
        return native() ? controlId() : rootId;
      },
      get "aria-checked"() {
        return checked() ? "true" : "false";
      },
      get "aria-readonly"() {
        return readOnly() ? "true" : undefined;
      },
      get "aria-required"() {
        return props.required ? "true" : undefined;
      },
      get "aria-labelledby"() {
        return labelledBy();
      },
    },
  );

  return (
    <RootContext value={state}>
      {renderElement("span", rest, {
        state,
        attributes: (s) => checkedAttributes(s),
        props: ownProps,
      })}
      <Show when={!checked() && name() && props.uncheckedValue !== undefined}>
        <input
          type="hidden"
          form={props.form}
          name={name()}
          value={props.uncheckedValue}
          disabled={disabled()}
        />
      </Show>
      <input
        ref={[setInput, props.inputRef]}
        type="checkbox"
        tabindex={-1}
        aria-hidden="true"
        checked={checked()}
        disabled={disabled()}
        required={props.required ?? false}
        form={props.form}
        name={name()}
        id={native() ? undefined : controlId()}
        value={props.value}
        style={name() ? visuallyHiddenInput : visuallyHidden}
        {...fieldAria(field, state)}
        onClick={inputClick({
          blocked: () => disabled() || readOnly(),
          change,
          checked,
        })}
        onFocus={() => root()?.focus()}
      />
    </RootContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = RootState;
  export type ChangeEventReason = "none";
  export type ChangeEventDetails = BaseChangeEventDetails<"none">;
}

export type ThumbProps = Omit<
  JSX.HTMLAttributes<HTMLSpanElement>,
  "class" | "style"
> &
  BaseProps<RootState>;

export function Thumb(props: ThumbProps) {
  const state = useContext(RootContext);
  if (!state)
    throw new Error(
      "Base UI: SwitchRootContext is missing. Switch parts must be placed within <Switch.Root>.",
    );
  return renderElement("span", props, {
    state,
    attributes: (s) => checkedAttributes(s),
  });
}

export namespace Thumb {
  export type Props = ThumbProps;
  export type State = RootState;
}
