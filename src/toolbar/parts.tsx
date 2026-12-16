import type { JSX } from "@solidjs/web";
import { merge, omit, useContext } from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { renderElement, type BaseProps } from "../internals/render";
import {
  RovingContext,
  createRoving,
  useRovingItem,
} from "../internals/roving";
import { stableChildren } from "../internals/stable-children";
import { ToolbarContext, ToolbarGroupContext } from "../internals/toolbar";
import { Separator as SeparatorPart } from "../separator";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
export type ToolbarOrientation = "horizontal" | "vertical";

function useToolbar(part: string) {
  const context = useContext(ToolbarContext);
  if (!context)
    throw new Error(
      `Base UI: <Toolbar.${part}> must be placed within <Toolbar.Root>.`,
    );
  return context;
}

/** Toolbar disabled, its group disabled, or the part's own prop. */
function useDisabled(own: () => boolean | undefined) {
  const toolbar = useContext(ToolbarContext);
  const group = useContext(ToolbarGroupContext);
  return () =>
    (toolbar?.disabled() ?? false) ||
    (group?.disabled() ?? false) ||
    (own() ?? false);
}

export type RootState = { disabled: boolean; orientation: ToolbarOrientation };
export type RootProps = Div &
  BaseProps<RootState> & {
    disabled?: boolean;
    orientation?: ToolbarOrientation;
    loopFocus?: boolean;
  };

const baseAttributes = {
  "data-disabled": (s: RootState) => s.disabled,
  "data-orientation": (s: RootState) => s.orientation,
};

export function Root(props: RootProps) {
  const rest = omit(props, "disabled", "orientation", "loopFocus");
  const context: ToolbarContext = {
    disabled: () => props.disabled ?? false,
    orientation: () => props.orientation ?? "horizontal",
  };
  const roving = createRoving({
    orientation: context.orientation,
    loop: () => props.loopFocus ?? true,
    homeEnd: false,
  });
  const state: RootState = {
    get disabled() {
      return context.disabled();
    },
    get orientation() {
      return context.orientation();
    },
  };
  return (
    <ToolbarContext value={context}>
      <RovingContext value={roving}>
        {renderElement("div", stableChildren(rest), {
          state,
          attributes: baseAttributes,
          props: {
            role: "toolbar",
            get "aria-orientation"() {
              return context.orientation();
            },
            onKeyDown: roving.onKeyDown,
          },
        })}
      </RovingContext>
    </ToolbarContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = RootState;
  export type Orientation = ToolbarOrientation;
  export type ItemMetadata = {
    disabled: boolean;
    focusableWhenDisabled: boolean;
  };
}

export type GroupState = RootState;
export type GroupProps = Div & BaseProps<GroupState> & { disabled?: boolean };

export function Group(props: GroupProps) {
  const toolbar = useToolbar("Group");
  const rest = omit(props, "disabled");
  const disabled = () => toolbar.disabled() || (props.disabled ?? false);
  const state: GroupState = {
    get disabled() {
      return disabled();
    },
    get orientation() {
      return toolbar.orientation();
    },
  };
  return (
    <ToolbarGroupContext value={{ disabled }}>
      {renderElement("div", stableChildren(rest), {
        state,
        attributes: baseAttributes,
        props: { role: "group" },
      })}
    </ToolbarGroupContext>
  );
}

export namespace Group {
  export type Props = GroupProps;
  export type State = GroupState;
}

export type ItemState = RootState & { focusable: boolean };

const itemAttributes = {
  ...baseAttributes,
  "data-focusable": (s: ItemState) => s.focusable,
};

export type ButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<ItemState> & {
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
    nativeButton?: boolean;
  };

export function Button(props: ButtonProps) {
  const toolbar = useToolbar("Button");
  const rest = omit(
    props,
    "disabled",
    "focusableWhenDisabled",
    "nativeButton",
    ...BUTTON_HANDLERS,
  );
  const disabled = useDisabled(() => props.disabled);
  const focusable = () => props.focusableWhenDisabled ?? true;
  const roving = useRovingItem(() => disabled() && !focusable());
  const state: ItemState = {
    get disabled() {
      return disabled();
    },
    get orientation() {
      return toolbar.orientation();
    },
    get focusable() {
      return focusable();
    },
  };
  return renderElement("button", stableChildren(rest), {
    state,
    attributes: itemAttributes,
    props: merge(
      buttonProps({
        disabled,
        focusableWhenDisabled: focusable,
        native: () => props.nativeButton ?? true,
        props,
      }),
      roving?.props ?? {},
    ),
  });
}

export namespace Button {
  export type Props = ButtonProps;
  export type State = ItemState;
}

export type LinkState = { orientation: ToolbarOrientation };
export type LinkProps = Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  "class" | "style"
> &
  BaseProps<LinkState>;

export function Link(props: LinkProps) {
  const toolbar = useToolbar("Link");
  const roving = useRovingItem(() => false);
  const state: LinkState = {
    get orientation() {
      return toolbar.orientation();
    },
  };
  return renderElement("a", stableChildren(props), {
    state,
    attributes: { "data-orientation": (s) => s.orientation },
    props: roving?.props,
  });
}

export namespace Link {
  export type Props = LinkProps;
  export type State = LinkState;
}

export type InputProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<ItemState> & {
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
  };

export function Input(props: InputProps) {
  const toolbar = useToolbar("Input");
  const rest = omit(props, "disabled", "focusableWhenDisabled");
  const disabled = useDisabled(() => props.disabled);
  const focusable = () => props.focusableWhenDisabled ?? true;
  const roving = useRovingItem(() => disabled() && !focusable());
  const block = (event: Event) => {
    if (disabled()) event.preventDefault();
  };
  const state: ItemState = {
    get disabled() {
      return disabled();
    },
    get orientation() {
      return toolbar.orientation();
    },
    get focusable() {
      return focusable();
    },
  };
  return renderElement("input", rest, {
    state,
    attributes: itemAttributes,
    props: merge(roving?.props ?? {}, {
      get "aria-disabled"() {
        return disabled() ? "true" : undefined;
      },
      onClick: block,
      onPointerDown: block,
      onKeyDown: (event: KeyboardEvent) => {
        if (disabled() && focusable() && event.key !== "Tab")
          event.preventDefault();
      },
      onBeforeInput: block,
    }),
  });
}

export namespace Input {
  export type Props = InputProps;
  export type State = ItemState;
}

export type SeparatorProps = SeparatorPart.Props;

export function Separator(props: SeparatorProps) {
  const toolbar = useToolbar("Separator");
  return (
    <SeparatorPart
      orientation={
        toolbar.orientation() === "vertical" ? "horizontal" : "vertical"
      }
      {...props}
    />
  );
}

export namespace Separator {
  export type Props = SeparatorProps;
  export type State = SeparatorPart.State;
}
