import { isServer, Portal as SolidPortal, type JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createSignal,
  omit,
  onCleanup,
  useContext,
} from "solid-js";
import {
  openAttributes,
  renderElement,
  transitionAttributes,
  type BaseProps,
  type TransitionStatus,
} from "./render";
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails,
} from "./state";

export type Side =
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "inline-start"
  | "inline-end";
export type Align = "start" | "center" | "end";

export type OpenChangeReason =
  | "trigger-press"
  | "trigger-hover"
  | "trigger-focus"
  | "outside-press"
  | "item-press"
  | "close-press"
  | "focus-out"
  | "escape-key"
  | "list-navigation"
  | "sibling-open"
  | "imperative-action"
  | "cancel-open"
  | "window-resize"
  | "none";

export type OpenChangeDetails = ChangeEventDetails<OpenChangeReason>;

export type PopupRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: OpenChangeDetails) => void;
  onOpenChangeComplete?: (open: boolean) => void;
};

export type PopupStore = ReturnType<typeof createPopupStore>;

// CloseWatcher ships in Chrome 126, Firefox 149 and Safari 27.3, TypeScript's DOM lib lacks it.
type CloseWatcherLike = EventTarget & { destroy(): void };
const closeWatcher = (): CloseWatcherLike =>
  new (Reflect.get(globalThis, "CloseWatcher"))();

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

async function animationsFinished(element: Element | undefined) {
  if (!element) return;
  await nextFrame();
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished.catch(() => {})),
  );
}

/**
 * Open state of one popup. The positioner element is a `popover="manual"`, shown with the trigger
 * as `source` so the browser anchors it. Closing keeps it shown until exit animations finish.
 */
