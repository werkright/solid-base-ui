import type { JSX } from "@solidjs/web";
import { createContext, createEffect, omit, useContext } from "solid-js";
import {
  Portal as AnchoredPortal,
  createAnchoredPopup,
  renderArrow,
  renderPopup,
  renderPositioner,
  renderViewport,
  type AnchoredPopup,
  type AnchoredPopupState,
  type AnchoredPositionerProps,
  type AnchoredPositionerState,
  type AnchoredRootProps,
  type ArrowState,
  type ChangeEventDetails as AnchoredChangeEventDetails,
  type Actions as PopupActions,
  type Div,
  type PortalProps,
  type ViewportState,
  renderPart,
} from "../internals/anchored-popup";
import {
  createDismiss,
  createHoverIntent,
  focusVisible,
} from "../internals/hover-intent";
import type { OpenChangeReason } from "../internals/popup";
import { type BaseProps } from "../internals/render";
import { eventDetails } from "../internals/state";

const OPEN_DELAY = 600;

// Provider

type DelayGroup = {
  delay: () => number | undefined;
  closeDelay: () => number | undefined;
  timeout: () => number;
  current: AnchoredPopup | null;
  closedAt: number;
};

const DelayGroupContext = createContext<DelayGroup | null>(null);

export type ProviderProps = {
  children?: JSX.Element;
  delay?: number;
  closeDelay?: number;
  timeout?: number;
};

/** Shares delays between tooltips, and opens the next one at once while a tooltip is or just was open. */
export function Provider(props: ProviderProps) {
  const group: DelayGroup = {
    delay: () => props.delay,
    closeDelay: () => props.closeDelay,
    timeout: () => props.timeout ?? 400,
    current: null,
    closedAt: -Infinity,
  };
  return <DelayGroupContext value={group}>{props.children}</DelayGroupContext>;
}

export namespace Provider {
  export type Props = ProviderProps;
  export type State = Record<string, never>;
}

// Root

type TooltipContext = {
  popup: AnchoredPopup;
  group: DelayGroup | null;
  disabled: () => boolean;
  hoverablePopup: () => boolean;
  hover: { current: ReturnType<typeof createHoverIntent> | null };
  instantPhase: () => boolean;
};

const TooltipContext = createContext<TooltipContext | null>(null);

function useTooltip(part: string): TooltipContext {
  const tooltip = useContext(TooltipContext);
  if (!tooltip)
    throw new Error(
      `Base UI: <Tooltip.${part}> must be placed within <Tooltip.Root>.`,
    );
  return tooltip;
}

export type RootProps = AnchoredRootProps & {
  disabled?: boolean;
  disableHoverablePopup?: boolean;
  trackCursorAxis?: "none" | "x" | "y" | "both";
  handle?: unknown;
};

export function Root(props: RootProps) {
  const group = useContext(DelayGroupContext);
  const instantPhase = () =>
    group !== null &&
    ((group.current !== null && group.current !== popup) ||
      performance.now() - group.closedAt < group.timeout());
  const popup: AnchoredPopup = createAnchoredPopup(props, {
    // Tooltips never take a CloseWatcher, which would also close an open menu or popover.
    dismissible: () => false,
    returnsFocus: () => false,
    instant: (open, reason) => {
      if (open)
        return instantPhase()
          ? "delay"
          : reason === "trigger-focus"
            ? "focus"
            : undefined;
      if (reason === "none") return "delay";
      return reason === "trigger-press" || reason === "escape-key"
        ? "dismiss"
        : undefined;
    },
    onChange: (open) => {
      if (!group) return;
      if (open) {
        if (group.current && group.current !== popup)
          group.current.close(eventDetails("none"));
        group.current = popup;
      } else if (group.current === popup) {
        group.current = null;
        group.closedAt = performance.now();
      }
    },
  });
  const tooltip: TooltipContext = {
    popup,
    group,
    disabled: () => props.disabled ?? false,
    hoverablePopup: () => !props.disableHoverablePopup,
    hover: { current: null },
    instantPhase,
  };
  createEffect(
    () => tooltip.disabled() && popup.store.open(),
    (close) => {
      if (close) popup.close(eventDetails("none"));
    },
  );
  createDismiss({
    active: () => popup.store.open(),
    inside: (target) =>
      Boolean(
        popup.store.positioner()?.contains(target) ||
        popup.active()?.contains(target),
      ),
    onDismiss: (reason, event) => popup.close(eventDetails(reason, event)),
  });
  return <TooltipContext value={tooltip}>{props.children}</TooltipContext>;
}

