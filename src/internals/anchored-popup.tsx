import type { JSX } from "@solidjs/web";
import {
  Show,
  createEffect,
  createMemo,
  createSignal,
  merge,
  omit,
  onCleanup,
} from "solid-js";
import {
  createPopupStore,
  popupAttributes,
  positionerAttributes,
  positionerStyle,
  type Align,
  type OpenChangeDetails,
  type OpenChangeReason,
  type PopupRootProps,
  type PopupState,
  type PopupStore,
  type PositionerOptions,
  type PositionerState,
  type Side,
} from "./popup";
import {
  openAttributes,
  renderElement,
  transitionAttributes,
  type BaseProps,
  type StateAttributes,
  type TransitionStatus,
} from "./render";
import { createControllable, eventDetails } from "./state";

export type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;

export type ChangeEventDetails = OpenChangeDetails & {
  /** Keeps the closing popup mounted until `actionsRef.current.unmount()` runs. */
  preventUnmountOnClose: () => void;
};

export type Actions = { close: () => void; unmount: () => void };

// Method syntax keeps the parameter bivariant, so typed children accept the untyped payload.
export type PayloadChildren<Payload> = {
  bivarianceHack(arg: { payload: Payload | undefined }): JSX.Element;
}["bivarianceHack"];

export type AnchoredRootProps<Payload = unknown> = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeEventDetails) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  actionsRef?: { current: Actions | null };
  triggerId?: string | null;
  defaultTriggerId?: string | null;
  children?: JSX.Element | PayloadChildren<Payload>;
};

/** Root children may be a function of the active trigger's payload. Call it inside JSX. */
export function withPayload(
  children: JSX.Element | PayloadChildren<unknown> | undefined,
  payload: () => unknown,
): JSX.Element {
  if (typeof children !== "function") return children;
  return children({
    get payload() {
      return payload();
    },
  });
}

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

/** Base UI's transition status for a part that opens apart from its popup store. */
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
 * Base UI's `preventUnmountOnClose()` and `actions.unmount()`. The store hides a closing popup
 * once its animations finish, so an endless empty animation holds it until `unmount` ends it.
 */
export function createUnmountHold(element: () => Element | undefined) {
  let hold: Animation | undefined;
  const release = () => {
    hold?.cancel();
    hold = undefined;
  };
  return {
    prevent: () => {
      release();
      hold = element()?.animate([], { duration: 2 ** 31 });
    },
    release,
    unmount: () => {
      release();
      for (const animation of element()?.getAnimations({ subtree: true }) ?? [])
        try {
          animation.finish();
        } catch {
          animation.cancel();
        }
    },
  };
}

export type HandleApi = {
  open: (triggerId: string) => void;
  close: () => void;
  isOpen: () => boolean;
};

/**
 * Connects detached triggers with a root and controls it imperatively. Plain state without
 * signals, since handles usually live at module scope.
 */
export class PopupHandle<Target, Payload = unknown> {
  declare readonly "~payload"?: Payload;
  #target: Target | undefined;
  #api: HandleApi | undefined;
  #listeners = new Set<(target: Target | undefined) => void>();

  /** The attached root's context. */
  get target() {
    return this.#target;
  }