export function createPopupStore(
  props: PopupRootProps,
  options: {
    dismissible?: () => boolean;
    /** Other triggers of this popup, a press on one switches the anchor instead of closing. */
    isTrigger?: (target: Node) => boolean;
  } = {},
) {
  const id = useId("popup");
  // Popups are portaled away from their parent, so nesting is found through triggers: a popup
  // whose trigger sits inside this positioner is a child, and presses inside it are not outside.
  const treeNode: PopupTreeNode = {
    contains: (target) => {
      const own = positioner();
      if (own?.contains(target) || trigger()?.contains(target)) return true;
      if (options.isTrigger?.(target)) return true;
      if (!own) return false;
      for (const other of openPopups)
        if (
          other !== treeNode &&
          other.anchoredIn(own) &&
          other.contains(target)
        )
          return true;
      return false;
    },
    anchoredIn: (element) => {
      const anchor = trigger();
      return Boolean(anchor && element.contains(anchor));
    },
  };
  const [open, setOpenValue] = createControllable<boolean, OpenChangeReason>({
    value: () => props.open,
    defaultValue: () => props.defaultOpen ?? false,
    onChange: (next, details) => props.onOpenChange?.(next, details),
  });
  // Written only from frame and animation callbacks, never from an effect, so readers of `open`
  // and the derived values below see one consistent state.
  const [settled, setSettled] = createSignal(false);
  const [lingering, setLingering] = createSignal(false);
  const mounted = () => open() || lingering();
  const transitionStatus = (): TransitionStatus =>
    open()
      ? settled()
        ? undefined
        : "starting"
      : lingering()
        ? "ending"
        : undefined;
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const [positioner, setPositioner] = createSignal<HTMLElement>();
  const [popup, setPopup] = createSignal<HTMLElement>();
  const [side, setSide] = createSignal<Side>("bottom");
  const [align, setAlign] = createSignal<Align>("center");
  const [arrow, setArrow] = createSignal<HTMLElement>();
  const [arrowStyle, setArrowStyle] = createSignal<JSX.CSSProperties>({
    position: "absolute",
  });
  const [arrowUncentered, setArrowUncentered] = createSignal(false);
  const [anchorHidden, setAnchorHidden] = createSignal(false);
  /** Space kept between the arrow and the popup's edges, set by the positioner. */
  const arrowPadding = { current: 5 };
  let lastReason: OpenChangeReason = "none";
  let closing = 0;
  // Plain mirrors for imperative code, so setters never read signals inside effect callbacks.
  let isOpenNow = false;
  let isMountedNow = false;

  const setOpen = (next: boolean, details: OpenChangeDetails) => {
    if (next === isOpenNow) return true;
    lastReason = details.reason;
    const changed = setOpenValue(next, details);
    if (changed) isOpenNow = next;
    return changed;
  };

  let wasOpen = false;
  createEffect(
    () => ({
      isOpen: open(),
      element: positioner(),
      source: trigger(),
      content: popup(),
    }),
    ({ isOpen, element, source, content }) => {
      isOpenNow = isOpen;
      if (isOpen) openPopups.add(treeNode);
      else openPopups.delete(treeNode);
      // A portal that unmounted leaves its old element behind until the next one mounts.
      if (!element || !element.isConnected || isOpen === wasOpen) return;
      wasOpen = isOpen;
      if (isOpen) {
        closing++;
        if (!element.matches(":popover-open"))
          element.showPopover(source ? { source } : undefined);
        isMountedNow = true;
        requestAnimationFrame(() => {
          if (!isOpenNow) return;
          setSettled(true);
          setLingering(true);
        });
        void animationsFinished(content).then(() => {
          if (isOpenNow) props.onOpenChangeComplete?.(true);
        });
        return;
      }
      if (!isMountedNow) return;
      const token = ++closing;
      const hadFocus = element.contains(document.activeElement);
      void animationsFinished(content ?? element).then(() => {
        if (token !== closing) return;
        if (element.matches(":popover-open")) element.hidePopover();
        isMountedNow = false;
        setLingering(false);
        setSettled(false);
        // Chrome blurs before a close request reaches us, so focus lost to the body counts too.
        const lost =
          !document.activeElement || document.activeElement === document.body;
        if (
          (hadFocus && lastReason !== "outside-press") ||
          (lost && lastReason === "escape-key")
        )
          source?.focus({ preventScroll: true });
        props.onOpenChangeComplete?.(false);
      });
    },
  );

  const onPointerDown = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (treeNode.contains(target)) return;
    setOpen(false, eventDetails("outside-press", event));
  };

  // Light dismiss is ours: a native `auto` popover hides at once and would skip exit animations.
  createEffect(
    () => open() && (options.dismissible?.() ?? true),
    (active) => {
      if (!active) return;
      document.addEventListener("pointerdown", onPointerDown, true);
      let watcher: CloseWatcherLike | undefined;
      const watch = () => {
        watcher = closeWatcher();
        watcher.addEventListener("close", (event) => {
          if (!setOpen(false, eventDetails("escape-key", event))) watch();
        });
      };
      watch();
      return () => {
        document.removeEventListener("pointerdown", onPointerDown, true);
        watcher?.destroy();
      };
    },
  );

  const measure = () => {
    const anchor = trigger();
    const element = positioner();
    if (!anchor || !element || !isOpenNow || !element.matches(":popover-open"))
      return;
    const a = anchor.getBoundingClientRect();
    const p = element.getBoundingClientRect();
    const measured: Side =
      p.top >= a.bottom - 1
        ? "bottom"
        : p.bottom <= a.top + 1
          ? "top"
          : p.left >= a.right - 1
            ? "right"
            : "left";
    // Base UI reports logical sides as requested, so map the measured physical side back.
    const logical = /(^|\s)inline-(start|end)\b/.test(
      element.style.getPropertyValue("position-area"),
    );
    const rtl = getComputedStyle(element).direction === "rtl";
    setSide(
      logical && (measured === "left" || measured === "right")
        ? (measured === "right") !== rtl
          ? "inline-end"
          : "inline-start"
        : measured,
    );
    const vertical = measured === "top" || measured === "bottom";
    const [start, end, size] = vertical
      ? [p.left - a.left, p.right - a.right, a.width]
      : [p.top - a.top, p.bottom - a.bottom, a.height];
    setAlign(
      Math.abs(start) < 1
        ? "start"
        : Math.abs(end) < 1
          ? "end"
          : size
            ? "center"
            : "center",
    );
    const style = element.style;
    style.setProperty("--anchor-width", `${a.width}px`);
    style.setProperty("--anchor-height", `${a.height}px`);
    style.setProperty("--positioner-width", `${p.width}px`);
    style.setProperty("--positioner-height", `${p.height}px`);
    style.setProperty(
      "--available-height",
      `${measured === "bottom" ? innerHeight - a.bottom : measured === "top" ? a.top : innerHeight}px`,
    );
    style.setProperty(
      "--available-width",
      `${measured === "right" ? innerWidth - a.right : measured === "left" ? a.left : innerWidth}px`,
    );
    const originX =
      measured === "left"
        ? p.width
        : measured === "right"
          ? 0
          : a.left + a.width / 2 - p.left;
    const originY =
      measured === "top"
        ? p.height
        : measured === "bottom"
          ? 0
          : a.top + a.height / 2 - p.top;
    style.setProperty("--transform-origin", `${originX}px ${originY}px`);
    setAnchorHidden(isClipped(anchor, a));
    const arrowElement = arrow();
    if (!arrowElement) return;
    const extent = vertical
      ? arrowElement.offsetWidth
      : arrowElement.offsetHeight;
    const length = vertical ? p.width : p.height;
    const center = vertical
      ? a.left + a.width / 2 - p.left - extent / 2
      : a.top + a.height / 2 - p.top - extent / 2;
    const padding = arrowPadding.current;
    const offset = Math.min(
      Math.max(center, padding),
      Math.max(padding, length - extent - padding),
    );
    setArrowUncentered(Math.abs(offset - center) > 0.5);
    setArrowStyle({
      position: "absolute",
      [vertical ? "left" : "top"]: `${offset}px`,
    });
  };

  createEffect(
    () =>
      mounted()
        ? { anchor: trigger(), element: positioner(), arrow: arrow() }
        : null,
    (targets) => {
      if (!targets) return;
      let frame = 0;
      const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(measure);
      };
      schedule();
      const observer = new ResizeObserver(schedule);
      if (targets.anchor) observer.observe(targets.anchor);
      if (targets.element) observer.observe(targets.element);
      addEventListener("scroll", schedule, { capture: true, passive: true });
      addEventListener("resize", schedule, { passive: true });
      return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        removeEventListener("scroll", schedule, { capture: true });
        removeEventListener("resize", schedule);
      };
    },
  );

  onCleanup(() => {
    closing++;
    openPopups.delete(treeNode);
  });

  return {
    id,
    open,
    setOpen,
    mounted,
    transitionStatus,
    trigger,
    setTrigger,
    positioner,
    setPositioner,
    popup,
    setPopup,
    side,
    align,
    setArrow,
    arrowStyle,
    arrowUncentered,
    arrowPadding,
    anchorHidden,
    measure,
  };
}

