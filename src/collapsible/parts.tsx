import type { JSX } from "@solidjs/web";
import { Show, createContext, merge, omit, useContext } from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import {
  collapsiblePanelProps,
  createCollapsible,
  withAnimationSuppressed,
  type Collapsible,
  type CollapsibleChangeDetails,
  type CollapsibleChangeReason,
} from "../internals/collapsible";
import { stableChildren } from "../internals/stable-children";
import {
  renderElement,
  transitionAttributes,
  type BaseProps,
  type TransitionStatus,
} from "../internals/render";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;

type CollapsibleContext = { collapsible: Collapsible; state: RootState };

const CollapsibleContext = createContext<CollapsibleContext | null>(null);

function useCollapsible(part: string) {
  const context = useContext(CollapsibleContext);
  if (!context)
    throw new Error(
      `Base UI: <Collapsible.${part}> must be placed within <Collapsible.Root>.`,
    );
  return context;
}

export type RootState = {
  open: boolean;
  disabled: boolean;
  transitionStatus: TransitionStatus;
};

const rootAttributes = {
  "data-open": (s: RootState) => s.open,
  "data-closed": (s: RootState) => !s.open,
  "data-disabled": (s: RootState) => s.disabled,
  ...transitionAttributes<RootState>(),
};

export type RootProps = Div &
  BaseProps<RootState> & {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean, details: CollapsibleChangeDetails) => void;
    disabled?: boolean;
  };

export function Root(props: RootProps) {
  const rest = omit(props, "open", "defaultOpen", "onOpenChange", "disabled");
  const collapsible = createCollapsible({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen ?? false,
    onOpenChange: (open, details) => props.onOpenChange?.(open, details),
    disabled: () => props.disabled ?? false,
  });
  const state: RootState = {
    get open() {
      return collapsible.open();
    },
    get disabled() {
      return collapsible.disabled();
    },
    get transitionStatus() {
      return collapsible.transitionStatus();
    },
  };
  return (
    <CollapsibleContext value={{ collapsible, state }}>
      {renderElement("div", stableChildren(rest), {
        state,
        attributes: rootAttributes,
      })}
    </CollapsibleContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = RootState;
  export type ChangeEventReason = CollapsibleChangeReason;
  export type ChangeEventDetails = CollapsibleChangeDetails;
}

export type TriggerState = RootState;
export type TriggerProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & { disabled?: boolean; nativeButton?: boolean };

export function Trigger(props: TriggerProps) {
  const context = useCollapsible("Trigger");
  const collapsible = context.collapsible;
  const rest = omit(props, "disabled", "nativeButton", ...BUTTON_HANDLERS);
  const disabled = () => props.disabled ?? collapsible.disabled();
  const button = buttonProps({
    disabled,
    native: () => props.nativeButton ?? true,
    props,
  });
  return renderElement("button", stableChildren(rest), {
    state: context.state,
    attributes: {
      "data-panel-open": (s) => s.open,
      "data-disabled": (s) => s.disabled,
      ...transitionAttributes<TriggerState>(),
    },
    props: merge(button, {
      get "aria-expanded"() {
        return collapsible.open() ? "true" : "false";
      },
      get "aria-controls"() {
        return collapsible.open() ? collapsible.panelId() : undefined;
      },
      onClick: (event: MouseEvent) => {
        button.onClick(event);
        if (!disabled()) collapsible.toggle(event);
      },
    }),
  });
}

export namespace Trigger {
  export type Props = TriggerProps;
  export type State = TriggerState;
}

export type PanelState = RootState;
export type PanelProps = Div &
  BaseProps<PanelState> & { hiddenUntilFound?: boolean; keepMounted?: boolean };

export function Panel(props: PanelProps) {
  const context = useCollapsible("Panel");
  const collapsible = context.collapsible;
  const rest = omit(props, "hiddenUntilFound", "keepMounted", "id", "style");
  const panel = collapsiblePanelProps(collapsible, {
    id: () => (typeof props.id === "string" ? props.id : undefined),
    hiddenUntilFound: () => props.hiddenUntilFound ?? false,
    cssVar: "collapsible",
  });
  const own = {
    get style() {
      return withAnimationSuppressed<PanelState>(
        props.style,
        () => collapsible.open() && collapsible.preventOpenAnimation(),
      );
    },
  };
  return (
    <Show
      when={
        props.keepMounted ||
        props.hiddenUntilFound ||
        collapsible.mounted() ||
        collapsible.open()
      }
    >
      {renderElement("div", stableChildren(merge(rest, own)), {
        state: context.state,
        attributes: rootAttributes,
        props: panel.props,
      })}
    </Show>
  );
}

export namespace Panel {
  export type Props = PanelProps;
  export type State = PanelState;
}
