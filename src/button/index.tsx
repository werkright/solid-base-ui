import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { renderElement, type BaseProps } from "../internals/render";

export type ButtonState = { disabled: boolean };

export type ButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled" | "type"
> &
  BaseProps<ButtonState> & {
    disabled?: boolean;
    type?: "button" | "submit" | "reset";
    /** Keeps the button focusable while disabled, for example while a request runs. */
    focusableWhenDisabled?: boolean;
    /** Set to false when `render` produces something other than a `<button>`. */
    nativeButton?: boolean;
  };

export function Button(props: ButtonProps) {
  const rest = omit(props, "disabled", "focusableWhenDisabled", "nativeButton", ...BUTTON_HANDLERS);
  const state: ButtonState = {
    get disabled() {
      return props.disabled ?? false;
    },
  };
  return renderElement("button", rest, {
    state,
    attributes: { "data-disabled": (s) => s.disabled },
    props: buttonProps({
      disabled: () => props.disabled ?? false,
      focusableWhenDisabled: () => props.focusableWhenDisabled ?? false,
      native: () => props.nativeButton ?? true,
      type: () => props.type,
      props,
    }),
  });
}

export namespace Button {
  export type Props = ButtonProps;
  export type State = ButtonState;
}
