import type { JSX } from "@solidjs/web";
import {
  children,
  createEffect,
  createMemo,
  createSignal,
  merge,
  omit,
} from "solid-js";
import {
  createPopupStore,
  popupAttributes,
  popupState,
  positionerAttributes,
  positionerState,
  positionerStyle,
  type Align,
  type OpenChangeDetails,
  type OpenChangeReason,
  type PopupRootProps,
  type PopupState,
  type PositionerOptions,
  type PositionerState,
  type Side,
} from "./popup";
import {
  openAttributes,
  renderElement,
  transitionAttributes,
  type BaseProps,
  type TransitionStatus,
} from "./render";
import { eventDetails } from "./state";

export type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;

export type ChangeEventDetails = OpenChangeDetails & {
  /** Base UI keeps the popup mounted until `actions.unmount()`. Here the popup always stays mounted, so this does nothing. */
  preventUnmountOnClose: () => void;
};

export type Actions = { close: () => void; unmount: () => void };

export type AnchoredRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeEventDetails) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  actionsRef?: { current: Actions | null };
  triggerId?: string | null;
  defaultTriggerId?: string | null;
  children?: JSX.Element;
};

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export async function animationsFinished(element: Element) {
  await nextFrame();
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished.catch(() => {})),
  );
}

/**
 * Base UI's transition status, derived in a memo. Only frame and animation callbacks write, so
 * readers of `open` and the status update in one flush instead of tearing.
 */
export function createTransition(
  open: () => boolean,
  element: () => Element | undefined,
) {
  const [shown, setShown] = createSignal(false);
  let token = 0;
  createEffect(
    () => ({ isOpen: open(), target: element() }),
    ({ isOpen, target }) => {
      const current = ++token;
      if (isOpen)
        requestAnimationFrame(() => {
          if (current === token) setShown(true);
        });
      else if (target)
        void animationsFinished(target).then(() => {
          if (current === token) setShown(false);
        });
    },
  );
  const status = createMemo<TransitionStatus>(() => {
    if (open()) return shown() ? undefined : "starting";
    return shown() ? "ending" : undefined;
  });
  return { status, mounted: () => open() || shown() };
}

/**
 * A popup store for Popover, Tooltip and PreviewCard. Tracks the active trigger, the last change
 * reason and Base UI's `instant` type, and keeps focus where it is for reasons that must not move it.
 */
export function createAnchoredPopup(
  props: AnchoredRootProps,
  options: {
    dismissible?: () => boolean;
    returnsFocus: (reason: OpenChangeReason) => boolean;
    instant: (open: boolean, reason: OpenChangeReason) => string | undefined;
    onChange?: (open: boolean, reason: OpenChangeReason) => void;
    onComplete?: (open: boolean) => void;
  },
) {
  const [reason, setReason] = createSignal<OpenChangeReason>("none");
  const [instant, setInstant] = createSignal<string | undefined>();
  const [active, setActive] = createSignal<HTMLElement>();
  let openNow = false;
  let anchor: HTMLElement | undefined;
  const rootProps: PopupRootProps = {
    get open() {
      return props.open;
    },
    get defaultOpen() {
      return props.defaultOpen;
    },
    onOpenChange: (next, details) => {
      props.onOpenChange?.(
        next,
        Object.assign(details, { preventUnmountOnClose: () => {} }),
      );
      if (details.isCanceled) return;
      openNow = next;
      setReason(details.reason);
      setInstant(options.instant(next, details.reason));
      if (!next && !options.returnsFocus(details.reason))
        store.setTrigger(undefined);
      options.onChange?.(next, details.reason);
    },
    onOpenChangeComplete: (open) => {
      // Focus stayed put, now anchor again so a controlled reopen has a source.
      if (!open) closing = false;
      if (!open && anchor) store.setTrigger(anchor);
      options.onComplete?.(open);
      props.onOpenChangeComplete?.(open);
    },
  };
  const store = createPopupStore(rootProps, {
    dismissible: options.dismissible,
  });
  const transition = createTransition(store.open, store.popup);
  // The core returns focus to the trigger after any close that left focus on the body, which a
  // focus opened popup must not take as a new focus.
  let closing = false;
  createEffect(
    () => store.open(),
    (open) => {
      if (openNow && !open) closing = true;
      openNow = open;
    },
  );
  const actions: Actions = {
    close: () => store.setOpen(false, eventDetails("imperative-action")),
    unmount: () => {},
  };
  createEffect(
    () => props.actionsRef,
    (ref) => {
      if (ref) ref.current = actions;
    },
  );
  return {
    store,
    transition,
    reason,
    instant,
    active,
    isOpen: () => openNow,
    isClosing: () => closing,
    /** Opens from `trigger`, which becomes the anchor and the focus return target. */
    /** Called from each trigger's ref, the first one anchors a popup opened without a trigger. */
    register: (trigger: HTMLElement) => {
      if (anchor) return;
      anchor = trigger;
      setActive(trigger);
      store.setTrigger(trigger);
    },
    open: (trigger: HTMLElement | undefined, details: OpenChangeDetails) => {
      if (trigger) {
        anchor = trigger;
        setActive(trigger);
        store.setTrigger(trigger);
      }
      return store.setOpen(true, details);
    },
    close: (details: OpenChangeDetails) => store.setOpen(false, details),
    openedBy: (element: Element | undefined) =>
      store.open() && element !== undefined && active() === element,
  };
}

