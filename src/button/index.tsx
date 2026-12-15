import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { dataAttr } from "../utils/data";

export type ButtonProps = JSX.IntrinsicElements["button"] & {
  /** Keeps a disabled button in the tab order, for example while a request runs. */
  focusableWhenDisabled?: boolean;
};

/** A native button that knows Base UI's disabled states. */
export function Button(props: ButtonProps) {
  const rest = omit(props, "disabled", "focusableWhenDisabled");
  return (
    <button
      type="button"
      {...rest}
      disabled={props.disabled === true && !props.focusableWhenDisabled}
      aria-disabled={props.disabled ? "true" : undefined}
      data-disabled={dataAttr(props.disabled === true)}
    />
  );
}
