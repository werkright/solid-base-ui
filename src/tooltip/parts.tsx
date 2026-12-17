import type { JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  onCleanup,
  useContext,
} from "solid-js";
import {
  PopupHandle,
  createAnchoredPopup,
  useTriggerRegistration,
  arrowState,
  renderArrow,
  renderPopup,
  renderPositioner,
  renderViewport,
  useHandleTarget,
  withPayload,
  type Actions as PopupActions,
  type AnchoredPopup,
  type AnchoredPopupState,
  type AnchoredPositionerProps,
  type AnchoredPositionerState,
  type AnchoredRootProps,
  type ArrowState,
  type ChangeEventDetails as AnchoredChangeEventDetails,
  type Div,
  type ViewportState,
} from "../internals/anchored-popup";
import {
  createDismiss,
  createHoverIntent,
  focusVisible,
} from "../internals/hover-intent";
import {
  Portal as PopupPortal,
  type OpenChangeReason,
  type PortalProps,
  type PortalState,
} from "../internals/popup";
import { renderElement, type BaseProps } from "../internals/render";
import { eventDetails, useId } from "../internals/state";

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

type CursorAxis = "none" | "x" | "y" | "both";

type TooltipContext = {
  popup: AnchoredPopup;
  group: DelayGroup | null;
  disabled: () => boolean;
  hoverablePopup: () => boolean;
  hover: { current: ReturnType<typeof createHoverIntent> | null };
  instantPhase: () => boolean;
  trackCursorAxis: () => CursorAxis;
  /** Moves the anchor to the pointer along the tracked axis. */
  track: (event: PointerEvent, trigger: HTMLElement) => void;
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

// Handle

/** Connects detached `Tooltip.Trigger` parts with a `Tooltip.Root` and controls it imperatively. */
export class Handle<Payload = unknown> extends PopupHandle<
  TooltipContext,
  Payload
> {}

export function createHandle<Payload = unknown>(): Handle<Payload> {
  return new Handle<Payload>();
}

export type RootProps<Payload = unknown> = AnchoredRootProps<Payload> & {
  disabled?: boolean;
  disableHoverablePopup?: boolean;
  trackCursorAxis?: CursorAxis;
  handle?: Handle<Payload>;
};

export function Root<Payload = unknown>(props: RootProps<Payload>) {
  const group = useContext(DelayGroupContext);
  const instantPhase = () =>
    group !== null &&
    ((group.current !== null &&
      group.current !== popup &&
      group.current.store.open()) ||
      performance.now() - group.closedAt < group.timeout());
  // Like Base UI, a disabled tooltip is closed, derived so it closes in the same flush.
  let wasDisabled = false;
  const effectiveProps = merge(props, {
    get open() {
      return props.disabled ? false : props.open;
    },
    get defaultOpen() {
      if (props.disabled) wasDisabled = true;
      return wasDisabled ? false : props.defaultOpen;
    },
  });
  const popup: AnchoredPopup = createAnchoredPopup(effectiveProps, {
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
  // Disabling closes through the derived props above, this only tells the app, so a controlled
  // tooltip does not show again once enabled.
  let shown = false;
  createEffect(
    () => (props.disabled ? null : popup.store.open()),
    (open) => {
      if (open === null && shown)
        props.onOpenChange?.(
          false,
          Object.assign(eventDetails("none"), {
            preventUnmountOnClose: () => {},
          }),
        );
      shown = open ?? false;
    },
  );
  // Anchor positioning needs an element, so a fixed box follows the pointer.
  let cursor: HTMLDivElement | undefined;
  onCleanup(() => cursor?.remove());
  const tooltip: TooltipContext = {
    popup,
    group,
    disabled: () => props.disabled ?? false,
    hoverablePopup: () =>
      !props.disableHoverablePopup && props.trackCursorAxis !== "both",
    hover: { current: null },
    instantPhase,
    trackCursorAxis: () => props.trackCursorAxis ?? "none",
    track: (event, trigger) => {
      const axis = tooltip.trackCursorAxis();
      if (axis === "none") return;
      const rect = trigger.getBoundingClientRect();
      const x = axis !== "y";
      const y = axis !== "x";
      cursor ??= document.createElement("div");
      cursor.setAttribute("aria-hidden", "true");
      cursor.style.cssText = `position:fixed;pointer-events:none;left:${x ? event.clientX : rect.left}px;top:${y ? event.clientY : rect.top}px;width:${x ? 0 : rect.width}px;height:${y ? 0 : rect.height}px`;
      if (!cursor.isConnected) document.body.append(cursor);
      if (popup.store.trigger() !== cursor) popup.store.setTrigger(cursor);
    },
  };
  createEffect(
    () => props.handle,
    (handle) =>
      handle?.attach(tooltip, {
        open: (id) => popup.openTrigger(id),
        close: () => popup.close(eventDetails("imperative-action")),
        isOpen: () => popup.store.open(),
      }),
  );
  createDismiss({
    active: () => popup.store.open(),
    inside: (target) =>
      Boolean(
        popup.store.positioner()?.contains(target) ||
        popup.triggers.contains(target),
      ),
    onDismiss: (reason, event) => popup.close(eventDetails(reason, event)),
  });
  return (
    <TooltipContext value={tooltip}>
      {withPayload(props.children, popup.payload)}
    </TooltipContext>
  );
}

export namespace Root {
  export type Props<Payload = unknown> = RootProps<Payload>;
  export type State = Record<string, never>;
  export type ChangeEventDetails = AnchoredChangeEventDetails;
  export type ChangeEventReason = OpenChangeReason;
  export type Actions = PopupActions;
}

// Trigger

export type TriggerState = { open: boolean };
export type TriggerProps<Payload = unknown> = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & {
    delay?: number;
    closeDelay?: number;
    closeOnClick?: boolean;
    disabled?: boolean;
    handle?: Handle<Payload>;
    payload?: Payload;
  };

export function Trigger<Payload = unknown>(props: TriggerProps<Payload>) {
  const context = useContext(TooltipContext);
  if (!context && !("handle" in props))
    throw new Error(
      "Base UI: <Tooltip.Trigger> must be placed within <Tooltip.Root> or get a handle.",
    );
  const target = useHandleTarget(() => props.handle, context);
  const rest = omit(
    props,
    "delay",
    "closeDelay",
    "closeOnClick",
    "disabled",
    "handle",
    "payload",
    "id",
  );
  const fallbackId = useId("tooltip-trigger");
  const id = () => props.id || fallbackId;
  const [element, setElement] = createSignal<HTMLElement>();
  let node: HTMLElement | undefined;
  useTriggerRegistration(
    () => target()?.popup.triggers,
    id,
    element,
    () => props.payload,
  );
  const disabled = () => props.disabled ?? target()?.disabled() ?? false;
  const closeOnClick = () => props.closeOnClick ?? true;
  const group = () => target()?.group ?? null;
  const openedHere = () => target()?.popup.openedBy(node) ?? false;
  let lastMove: PointerEvent | undefined;
  const hover = createHoverIntent({
    enabled: () => !disabled(),
    delay: () =>
      target()?.instantPhase()
        ? 0
        : (props.delay ?? group()?.delay() ?? OPEN_DELAY),
    closeDelay: () => props.closeDelay ?? group()?.closeDelay() ?? 0,
    isOpen: openedHere,
    reference: () => node,
    floating: () => {
      const tooltip = target();
      return tooltip?.hoverablePopup()
        ? tooltip.popup.store.positioner()
        : undefined;
    },
    onOpen: (event) => {
      const tooltip = target();
      if (!tooltip || !node) return;
      tooltip.hover.current = hover;
      tooltip.popup.open(
        id(),
        node,
        eventDetails("trigger-hover", event, node),
      );
      tooltip.track(lastMove ?? event, node);
    },
    onClose: (event) => {
      if (openedHere())
        target()?.popup.close(eventDetails("trigger-hover", event));
    },
  });
  const press = (event: MouseEvent) => {
    if (!closeOnClick()) return;
    hover.cancel();
    if (openedHere())
      target()?.popup.close(eventDetails("trigger-press", event, node));
  };
  const state: TriggerState = {
    get open() {
      return openedHere();
    },
  };
  const own = merge(hover.reference, {
    get id() {
      return id();
    },
    ref: (el: HTMLElement) => {
      node = el;
      setElement(el);
    },
    get "data-base-ui-tooltip-trigger"() {
      return disabled() ? undefined : "";
    },
    onPointerMove: (event: PointerEvent) => {
      lastMove = event;
      if (node && openedHere()) target()?.track(event, node);
    },
    onFocus: (event: FocusEvent) => {
      const tooltip = target();
      if (disabled() || !node || !tooltip || tooltip.popup.isClosing()) return;
      if (!focusVisible(node)) return;
      tooltip.hover.current = hover;
      tooltip.popup.open(
        id(),
        node,
        eventDetails("trigger-focus", event, node),
      );
    },
    onBlur: (event: FocusEvent) => {
      hover.cancel();
      if (openedHere())
        target()?.popup.close(eventDetails("trigger-focus", event));
    },
    onPointerDown: press,
    onClick: (event: MouseEvent) => {
      if (event.detail === 0) press(event);
    },
  });
  return renderElement("button", rest, {
    state,
    attributes: {
      "data-popup-open": (s) => s.open,
      "data-trigger-disabled": () => disabled(),
    },
    props: own,
  });
}

export namespace Trigger {
  export type Props<Payload = unknown> = TriggerProps<Payload>;
  export type State = TriggerState;
}

// Portal, Positioner, Popup, Arrow, Viewport

export function Portal(props: Portal.Props) {
  return <PopupPortal {...props} />;
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = PortalState;
}

export type PositionerProps = AnchoredPositionerProps;

export function Positioner(props: PositionerProps) {
  const tooltip = useTooltip("Positioner");
  const source = {
    store: tooltip.popup.store,
    instant: () =>
      tooltip.trackCursorAxis() === "none"
        ? tooltip.popup.instant()
        : "tracking-cursor",
  };
  return renderPositioner(source, props, "top", {
    get inert() {
      return tooltip.hoverablePopup() ? undefined : true;
    },
    onPointerEnter: (event: PointerEvent) => {
      if (tooltip.hoverablePopup())
        tooltip.hover.current?.floating.onPointerEnter(event);
    },
    onPointerLeave: (event: PointerEvent) => {
      if (tooltip.hoverablePopup())
        tooltip.hover.current?.floating.onPointerLeave(event);
    },
  });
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

export type TooltipArrowState = ArrowState & { instant: string | undefined };
export type ArrowProps = Div & BaseProps<TooltipArrowState>;

export function Arrow(props: ArrowProps) {
  const popup = useTooltip("Arrow").popup;
  const state: TooltipArrowState = merge(arrowState(popup.store), {
    get instant() {
      return popup.instant();
    },
  });
  return renderArrow(popup.store, props, state, {
    "data-instant": (s) => s.instant,
  });
}

export namespace Arrow {
  export type Props = ArrowProps;
  export type State = TooltipArrowState;
}

export function Viewport(props: Div & BaseProps<ViewportState>) {
  return renderViewport(useTooltip("Viewport").popup, props);
}

export namespace Viewport {
  export type Props = Div & BaseProps<ViewportState>;
  export type State = ViewportState;
}
