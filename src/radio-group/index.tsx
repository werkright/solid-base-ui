import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, merge, omit, useContext } from "solid-js";
import { fieldAttributes, useField, type FieldState } from "../internals/field";
import { FieldsetContext, controlState, fieldAria } from "../internals/form";
import { renderElement, type BaseProps } from "../internals/render";
import {
  RadioGroupContext,
  type RadioGroupChangeEventDetails,
  type RegisteredRadio,
} from "./context";

export type RadioGroupState = FieldState & {
  readOnly: boolean;
  required: boolean;
};

export type RadioGroupProps<Value = unknown> = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "style"
> &
  BaseProps<RadioGroupState> & {
    value?: Value;
    defaultValue?: Value;
    onValueChange?: (
      value: Value,
      details: RadioGroupChangeEventDetails,
    ) => void;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    form?: string;
    inputRef?: JSX.Ref<HTMLInputElement>;
  };

const STEP: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

const applyRef = (ref: unknown, element: HTMLInputElement): void => {
  if (typeof ref === "function") ref(element);
  else if (Array.isArray(ref))
    for (const entry of ref) applyRef(entry, element);
};

const byPosition = (a: Node, b: Node) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/** Provides a shared state to a series of radio buttons. */
export function RadioGroup<Value = unknown>(props: RadioGroupProps<Value>) {
  const field = useField();
  const fieldset = useContext(FieldsetContext);
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "disabled",
    "readOnly",
    "required",
    "name",
    "form",
    "inputRef",
  );
  const disabled = () =>
    (field?.disabled() ?? false) || (props.disabled ?? false);
  const readOnly = () => props.readOnly ?? false;
  const [local, setLocal] = createSignal<Value | undefined>(
    () => props.defaultValue,
  );
  const value = () => (props.value !== undefined ? props.value : local());
  const [radios, setRadios] = createSignal<RegisteredRadio[]>([]);
  const enabled = () =>
    radios()
      .filter((radio) => radio.element() && !radio.disabled())
      .map((radio) => ({ radio, element: radio.element()! }))
      .toSorted((a, b) => byPosition(a.element, b.element));
  const tabStop = () => {
    const list = enabled();
    const current = list.find(({ radio }) => radio.value() === value());
    return (current ?? list[0])?.element;
  };

  if (field)
    createEffect(
      () => !disabled(),
      (on) =>
        on
          ? field.registerControl({
              element: tabStop,
              value: () => value() ?? null,
            })
          : undefined,
    );

  createEffect(
    () => ({ input: tabStop()?.nextElementSibling, ref: props.inputRef }),
    ({ input, ref }) => {
      if (input instanceof HTMLInputElement) applyRef(ref, input);
    },
  );

  const state: RadioGroupState = controlState(field, {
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

  const context: RadioGroupContext = {
    value,
    setValue: (next, details) => {
      // Radio values come from Radio.Root, the caller declares their type as `Value`.
      const typed = next as Value;
      props.onValueChange?.(typed, details);
      if (details.isCanceled) return false;
      setLocal(() => typed);
      return true;
    },
    disabled,
    readOnly,
    required: () => props.required ?? false,
    name: () => field?.name() ?? props.name,
    form: () => props.form,
    tabStop,
    register: (radio) => {
      setRadios((list) => [...list, radio]);
      return () => setRadios((list) => list.filter((entry) => entry !== radio));
    },
  };

  const ownProps = merge(fieldAria(field, state), {
    role: "radiogroup",
    get "aria-required"() {
      return props.required ? "true" : undefined;
    },
    get "aria-disabled"() {
      return disabled() ? "true" : undefined;
    },
    get "aria-readonly"() {
      return readOnly() ? "true" : undefined;
    },
    get "aria-labelledby"() {
      return field?.labelId() ?? fieldset?.legendId();
    },
    onKeyDown: (event: KeyboardEvent) => {
      const step = STEP[event.key];
      if (!step || event.ctrlKey || event.altKey || event.metaKey) return;
      const list = enabled().map((entry) => entry.element);
      if (!list.length) return;
      event.preventDefault();
      const index = list.findIndex(
        (element) => element === document.activeElement,
      );
      const horizontal =
        event.key === "ArrowLeft" || event.key === "ArrowRight";
      const rtl =
        horizontal &&
        event.currentTarget instanceof Element &&
        getComputedStyle(event.currentTarget).direction === "rtl";
      const move = rtl ? -step : step;
      const next =
        list[(Math.max(index, 0) + move + list.length) % list.length];
      next?.focus();
      if (!readOnly()) next?.click();
    },
    onFocusOut: (event: FocusEvent) => {
      const group = event.currentTarget;
      if (
        !field ||
        !(group instanceof Element) ||
        (event.relatedTarget instanceof Node &&
          group.contains(event.relatedTarget))
      )
        return;
      field.setTouched(true);
      field.setFocused(false);
      if (field.validationMode() === "onBlur") field.validate();
    },
  });

  return (
    <RadioGroupContext value={context}>
      {renderElement("div", rest, {
        state,
        attributes: (s) => ({
          ...Object.fromEntries(
            Object.entries(fieldAttributes).map(([key, read]) => [
              key,
              read(s),
            ]),
          ),
          "data-readonly": s.readOnly,
          "data-required": s.required,
        }),
        props: ownProps,
      })}
    </RadioGroupContext>
  );
}

export namespace RadioGroup {
  export type Props<Value = unknown> = RadioGroupProps<Value>;
  export type State = RadioGroupState;
  export type ChangeEventReason = "none";
  export type ChangeEventDetails = RadioGroupChangeEventDetails;
}
