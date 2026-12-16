import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, omit, onSettled } from "solid-js";
import { fieldAttributes, useField, type FieldState } from "../internals/field";
import { controlState, useFieldInternals } from "../internals/form";
import { renderElement, type BaseProps } from "../internals/render";
import {
  CheckboxGroupContext,
  type CheckboxGroupChangeEventDetails,
} from "./context";

export type CheckboxGroupProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "style"
> &
  BaseProps<FieldState> & {
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (
      value: string[],
      details: CheckboxGroupChangeEventDetails,
    ) => void;
    allValues?: string[];
    disabled?: boolean;
  };

type Child = { value: string; id: () => string; disabled: () => boolean };

/** Provides a shared state to a series of checkboxes. */
export function CheckboxGroup(props: CheckboxGroupProps) {
  const field = useField();
  const scope = useFieldInternals()?.scope;
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "allValues",
    "disabled",
  );
  const disabled = () =>
    (field?.disabled() ?? false) || (props.disabled ?? false);
  const [local, setLocal] = createSignal<string[]>(
    () => props.defaultValue ?? [],
  );
  const value = () => props.value ?? local();
  const setValue = (
    next: string[],
    details: CheckboxGroupChangeEventDetails,
  ) => {
    props.onValueChange?.(next, details);
    if (!details.isCanceled) setLocal(next);
  };

  // The group is the field's control and takes its name from `aria-labelledby`.
  if (scope) onSettled(() => scope.registerControlId(() => null));

  const [children, setChildren] = createSignal<Child[]>([]);
  let remembered: string[] | undefined;
  let status: "on" | "off" | "mixed" = "mixed";
  const all = () => props.allValues ?? [];
  const isDisabled = (item: string) =>
    children().some((child) => child.value === item && child.disabled());
  const parent: CheckboxGroupContext["parent"] = {
    checked: () => value().length === all().length,
    indeterminate: () => value().length !== all().length && value().length > 0,
    ariaControls: () =>
      all()
        .flatMap((item) =>
          children()
            .filter((child) => child.value === item)
            .map((child) => child.id()),
        )
        .join(" ") || undefined,
    toggle: (details) => {
      const before = remembered ?? value();
      // Disabled checkboxes keep their state.
      const none = all().filter(
        (item) => isDisabled(item) && before.includes(item),
      );
      const every = all().filter(
        (item) => !isDisabled(item) || before.includes(item),
      );
      if (before.length === every.length || before.length === 0) {
        setValue(value().length === every.length ? none : every, details);
        return;
      }
      const next =
        status === "mixed" ? "on" : status === "on" ? "off" : "mixed";
      setValue(next === "on" ? every : next === "off" ? none : before, details);
      if (!details.isCanceled) status = next;
    },
    childChange: (item, checked, details) => {
      const next = value().filter((current) => current !== item);
      if (checked) next.push(item);
      setValue(next, details);
      if (details.isCanceled) return;
      remembered = next;
      status = "mixed";
    },
    registerChild: (item, id, childDisabled) => {
      const child: Child = { value: item, id, disabled: childDisabled };
      setChildren((current) => [...current, child]);
      return () =>
        setChildren((current) => current.filter((entry) => entry !== child));
    },
  };

  if (field)
    createEffect(disabled, (off) =>
      off
        ? undefined
        : field.registerControl({ element: () => undefined, value }),
    );

  const state = controlState(field, {
    get disabled() {
      return disabled();
    },
  });

  return (
    <CheckboxGroupContext
      value={{
        value,
        setValue,
        allValues: () => props.allValues,
        disabled,
        scope,
        parent,
      }}
    >
      {renderElement("div", rest, {
        state,
        attributes: fieldAttributes,
        props: {
          role: "group",
          get "aria-labelledby"() {
            return field?.labelId();
          },
          get "aria-describedby"() {
            return field?.describedBy();
          },
        },
      })}
    </CheckboxGroupContext>
  );
}

export namespace CheckboxGroup {
  export type Props = CheckboxGroupProps;
  export type State = FieldState;
  export type ChangeEventReason = "none";
  export type ChangeEventDetails = CheckboxGroupChangeEventDetails;
}
