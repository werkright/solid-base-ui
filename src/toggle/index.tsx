import type { JSX } from "@solidjs/web";
import { createSignal, omit } from "solid-js";
import { useToggleGroup } from "../toggle-group/context";
import { dataAttr } from "../utils/data";

export type ToggleProps = Omit<JSX.IntrinsicElements["button"], "value"> & {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  /** Identifies the toggle inside a ToggleGroup. */
  value?: string;
};

/** A two state button. Inside a ToggleGroup the group owns the pressed state. */
export function Toggle(props: ToggleProps) {
  const rest = omit(
    props,
    "pressed",
    "defaultPressed",
    "onPressedChange",
    "value",
    "onClick",
  );
  const group = useToggleGroup();
  const [local, setLocal] = createSignal(() => props.defaultPressed ?? false);
  const pressed = () =>
    group && props.value !== undefined
      ? group.isPressed(props.value)
      : (props.pressed ?? local());
  const disabled = () =>
    props.disabled === true || (group?.disabled() ?? false);
  const onClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
    if (typeof props.onClick === "function") props.onClick(event);
    if (event.defaultPrevented || disabled()) return;
    if (group && props.value !== undefined) group.toggle(props.value);
    else {
      setLocal(!pressed());
      props.onPressedChange?.(!pressed());
    }
  };
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled()}
      aria-pressed={pressed() ? "true" : "false"}
      data-pressed={dataAttr(pressed())}
      data-disabled={dataAttr(disabled())}
      onClick={onClick}
    />
  );
}