  attach(target: Target, api: HandleApi) {
    this.#target = target;
    this.#api = api;
    for (const listener of this.#listeners) listener(target);
    return () => {
      if (this.#target !== target) return;
      this.#target = undefined;
      this.#api = undefined;
      for (const listener of this.#listeners) listener(undefined);
    };
  }

  subscribe(listener: (target: Target | undefined) => void) {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  /** Opens the popup anchored to the trigger with this id. */
  open(triggerId: string) {
    this.#api?.open(triggerId);
  }

  close() {
    this.#api?.close();
  }

  get isOpen() {
    return this.#api?.isOpen() ?? false;
  }
}

/** The root a trigger belongs to: the one attached to its handle, else the surrounding one. */
export function useHandleTarget<Target, Payload>(
  handle: () => PopupHandle<Target, Payload> | undefined,
  context: Target | null,
) {
  const [attached, setAttached] = createSignal<Target | undefined>(
    () => handle()?.target,
    { ownedWrite: true },
  );
  createEffect(handle, (current) =>
    current?.subscribe((next) => setAttached(() => next)),
  );
  return () => (handle() ? attached() : (context ?? undefined));
}

export type TriggerEntry = { element: HTMLElement; payload: () => unknown };

/**
 * The open state, triggers and payload of one popup, shared by Menu, Popover, Tooltip and
 * PreviewCard. Several triggers may open it, the active one anchors it and supplies the payload.
 */
export function createTriggers(
  props: { triggerId?: string | null; defaultTriggerId?: string | null },
  store: () => PopupStore,
) {
  const triggers = new Map<string, TriggerEntry>();
  const [registry, setRegistry] = createSignal(0, { ownedWrite: true });
  const [activeId, setActiveId] = createControllable<string | null>({
    value: () => props.triggerId,
    defaultValue: () => props.defaultTriggerId ?? null,
  });
  const [instant, setInstant] = createSignal<string | undefined>();
  const beforeSwitch: { current: (() => void) | undefined } = {
    current: undefined,
  };
  const activeEntry = () => {
    registry();
    const id = activeId();
    return (
      (id === null ? undefined : triggers.get(id)) ??
      triggers.values().next().value
    );
  };
  const contains = (target: Node) =>
    [...triggers.values()].some((entry) => entry.element.contains(target));
  return {
    triggers,
    activeId,
    activeEntry,
    contains,
    instant,
    setInstant,
    beforeSwitch,
    payload: () => activeEntry()?.payload(),
    register: (id: string, entry: TriggerEntry) => {
      triggers.set(id, entry);
      setRegistry((n) => n + 1);
      return () => {
        if (triggers.get(id) === entry) triggers.delete(id);
        setRegistry((n) => n + 1);
      };
    },
    /** Makes the trigger the anchor before the open state flushes. */
    activate: (id: string, element: HTMLElement) => {
      const popup = store();
      if (popup.trigger() !== element && popup.open()) {
        beforeSwitch.current?.();
        setInstant("trigger-change");
      }
      setActiveId(id, eventDetails("none"));
      popup.setTrigger(element);
    },
  };
}

export type Triggers = ReturnType<typeof createTriggers>;

/** Anchors the store to the active trigger, and moves an open popover when it changes. */
export function followActiveTrigger(store: PopupStore, triggers: Triggers) {
  createEffect(
    () => triggers.activeEntry()?.element,
    (element) => {
      if (element) store.setTrigger(element);
    },
  );
  let anchored: HTMLElement | undefined;
  createEffect(
    () => ({ trigger: store.trigger(), positioner: store.positioner() }),
    ({ trigger, positioner }) => {
      const previous = anchored;
      anchored = trigger;
      if (
        !trigger ||
        !previous ||
        previous === trigger ||
        !positioner?.matches(":popover-open")
      )
        return;
      positioner.hidePopover();
      positioner.showPopover({ source: trigger });
    },
  );
}

/**
 * A popup store for Popover, Tooltip and PreviewCard. Tracks the triggers, the last change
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
  let openNow = false;
  // The core returns focus to the trigger after any close that left focus on the body, which a
  // focus opened popup must not take as a new focus.
  let closing = false;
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
        Object.assign(details, { preventUnmountOnClose: hold.prevent }),
      );
      if (details.isCanceled) return;
      if (next) hold.release();
      else if (openNow) closing = true;
      openNow = next;
      setReason(details.reason);
      triggers.setInstant(options.instant(next, details.reason));
      if (!next && !options.returnsFocus(details.reason))
        store.setTrigger(undefined);
      options.onChange?.(next, details.reason);
    },
    onOpenChangeComplete: (open) => {
      // Focus stayed put, now anchor again so a controlled reopen has a source.
      if (!open) {
        closing = false;
        const anchor = triggers.activeEntry()?.element;
        if (anchor) store.setTrigger(anchor);
      }
      options.onComplete?.(open);
      props.onOpenChangeComplete?.(open);
    },
  };
  const store: PopupStore = createPopupStore(rootProps, {
    dismissible: options.dismissible,
    isTrigger: (target) => triggers.contains(target),
  });
  const triggers = createTriggers(props, () => store);
  const hold = createUnmountHold(() => store.popup() ?? store.positioner());
  followActiveTrigger(store, triggers);
  createEffect(
    () => store.open(),
    (open) => {
      openNow = open;
    },
  );
  const close = (details: OpenChangeDetails) => store.setOpen(false, details);
  const actions: Actions = {
    close: () => close(eventDetails("imperative-action")),
    unmount: hold.unmount,
  };
  createEffect(
    () => props.actionsRef,
    (ref) => {
      if (ref) ref.current = actions;
    },
  );
  const active = () => triggers.activeEntry()?.element;
  const open = (
    id: string | undefined,
    element: HTMLElement | undefined,
    details: OpenChangeDetails,
  ) => {
    if (id !== undefined && element) triggers.activate(id, element);
    return store.setOpen(true, details);
  };
  return {
    store,
    triggers,
    reason,
    instant: triggers.instant,
    active,
    payload: triggers.payload,
    isOpen: () => openNow,
    isClosing: () => closing,
    open,
    close,
    /** For a handle: opens from the registered trigger with this id. */
    openTrigger: (id: string, reasonEvent?: Event) => {
      const entry = triggers.triggers.get(id);
      if (!entry) throw new Error(`Base UI: no trigger with id "${id}".`);
      open(
        id,
        entry.element,
        eventDetails("imperative-action", reasonEvent, entry.element),
      );
    },
    openedBy: (element: Element | undefined) =>
      store.open() && element !== undefined && active() === element,
  };
}

export type AnchoredPopup = ReturnType<typeof createAnchoredPopup>;

/** Registers a trigger element under its id with the popup the accessor resolves to. */
export function useTriggerRegistration(
  target: () => Triggers | undefined,
  id: () => string,
  element: () => HTMLElement | undefined,
  payload: () => unknown,
) {
  createEffect(
    () => ({ triggers: target(), element: element(), id: id() }),
    (entry) => {
      if (!entry.triggers || !entry.element) return;
      return entry.triggers.register(entry.id, {
        element: entry.element,
        payload,
      });
    },
  );
}

const hiddenBy = new WeakMap<Element, number>();

/**
 * Hides everything outside `inside` from assistive tech while a modal popup is open, like
 * Base UI's markOthers. Counted, so nested modals restore the page correctly.
 */
export function hideOthers(inside: Element[]): () => void {
  const keep = new Set<Node>();
  for (const element of inside) {
    let node: Node | null = element;
    while (node && !keep.has(node)) {
      keep.add(node);
      node = node.parentNode;
    }
  }
  const marked: Element[] = [];
  const walk = (parent: Element) => {
    for (const child of parent.children) {
      if (inside.includes(child) || child.localName === "script") continue;
      if (keep.has(child)) {
        walk(child);
        continue;
      }
      const count = hiddenBy.get(child) ?? 0;
      if (count === 0 && child.getAttribute("aria-hidden") === "true") continue;
      hiddenBy.set(child, count + 1);
      if (count === 0) child.setAttribute("aria-hidden", "true");
      marked.push(child);
    }
  };
  walk(document.body);
  return () => {
    for (const element of marked) {
      const count = (hiddenBy.get(element) ?? 1) - 1;
      hiddenBy.set(element, count);
      if (count === 0) element.removeAttribute("aria-hidden");
    }
  };
}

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

export const positionerKeys = [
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

type InstantSource = {
  store: PopupStore;
  instant: () => string | undefined;
};

export function renderPositioner(
  popup: InstantSource,
  props: AnchoredPositionerProps,
  defaultSide: Side,
  internal: Record<string, unknown> = {},
) {
  const store = popup.store;
  const rest = omit(props, ...positionerKeys);
  const state: AnchoredPositionerState = {
    get open() {
      return store.open();
    },
    get side() {
      return store.side();
    },
    get align() {
      return store.align();
    },
    get anchorHidden() {
      return store.anchorHidden();
    },
    get instant() {
      return popup.instant();
    },
  };
  createEffect(
    () => props.arrowPadding ?? 5,
    (padding) => {
      store.arrowPadding.current = padding;
    },
  );
  const own = merge(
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
  );
  return renderElement("div", rest, {
    state,
    attributes: {
      ...positionerAttributes,
      "data-instant": (s) => s.instant,
    },
    props: own,
  });
}

// Popup

export type AnchoredPopupState = PopupState & { instant: string | undefined };

export function anchoredPopupState(popup: InstantSource): AnchoredPopupState {
  const store = popup.store;
  return {
    get open() {
      return store.open();
    },
    get side() {
      return store.side();
    },
    get align() {
      return store.align();
    },
    get transitionStatus() {
      return store.transitionStatus();
    },
    get instant() {
      return popup.instant();
    },
  };
}

export type BackdropState = {
  open: boolean;
  transitionStatus: TransitionStatus;
};

export function renderBackdrop(
  popup: InstantSource,
  props: Div & BaseProps<BackdropState>,
) {
  const store = popup.store;
  const state: BackdropState = {
    get open() {
      return store.open();
    },
    get transitionStatus() {
      return store.transitionStatus();
    },
  };
  return renderElement("div", props, {
    state,
    attributes: {
      ...openAttributes<BackdropState>(),
      ...transitionAttributes<BackdropState>(),
    },
    props: {
      role: "presentation",
      get hidden() {
        return !store.mounted();
      },
      style: { position: "fixed", inset: "0" },
    },
  });
}

export function renderPopup(
  popup: InstantSource,
  props: Div & BaseProps<AnchoredPopupState>,
  internal: Record<string, unknown> = {},
) {
  const own = merge(
    {
      id: `${popup.store.id}-popup`,
      tabindex: -1,
      ref: popup.store.setPopup,
    },
    internal,
  );
  return renderElement("div", props, {
    state: anchoredPopupState(popup),
    attributes: {
      ...popupAttributes,
      "data-instant": (s: AnchoredPopupState) => s.instant,
    },
    props: own,
  });
}

// Arrow

export type ArrowState = {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
};

export const arrowState = (store: PopupStore): ArrowState => ({
  get open() {
    return store.open();
  },
  get side() {
    return store.side();
  },
  get align() {
    return store.align();
  },
  get uncentered() {
    return store.arrowUncentered();
  },
});

export function renderArrow<State extends ArrowState>(
  store: PopupStore,
  props: Div & BaseProps<State>,
  state: State,
  attributes: StateAttributes<State> = {},
) {
  return renderElement("div", props, {
    state,
    attributes: {
      ...openAttributes<State>(),
      "data-side": (s) => s.side,
      "data-align": (s) => s.align,
      "data-uncentered": (s) => s.uncentered,
      ...attributes,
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

type Size = { width: number; height: number };

const towards = (value: number, positive: string, negative: string) =>
  value > 5 ? positive : value < -5 ? negative : "";

const setSize = (element: HTMLElement, prefix: string, size: Size | "auto") => {
  element.style.setProperty(
    `--${prefix}-width`,
    size === "auto" ? "auto" : `${size.width}px`,
  );
  element.style.setProperty(
    `--${prefix}-height`,
    size === "auto" ? "auto" : `${size.height}px`,
  );
};

/**
 * Animates between the contents of several triggers: keeps a snapshot of the previous content
 * while the new one animates in, and resizes the popup from the old size to the new one through
 * `--popup-width` and `--popup-height`.
 */
export function renderViewport(
  source: InstantSource & { triggers: Triggers },
  props: Div & BaseProps<ViewportState>,
) {
  const store = source.store;
  const rest = omit(props, "children");
  const [previous, setPrevious] = createSignal<{ nodes: Node[] } & Size>();
  const [direction, setDirection] = createSignal<string>();
  const [starting, setStarting] = createSignal(false);
  let current: HTMLDivElement | undefined;
  let snapshot: ({ nodes: Node[]; from: Element } & Size) | undefined;
  source.triggers.beforeSwitch.current = () => {
    const from = store.trigger();
    const popup = store.popup();
    if (!current || !from || !store.open()) return;
    snapshot = {
      nodes: [...current.childNodes].map((node) => node.cloneNode(true)),
      from,
      width: popup?.offsetWidth ?? 0,
      height: popup?.offsetHeight ?? 0,
    };
  };
  onCleanup(() => (source.triggers.beforeSwitch.current = undefined));
  // Each open starts from the content's own size.
  createEffect(
    () => (store.open() ? store.popup() : undefined),
    (popup) => {
      if (popup) setSize(popup, "popup", "auto");
    },
  );
  let token = 0;
  createEffect(
    () => ({
      trigger: store.trigger(),
      popup: store.popup(),
      positioner: store.positioner(),
    }),
    ({ trigger, popup, positioner }) => {
      const taken = snapshot;
      snapshot = undefined;
      if (!taken || !trigger || taken.from === trigger) return;
      const a = taken.from.getBoundingClientRect();
      const b = trigger.getBoundingClientRect();
      setDirection(
        `${towards(b.left + b.width / 2 - (a.left + a.width / 2), "right", "left")} ${towards(b.top + b.height / 2 - (a.top + a.height / 2), "down", "up")}`.trim(),
      );
      setPrevious(taken);
      setStarting(true);
      const mine = ++token;
      let next: Size | undefined;
      if (popup) {
        setSize(popup, "popup", "auto");
        next = { width: popup.offsetWidth, height: popup.offsetHeight };
        setSize(popup, "popup", taken);
        if (positioner) setSize(positioner, "positioner", next);
      }
      requestAnimationFrame(() => {
        if (mine !== token) return;
        setStarting(false);
        if (popup && next) setSize(popup, "popup", next);
        requestAnimationFrame(() => {
          void Promise.all(
            [
              ...(current?.getAnimations({ subtree: true }) ?? []),
              ...(popup?.getAnimations() ?? []),
            ].map((animation) => animation.finished.catch(() => {})),
          ).then(() => {
            if (mine !== token) return;
            setPrevious(undefined);
            if (popup) setSize(popup, "popup", "auto");
          });
        });
      });
    },
  );
  const state: ViewportState = {
    get activationDirection() {
      return direction();
    },
    get transitioning() {
      return previous() !== undefined;
    },
    get instant() {
      return source.instant();
    },
  };
  const children = (
    <>
      <Show when={previous()}>
        {(shot) => (
          <div
            data-previous=""
            inert
            data-ending-style={starting() ? undefined : ""}
            ref={(node) => node.replaceChildren(...shot().nodes)}
            style={{
              position: "absolute",
              "--popup-width": `${shot().width}px`,
              "--popup-height": `${shot().height}px`,
            }}
          />
        )}
      </Show>
      <div
        data-current=""
        data-starting-style={
          previous() !== undefined && starting() ? "" : undefined
        }
        ref={(node) => (current = node)}
      >
        {props.children}
      </div>
    </>
  );
  return renderElement("div", rest, {
    state,
    attributes: {
      "data-activation-direction": (s) => s.activationDirection,
      "data-transitioning": (s) => s.transitioning,
      "data-instant": (s) => s.instant,
    },
    props: { children },
  });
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
