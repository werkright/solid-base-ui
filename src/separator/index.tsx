import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { renderElement, type BaseProps } from "../internals/render";

export type Orientation = "horizontal" | "vertical";
export type SeparatorState = { orientation: Orientation };

export type SeparatorProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "style"
> &
  BaseProps<SeparatorState> & { orientation?: Orientation };

export function Separator(props: SeparatorProps) {
  const rest = omit(props, "orientation");
  const state: SeparatorState = {
    get orientation() {
      return props.orientation ?? "horizontal";
    },
  };
  return renderElement("div", rest, {
    state,
    attributes: { "data-orientation": (s) => s.orientation },
    props: {
      role: "separator",
      get "aria-orientation"() {
        return state.orientation;
      },
    },
  });
}

export namespace Separator {
  export type Props = SeparatorProps;
  export type State = SeparatorState;
}
