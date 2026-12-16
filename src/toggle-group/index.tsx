import type { JSX } from "@solidjs/web";
import { createSignal, omit, useContext } from "solid-js";
import { renderElement, type BaseProps } from "../internals/render";
import { RovingContext, createRoving } from "../internals/roving";
import { stableChildren } from "../internals/stable-children";
import type { ChangeEventDetails as BaseChangeEventDetails } from "../internals/state";
import {
  ToggleGroupContext,
  ToolbarContext,
  ToolbarGroupContext,
} from "../internals/toolbar";

export type Orientation = "horizontal" | "vertical";
export type ToggleGroupChangeEventDetails = BaseChangeEventDetails<"none">;
export type ToggleGroupState = {
  disabled: boolean;
  multiple: boolean;
  orientation: Orientation;
};

export type ToggleGroupProps<Value extends string = string> = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "style"
> &
  BaseProps<ToggleGroupState> & {
    value?: readonly Value[];
    defaultValue?: readonly Value[];
    /** A method, so handlers typed for a narrower value are accepted. */
    onValueChange?(
      groupValue: string[],
      details: BaseChangeEventDetails<"none">,
    ): void;
    disabled?: boolean;
    orientation?: Orientation;
    loopFocus?: boolean;
    multiple?: boolean;
  };

export function ToggleGroup<Value extends string = string>(
  props: ToggleGroupProps<Value>,
) {
  const toolbar = useContext(ToolbarContext);
  const toolbarGroup = useContext(ToolbarGroupContext);
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "disabled",
    "orientation",
    "loopFocus",
    "multiple",
  );
  const [local, setLocal] = createSignal<readonly string[]>(
    () => props.defaultValue ?? [],
  );
  const value = (): readonly string[] => props.value ?? local();
  const disabled = () =>
    (toolbar?.disabled() ?? false) ||
    (toolbarGroup?.disabled() ?? false) ||
    (props.disabled ?? false);
  const orientation = () => props.orientation ?? "horizontal";
  const context: ToggleGroupContext = {
    value,
    disabled,
    setGroupValue: (entry, pressed, details) => {
      const current = value();
      const next = props.multiple
        ? pressed
          ? [...current, entry]
          : current.filter((item) => item !== entry)
        : pressed
          ? [entry]
          : [];
      props.onValueChange?.(next, details);
      if (!details.isCanceled) setLocal(next);
    },
  };
  // Inside a toolbar the toggles join the toolbar's focus group.
  const roving = toolbar
    ? null
    : createRoving({
        orientation,
        loop: () => props.loopFocus ?? true,
        homeEnd: true,
      });
  const state: ToggleGroupState = {
    get disabled() {
      return disabled();
    },
    get multiple() {
      return props.multiple ?? false;
    },
    get orientation() {
      return orientation();
    },
  };
  const element = () =>
    renderElement("div", stableChildren(rest), {
      state,
      attributes: {
        "data-disabled": (s) => s.disabled,
        "data-orientation": (s) => s.orientation,
        "data-multiple": (s) => s.multiple,
      },
      props: { role: "group", onKeyDown: roving?.onKeyDown },
    });
  return (
    <ToggleGroupContext value={context}>
      {roving ? (
        <RovingContext value={roving}>{element()}</RovingContext>
      ) : (
        element()
      )}
    </ToggleGroupContext>
  );
}

export namespace ToggleGroup {
  export type State = ToggleGroupState;
  export type Props<Value extends string = string> = ToggleGroupProps<Value>;
  export type ChangeEventReason = "none";
  export type ChangeEventDetails = ToggleGroupChangeEventDetails;
}
