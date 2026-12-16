import type { JSX } from "@solidjs/web";
import { createSignal, merge, omit, useContext } from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { renderElement, type BaseProps } from "../internals/render";
import { useRovingItem } from "../internals/roving";
import { stableChildren } from "../internals/stable-children";
import {
  eventDetails,
  useId,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";
import { ToggleGroupContext } from "../internals/toolbar";

export type ToggleState = { pressed: boolean; disabled: boolean };
export type ToggleChangeEventDetails = BaseChangeEventDetails<"none">;

export type ToggleProps<Value extends string = string> = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled" | "value" | "type" | "form"
> &
  BaseProps<ToggleState> & {
    pressed?: boolean;
    defaultPressed?: boolean;
    disabled?: boolean;
    onPressedChange?: (
      pressed: boolean,
      details: BaseChangeEventDetails<"none">,
    ) => void;
    value?: Value;
    nativeButton?: boolean;
  };

export function Toggle<Value extends string = string>(
  props: ToggleProps<Value>,
) {
  const group = useContext(ToggleGroupContext);
  const rest = omit(
    props,
    "pressed",
    "defaultPressed",
    "disabled",
    "onPressedChange",
    "value",
    "nativeButton",
    ...BUTTON_HANDLERS,
  );
  const fallbackValue = useId("toggle");
  const value = (): string => props.value || fallbackValue;
  const disabled = () =>
    (props.disabled ?? false) || (group?.disabled() ?? false);
  const [local, setLocal] = createSignal(() => props.defaultPressed ?? false);
  const pressed = () =>
    group ? group.value().includes(value()) : (props.pressed ?? local());
  const button = buttonProps({
    disabled,
    native: () => props.nativeButton ?? true,
    props,
  });
  // Inside a group the toggle is one stop of the group's (or toolbar's) arrow key focus.
  const roving = group ? useRovingItem(disabled) : null;
  const state: ToggleState = {
    get pressed() {
      return pressed();
    },
    get disabled() {
      return disabled();
    },
  };
  return renderElement("button", stableChildren(rest), {
    state,
    attributes: {
      "data-pressed": (s) => s.pressed,
      "data-disabled": (s) => s.disabled,
    },
    props: merge(button, roving?.props ?? {}, {
      get "aria-pressed"() {
        return pressed() ? "true" : "false";
      },
      onClick: (event: MouseEvent) => {
        button.onClick(event);
        if (disabled()) return;
        const next = !pressed();
        const details = eventDetails("none", event);
        props.onPressedChange?.(next, details);
        if (details.isCanceled) return;
        group?.setGroupValue(value(), next, details);
        if (!details.isCanceled) setLocal(next);
      },
    }),
  });
}

export namespace Toggle {
  export type State = ToggleState;
  export type Props<Value extends string = string> = ToggleProps<Value>;
  export type ChangeEventReason = "none";
  export type ChangeEventDetails = ToggleChangeEventDetails;
}