export type AnchoredPopup = ReturnType<typeof createAnchoredPopup>;

/**
 * renderElement with children resolved once. A merged prop read tracks every function source,
 * so without this a state attribute change re-runs the children getter and rebuilds the subtree.
 */
export function renderPart<State>(
  tag: string,
  props: BaseProps<State> & { children?: JSX.Element },
  options: Parameters<typeof renderElement<State>>[2],
) {
  if (!("children" in props)) return renderElement(tag, props, options);
  const resolved = children(() => props.children);
  const own = merge(omit(props, "children"), {
    get children() {
      return resolved();
    },
  });
  return renderElement(tag, own, options);
}

/** Like a spread, but keeps getters of `extra` lazy so reactive props stay reactive. */
export const withGetters = <T extends object>(base: T, extra: object): T =>
  Object.defineProperties(base, Object.getOwnPropertyDescriptors(extra));

// Positioner

export type AnchoredPositionerState = PositionerState & {
  instant: string | undefined;
};
export type AnchoredPositionerProps = Div &
  BaseProps<AnchoredPositionerState> &
  PositionerOptions & {
    anchor?: unknown;
    collisionBoundary?: unknown;
    collisionPadding?: unknown;
    sticky?: boolean;
    arrowPadding?: number;
    disableAnchorTracking?: boolean;
  };

const positionerKeys = [
  "side",
  "sideOffset",
  "align",
  "alignOffset",
  "collisionAvoidance",
  "positionMethod",
  "anchor",
  "collisionBoundary",
  "collisionPadding",
  "sticky",
  "arrowPadding",
  "disableAnchorTracking",
] as const;

/** The core style, except a centered popup spans the whole row, since a `center` track caps its width at the anchor's. */
export function anchoredStyle(
  props: PositionerOptions,
  defaultSide: Side,
  defaultAlign: Align = "center",
): JSX.CSSProperties {
  const side = props.side ?? defaultSide;
  const align = props.align ?? defaultAlign;
  const style = positionerStyle({
    side,
    align,
    sideOffset: props.sideOffset ?? 0,
    alignOffset: props.alignOffset ?? 0,
    collisionAvoidance: props.collisionAvoidance,
    positionMethod: props.positionMethod,
  });
  const area = style["position-area"];
  if (align === "center" && typeof area === "string")
    style["position-area"] = area.replace(/ center$/, " span-all");
  return style;
}

export function renderPositioner(
  popup: AnchoredPopup,
  props: AnchoredPositionerProps,
  defaultSide: Side,
  internal: Record<string, unknown> = {},
) {
  const store = popup.store;
  const rest = omit(props, ...positionerKeys);
  const base = positionerState(store);
  const state: AnchoredPositionerState = {
    get open() {
      return base.open;
    },
    get side() {
      return base.side;
    },
    get align() {
      return base.align;
    },
    anchorHidden: false,
    get instant() {
      return popup.instant();
    },
  };
  return renderPart("div", rest, {
    state,
    attributes: {
      ...positionerAttributes,
      "data-instant": (s) => s.instant,
    },
    props: withGetters(
      {
        id: store.id,
        popover: "manual",
        role: "presentation",
        ref: store.setPositioner,
        get style() {
          return anchoredStyle(props, defaultSide);
        },
      },
      internal,
    ),
  });
}

