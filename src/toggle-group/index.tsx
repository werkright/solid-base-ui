import type { JSX } from "@solidjs/web";
import { createSignal, omit } from "solid-js";
import { dataAttr } from "../utils/data";
import { ToggleGroupContext } from "./context";

export type ToggleGroupProps = JSX.IntrinsicElements["div"] & {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Several toggles may be pressed at once, otherwise pressing one releases the others. */
  multiple?: boolean;
  disabled?: boolean;
  orientation?: "horizontal" | "vertical";
};

const KEYS: Record<string, -1 | 1> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** Toggles sharing one value, arrow keys move between them like Base UI's roving focus. */
export function ToggleGroup(props: ToggleGroupProps) {
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "multiple",
    "disabled",
    "orientation",
    "onKeyDown",
  );
  const [local, setLocal] = createSignal(() => props.defaultValue ?? []);
  const value = () => props.value ?? local();
  const context: ToggleGroupContext = {
    isPressed: (item) => value().includes(item),
    toggle: (item) => {
      const current = value();
      const next = current.includes(item)
        ? current.filter((v) => v !== item)
        : props.multiple
          ? [...current, item]
          : [item];
      setLocal(next);
      props.onValueChange?.(next);
    },
    disabled: () => props.disabled ?? false,
  };
  const onKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (
    event,
  ) => {
    if (typeof props.onKeyDown === "function") props.onKeyDown(event);
    const step = KEYS[event.key];
    if (!step) return;
    const buttons = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "button:not(:disabled)",
      ),
    ];
    const index = buttons.findIndex(
      (button) => button === document.activeElement,
    );
    if (index === -1) return;
    event.preventDefault();
    buttons[(index + step + buttons.length) % buttons.length]?.focus();
  };
  return (
    <ToggleGroupContext value={context}>
      <div
        role="group"
        {...rest}
        data-orientation={props.orientation ?? "horizontal"}
        data-disabled={dataAttr(props.disabled)}
        onKeyDown={onKeyDown}
      />
    </ToggleGroupContext>
  );
}
