import type { JSX } from "@solidjs/web";
import { BUTTON_HANDLERS } from "../internals/button";
import {
  Show,
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  useContext,
} from "solid-js";
import { CheckboxGroupContext } from "../checkbox-group/context";
import { useField, type FieldState } from "../internals/field";
import {
  controlState,
  createLabelledBy,
  createPresence,
  fieldAria,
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
  indeterminate: boolean;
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
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (
      checked: boolean,
      details: BaseChangeEventDetails<"none">,
    ) => void;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    indeterminate?: boolean;
    parent?: boolean;
    uncheckedValue?: string;
    inputRef?: JSX.Ref<HTMLInputElement>;
    nativeButton?: boolean;
  };

const RootContext = createContext<RootState | null>(null);

export function Root(props: RootProps) {
  const field = useField();
  const internals = useFieldInternals();
  const group = useContext(CheckboxGroupContext);
  const rest = omit(
    props,
    "id",
    "name",
    "form",
    "value",
    "checked",
    "defaultChecked",
    "onCheckedChange",
    "disabled",
    "readOnly",
    "required",
    "indeterminate",
    "parent",
    "uncheckedValue",
    "inputRef",
    "nativeButton",
    "aria-labelledby",
    ...BUTTON_HANDLERS,
  );
  const withParent = () => group?.allValues() !== undefined;
  const disabled = () =>
    (field?.disabled() ?? false) ||
    (group?.disabled() ?? false) ||
    (props.disabled ?? false);
  const readOnly = () => props.readOnly ?? false;
  const native = () => props.nativeButton ?? false;
  const name = () => field?.name() ?? props.name;
  const value = () => props.value ?? name();
  const rootId = useId();
  // A group owns its scope's control id, a Field.Item opens a scope the checkbox owns.
  const owns = () => !group || group.scope !== internals?.scope;
  const controlId = useControlId(() => props.id || undefined, owns);
  const [input, setInput] = createSignal<HTMLInputElement>();
  const [root, setRoot] = createSignal<HTMLElement>();
  const [local, setLocal] = createSignal(() => props.defaultChecked ?? false);

  const checked = () => {
    const item = value();
    if (group && !props.parent && item !== undefined)
      return group.value().includes(item);
    if (group && props.parent && withParent()) return group.parent.checked();
    return props.checked ?? local();
  };
  const indeterminate = () =>
    (group && props.parent && withParent()
      ? group.parent.indeterminate()
      : false) ||
    (props.indeterminate ?? false);

  const toggle = (next: boolean, event: Event) => {
    const details = eventDetails("none", event);
    props.onCheckedChange?.(next, details);
    if (details.isCanceled) return false;
    const item = value();
    if (group && props.parent && withParent()) group.parent.toggle(details);
    else if (group && item !== undefined) {
      if (withParent()) group.parent.childChange(item, next, details);
      else
        group.setValue(
          next
            ? [...group.value(), item]
            : group.value().filter((current) => current !== item),
          details,
        );
    }
    if (details.isCanceled) return false;
    setLocal(next);
    return true;
  };

  if (field)
    createEffect(
      () => !group && !disabled(),
      (on) =>
        on
          ? field.registerControl({ element: root, value: checked })
          : undefined,
    );
  if (internals)
    createEffect(
      () => (props.parent ? undefined : input()),
      (element) =>
        element ? internals.registerInput(element, root) : undefined,
    );
  if (group)
    createEffect(
      () => (props.parent ? undefined : value()),
      (item) =>
        item === undefined
          ? undefined
          : group.parent.registerChild(item, rootElementId, disabled),
    );
  createEffect(
    () => ({ element: input(), mixed: indeterminate(), on: checked() }),
    ({ element, mixed }) => {
      if (element) element.indeterminate = mixed;
    },
  );

  const labelledBy = createLabelledBy({
    explicit: () => props["aria-labelledby"] || undefined,
    ariaLabel: () => props["aria-label"] || undefined,
    input,
    enabled: () => !native(),
  });
  const rootElementId = () => (native() ? controlId() : rootId);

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
    get indeterminate() {
      return indeterminate();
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
      role: "checkbox",
      get id() {
        return rootElementId();
      },
      get "aria-checked"() {
        return indeterminate() ? "mixed" : checked() ? "true" : "false";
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
      get "aria-controls"() {
        return group && props.parent && withParent()
          ? group.parent.ariaControls()
          : undefined;
      },
      get "data-parent"() {
        return props.parent ? "" : undefined;
      },
    },
  );

  const element = () =>
    renderElement("span", rest, {
      state,
      attributes: (s) => checkedAttributes(s, s.indeterminate),
      props: ownProps,
    });

  return (
    <RootContext value={state}>
      {element()}
      <Show
        when={
          !checked() &&
          !group &&
          name() &&
          !props.parent &&
          props.uncheckedValue !== undefined
        }
      >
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
        name={props.parent ? undefined : name()}
        id={native() ? undefined : controlId()}
        value={
          props.value === undefined
            ? undefined
            : group
              ? checked()
                ? props.value
                : ""
              : props.value
        }
        style={name() ? visuallyHiddenInput : visuallyHidden}
        {...fieldAria(field, state)}
        onClick={inputClick({
          blocked: () => disabled() || readOnly(),
          change: toggle,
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

// Indicator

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
      "Base UI: CheckboxRootContext is missing. Checkbox parts must be placed within <Checkbox.Root>.",
    );
  const rest = omit(props, "keepMounted");
  const [element, setElement] = createSignal<HTMLElement>();
  const presence = createPresence(
    () => root.checked || root.indeterminate,
    element,
  );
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
          ...checkedAttributes(s, s.indeterminate),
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