export namespace Root {
  export type Props = RootProps;
  export type State = Record<string, never>;
  export type ChangeEventDetails = AnchoredChangeEventDetails;
  export type ChangeEventReason = OpenChangeReason;
  export type Actions = PopupActions;
}

// Trigger

export type TriggerState = { open: boolean };
export type TriggerProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & {
    delay?: number;
    closeDelay?: number;
    closeOnClick?: boolean;
    disabled?: boolean;
    handle?: unknown;
    payload?: unknown;
  };

export function Trigger(props: TriggerProps) {
  const tooltip = useTooltip("Trigger");
  const popup = tooltip.popup;
  const group = tooltip.group;
  const rest = omit(
    props,
    "delay",
    "closeDelay",
    "closeOnClick",
    "disabled",
    "handle",
    "payload",
  );
  let element: HTMLElement | undefined;
  const disabled = () => props.disabled ?? tooltip.disabled();
  const closeOnClick = () => props.closeOnClick ?? true;
  const closeDelay = () => props.closeDelay ?? group?.closeDelay() ?? 0;
  const hover = createHoverIntent({
    enabled: () => !disabled(),
    delay: () =>
      tooltip.instantPhase()
        ? 0
        : (props.delay ?? group?.delay() ?? OPEN_DELAY),
    closeDelay,
    isOpen: popup.isOpen,
    reference: () => element,
    floating: () =>
      tooltip.hoverablePopup() ? popup.store.positioner() : undefined,
    onOpen: (event) => {
      tooltip.hover.current = hover;
      popup.open(element, eventDetails("trigger-hover", event, element));
    },
    onClose: (event) => popup.close(eventDetails("trigger-hover", event)),
  });
  const press = (event: MouseEvent) => {
    if (!closeOnClick()) return;
    hover.cancel();
    if (popup.store.open())
      popup.close(eventDetails("trigger-press", event, element));
  };
  const state: TriggerState = {
    get open() {
      return popup.openedBy(element);
    },
  };
  return renderPart("button", rest, {
    state,
    attributes: {
      "data-popup-open": (s) => s.open,
      "data-trigger-disabled": () => disabled(),
    },
    props: {
      ref: (el: HTMLElement) => {
        element = el;
        popup.register(el);
      },
      get "data-base-ui-tooltip-trigger"() {
        return disabled() ? undefined : "";
      },
      ...hover.reference,
      onFocus: (event: FocusEvent) => {
        if (disabled() || !element || popup.isClosing()) return;
        if (!focusVisible(element)) return;
        tooltip.hover.current = hover;
        popup.open(element, eventDetails("trigger-focus", event, element));
      },
      onBlur: (event: FocusEvent) => {
        hover.cancel();
        if (popup.openedBy(element))
          popup.close(eventDetails("trigger-focus", event));
      },
      onPointerDown: press,
      onClick: (event: MouseEvent) => {
        if (event.detail === 0) press(event);
      },
    },
  });
}

export namespace Trigger {
  export type Props = TriggerProps;
  export type State = TriggerState;
}

// Portal, Positioner, Popup, Arrow, Viewport

export function Portal(props: PortalProps) {
  return <AnchoredPortal {...props} />;
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = Record<string, never>;
}

export type PositionerProps = AnchoredPositionerProps & {
  trackCursorAxis?: unknown;
};

export function Positioner(props: PositionerProps) {
  const tooltip = useTooltip("Positioner");
  return renderPositioner(
    tooltip.popup,
    omit(props, "trackCursorAxis"),
    "top",
    {
      onPointerEnter: (event: PointerEvent) => {
        if (tooltip.hoverablePopup())
          tooltip.hover.current?.floating.onPointerEnter(event);
      },
      onPointerLeave: (event: PointerEvent) => {
        if (tooltip.hoverablePopup())
          tooltip.hover.current?.floating.onPointerLeave(event);
      },
    },
  );
}

export namespace Positioner {
  export type Props = PositionerProps;
  export type State = AnchoredPositionerState;
}

export type PopupProps = Div & BaseProps<AnchoredPopupState>;

export function Popup(props: PopupProps) {
  return renderPopup(useTooltip("Popup").popup, props);
}

export namespace Popup {
  export type Props = PopupProps;
  export type State = AnchoredPopupState;
}

export function Arrow(props: Div & BaseProps<ArrowState>) {
  return renderArrow(useTooltip("Arrow").popup, props);
}

export namespace Arrow {
  export type Props = Div & BaseProps<ArrowState>;
  export type State = ArrowState;
}

export function Viewport(props: Div & BaseProps<ViewportState>) {
  return renderViewport(useTooltip("Viewport").popup, props);
}

export namespace Viewport {
  export type Props = Div & BaseProps<ViewportState>;
  export type State = ViewportState;
}