/** Whether the anchor is scrolled out of view or clipped by an ancestor, like Floating UI's `hide`. */
export function isClipped(anchor: Element, rect: DOMRect) {
  // A `display: none` anchor measures as an empty rect at the origin.
  if (!rect.width && !rect.height && !rect.x && !rect.y) return true;
  let [top, right, bottom, left] = [0, innerWidth, innerHeight, 0];
  for (let node = anchor.parentElement; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.overflowX !== "visible" || style.overflowY !== "visible") {
      const box = node.getBoundingClientRect();
      if (style.overflowX !== "visible") {
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }
      if (style.overflowY !== "visible") {
        top = Math.max(top, box.top);
        bottom = Math.min(bottom, box.bottom);
      }
    }
    if (style.position === "fixed") break;
  }
  return (
    rect.bottom <= top ||
    rect.top >= bottom ||
    rect.right <= left ||
    rect.left >= right
  );
}

export type PopupTreeNode = {
  contains: (target: Node) => boolean;
  anchoredIn: (element: Element) => boolean;
};

/** Every open popup, so a parent can tell that a press landed inside one of its children. */
const openPopups = new Set<PopupTreeNode>();

export const PopupStoreContext = createContext<PopupStore | null>(null);

export function usePopupStore(part: string): PopupStore {
  const store = useContext(PopupStoreContext);
  if (!store)
    throw new Error(`Base UI: <${part}> must be placed within its Root.`);
  return store;
}

export type PositionerOptions = {
  side?: Side;
  sideOffset?: number;
  align?: Align;
  alignOffset?: number;
  collisionAvoidance?:
    | { side?: "flip" | "none"; align?: "shift" | "flip" | "none" }
    | "none";
  positionMethod?: "absolute" | "fixed";
};

// Keywords of one position-area must be all physical or all logical, or the browser drops it.
const AREA: Record<Align, { inline: string; block: string; physical: string }> =
  {
    start: {
      inline: "span-inline-end",
      block: "span-block-end",
      physical: "span-bottom",
    },
    // A center track is capped at the anchor size, span-all lets a wider popup center itself.
    center: { inline: "span-all", block: "span-all", physical: "span-all" },
    end: {
      inline: "span-inline-start",
      block: "span-block-start",
      physical: "span-top",
    },
  };

const SIDE_AREA: Record<Side, string> = {
  top: "block-start",
  bottom: "block-end",
  left: "left",
  right: "right",
  "inline-start": "inline-start",
  "inline-end": "inline-end",
};

