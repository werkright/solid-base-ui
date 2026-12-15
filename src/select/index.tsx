import type { JSX } from "@solidjs/web";
import { Dynamic } from "@solidjs/web";
import { omit } from "solid-js";
import { useField } from "../field";
import { dataAttr } from "../utils/data";

type RootProps = Omit<JSX.IntrinsicElements["select"], "onChange"> & {
  onValueChange?: (value: string) => void;
};

/**
 * A native select. Browsers with customizable select (`appearance: base-select`) render the
 * Trigger, Value and the option markup, the others fall back to their own control.
 */
function Root(props: RootProps) {
  const field = useField();
  const rest = omit(props, "onValueChange");
  return (
    <select
      id={field?.controlId}
      aria-invalid={field?.invalid() ? "true" : undefined}
      disabled={field?.disabled()}
      data-disabled={dataAttr(field?.disabled() || props.disabled === true)}
      {...rest}
      onChange={(event) => props.onValueChange?.(event.currentTarget.value)}
    />
  );
}

/** The button inside the select that opens the picker. */
function Trigger(props: JSX.IntrinsicElements["button"]) {
  return <button {...props} />;
}

/** Mirrors the chosen option's content inside the Trigger. */
function Value(props: JSX.HTMLAttributes<HTMLElement>) {
  return <Dynamic component="selectedcontent" {...props} />;
}

function Item(props: JSX.IntrinsicElements["option"]) {
  return <option {...props} />;
}

function Group(props: JSX.IntrinsicElements["optgroup"]) {
  return <optgroup {...props} />;
}

export const Select = { Root, Trigger, Value, Item, Group };