// Popup

export type AnchoredPopupState = PopupState & { instant: string | undefined };

export function anchoredPopupState(popup: AnchoredPopup): AnchoredPopupState {
  const base = popupState(popup.store);
  return {
    get open() {
      return base.open;
    },
    get side() {
      return base.side;
    },
    get align() {
      return base.align;
    },
    get transitionStatus() {
      return popup.transition.status();
    },
    get instant() {
      return popup.instant();
    },
  };
}

export function renderBackdrop(
  popup: AnchoredPopup,
  props: Div & BaseProps<PopupState>,
) {
  const state = anchoredPopupState(popup);
  return renderPart("div", props, {
    state,
    attributes: {
      ...openAttributes<PopupState>(),
      ...transitionAttributes<PopupState>(),
    },
    props: {
      role: "presentation",
      get hidden() {
        return !popup.transition.mounted();
      },
      style: { position: "fixed", inset: "0" },
    },
  });
}

export function renderPopup(
  popup: AnchoredPopup,
  props: Div & BaseProps<AnchoredPopupState>,
  internal: Record<string, unknown> = {},
) {
  return renderPart("div", props, {
    state: anchoredPopupState(popup),
    attributes: {
      ...popupAttributes,
      "data-instant": (s: AnchoredPopupState) => s.instant,
    },
    props: withGetters(
      {
        id: `${popup.store.id}-popup`,
        tabindex: -1,
        ref: popup.store.setPopup,
      },
      internal,
    ),
  });
}

// Arrow

export type ArrowState = {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
};

export function renderArrow(
  popup: AnchoredPopup,
  props: Div & BaseProps<ArrowState>,
) {
  const store = popup.store;
  const state: ArrowState = {
    get open() {
      return store.open();
    },
    get side() {
      return store.side();
    },
    get align() {
      return store.align();
    },
    uncentered: false,
  };
  return renderPart("div", props, {
    state,
    attributes: {
      ...openAttributes<ArrowState>(),
      "data-side": (s) => s.side,
      "data-align": (s) => s.align,
    },
    props: {
      "aria-hidden": "true",
      ref: store.setArrow,
      get style() {
        return store.arrowStyle();
      },
    },
  });
}

// Viewport

export type ViewportState = {
  activationDirection: string | undefined;
  transitioning: boolean;
  instant: string | undefined;
};

/** Base UI animates between the contents of several triggers. One anchor per open popup here, so the current content stays put. */
export function renderViewport(
  popup: AnchoredPopup,
  props: Div & BaseProps<ViewportState>,
) {
  const rest = omit(props, "children");
  const state: ViewportState = {
    activationDirection: undefined,
    transitioning: false,
    get instant() {
      return popup.instant();
    },
  };
  const inner = <div data-current="">{props.children}</div>;
  return renderElement("div", rest, {
    state,
    attributes: { "data-instant": (s) => s.instant },
    props: { children: inner },
  });
}

export type PortalProps = Div & {
  container?: unknown;
  keepMounted?: boolean;
  children?: JSX.Element;
};

/** The positioner is a top layer popover, so the portal only passes its children through. */
export function Portal(props: PortalProps) {
  return <>{props.children}</>;
}

/** Interaction type of the event that opened or closed a popup, like Base UI's `InteractionType`. */
export type InteractionType = "mouse" | "touch" | "pen" | "keyboard" | "";

export const interactionType = (event: Event | undefined): InteractionType => {
  if (!event) return "";
  if (event instanceof KeyboardEvent) return "keyboard";
  if (event instanceof PointerEvent && event.pointerType)
    return event.pointerType === "mouse" ||
      event.pointerType === "touch" ||
      event.pointerType === "pen"
      ? event.pointerType
      : "mouse";
  if (event instanceof MouseEvent)
    return event.detail === 0 ? "keyboard" : "mouse";
  return "";
};