const OPPOSITE_MARGIN: Record<Side, string> = {
  top: "margin-bottom",
  bottom: "margin-top",
  left: "margin-right",
  right: "margin-left",
  "inline-start": "margin-inline-end",
  "inline-end": "margin-inline-start",
};

/** Inline styles that turn the popover into an anchor positioned box next to its trigger. */
export function positionerStyle(options: PositionerOptions): JSX.CSSProperties {
  const side = options.side ?? "bottom";
  const align = options.align ?? "center";
  const vertical = side === "top" || side === "bottom";
  const area = vertical
    ? AREA[align].inline
    : side === "left" || side === "right"
      ? AREA[align].physical
      : AREA[align].block;
  const avoid = options.collisionAvoidance;
  const flip =
    avoid !== "none" && (typeof avoid !== "object" || avoid.side !== "none");
  const style: JSX.CSSProperties = {
    position: options.positionMethod ?? "fixed",
    inset: "auto",
    margin: "0",
    padding: "0",
    border: "0",
    background: "transparent",
    color: "inherit",
    overflow: "visible",
    "position-anchor": "auto",
    "position-area": `${SIDE_AREA[side]} ${area}`,
    "position-visibility": "anchor-visible",
    [OPPOSITE_MARGIN[side]]: `${options.sideOffset ?? 0}px`,
  };
  if (flip)
    style["position-try-fallbacks"] = vertical
      ? "flip-block, flip-inline, flip-block flip-inline"
      : "flip-inline, flip-block, flip-inline flip-block";
  if (options.alignOffset)
    style[vertical ? "translate" : "translate"] = vertical
      ? `${options.alignOffset}px 0`
      : `0 ${options.alignOffset}px`;
  return style;
}

export type PositionerState = {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
};
export type PopupState = {
  open: boolean;
  side: Side;
  align: Align;
  transitionStatus: TransitionStatus;
};

export const positionerAttributes = {
  ...openAttributes<PositionerState>(),
  "data-side": (state: PositionerState) => state.side,
  "data-align": (state: PositionerState) => state.align,
  "data-anchor-hidden": (state: PositionerState) => state.anchorHidden,
};

export const popupAttributes = {
  ...openAttributes<PopupState>(),
  ...transitionAttributes<PopupState>(),
  "data-side": (state: PopupState) => state.side,
  "data-align": (state: PopupState) => state.align,
};

/** The positioner state as getters over the store, so reads stay reactive. */
export const positionerState = (store: PopupStore): PositionerState => ({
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
});

export const popupState = (store: PopupStore): PopupState => ({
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
});

/** Where portaled popups mount when no `container` is given (a modal dialog sets itself). */
export const PortalMountContext = createContext<Element | null>(null);

// Solid's event delegation loses a portal mounted inside another portal's content, and the top
// layer already lifts nested popups, so only the outermost portal moves to the body.
const InsidePortal = createContext(false);

/** Mounts children into `container`, the inherited mount or the body. Nothing is rendered on the server. */
export function PortalMount(props: {
  container?: unknown;
  children?: JSX.Element;
}) {
  const inherited = useContext(PortalMountContext);
  const nested = useContext(InsidePortal);
  const mount = () => {
    const given: unknown =
      typeof props.container === "function"
        ? props.container()
        : props.container;
    if (isServer) return undefined;
    return given instanceof Element || given instanceof ShadowRoot
      ? given
      : inherited;
  };
  return (
    <InsidePortal value={true}>
      {nested ? (
        props.children
      ) : (
        <SolidPortal mount={mount() ?? undefined}>{props.children}</SolidPortal>
      )}
    </InsidePortal>
  );
}

export type PortalState = Record<string, never>;

export type PortalProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "style"
> &
  BaseProps<PortalState> & {
    /** An element, or a function returning one, to mount into instead of `document.body`. */
    container?: unknown;
    keepMounted?: boolean;
  };

/** Base UI's portal element: a `<div>` mounted into the body that holds the popup. */
export function Portal(props: PortalProps) {
  const rest = omit(props, "container", "keepMounted");
  return (
    <PortalMount container={props.container}>
      {renderElement("div", rest, {
        state: {},
        props: { "data-base-ui-portal": "" },
      })}
    </PortalMount>
  );
}

export type BackdropProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "style"
> &
  BaseProps<PopupState>;

export function renderBackdrop(store: PopupStore, props: BackdropProps) {
  return renderElement("div", props, {
    state: popupState(store),
    attributes: {
      ...openAttributes<PopupState>(),
      ...transitionAttributes<PopupState>(),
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
