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
    /** The active trigger, followed until `setTrigger` overrides it. */
    anchor?: () => HTMLElement | undefined;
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
  const [trigger, setTrigger] = createSignal<HTMLElement | undefined>(
    (previous) => options.anchor?.() ?? previous,
  );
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
  /** The positioner's props, read by the measure pass. */
  const placement: { current: Placement } = { current: {} };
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
    const placed = placePopup(anchor, element, arrow(), placement.current);
    setSide(placed.side);
    setAlign(placed.align);
    setAnchorHidden(placed.anchorHidden);
    setArrowUncentered(placed.uncentered);
    setArrowStyle({ position: "absolute", ...placed.arrow });
  };
  createEffect(
    () =>
      mounted()
        ? { anchor: trigger(), element: positioner(), arrow: arrow() }
        : null,
    (targets) =>
      targets
        ? autoUpdate(
            [targets.anchor, targets.element],
            measure,
            () => !placement.current.disableAnchorTracking,
          )
        : undefined,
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
    placement,
    anchorHidden,
    measure: () => requestAnimationFrame(measure),
  };
}

/**
 * Runs `measure` on the next frame after scroll, resize and size changes, like Floating UI's
 * autoUpdate. `tracking` false skips scroll and element resizes, like `disableAnchorTracking`.
 */
export function autoUpdate(
  targets: (Element | undefined)[],
  measure: () => void,
  tracking: () => boolean,
) {
  let frame = 0;
  let trailing = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      measure();
      // Anchor positioning applies a scroll at the next rendering update, so measure once more after it.
      cancelAnimationFrame(trailing);
      trailing = requestAnimationFrame(measure);
    });
  };
  const track = () => {
    if (tracking()) schedule();
  };
  schedule();
  const observer = new ResizeObserver(track);
  for (const target of targets) if (target) observer.observe(target);
  addEventListener("scroll", track, { capture: true, passive: true });
  addEventListener("resize", schedule, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(trailing);
    observer.disconnect();
    removeEventListener("scroll", track, { capture: true });
    removeEventListener("resize", schedule);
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

export type CollisionAvoidance =
  | { side?: "flip" | "shift" | "none"; align?: "shift" | "flip" | "none" }
  | "none";

export type PositionerOptions = {
  side?: Side;
  sideOffset?: number;
  align?: Align;
  alignOffset?: number;
  collisionAvoidance?: CollisionAvoidance;
  positionMethod?: "absolute" | "fixed";
};

type Edge = "top" | "right" | "bottom" | "left";
export type Padding = number | Partial<Record<Edge, number>>;

/** Everything a positioner hands to the store's measure pass. */
export type Placement = PositionerOptions & {
  collisionPadding?: Padding;
  collisionBoundary?: unknown;
  sticky?: boolean;
  disableAnchorTracking?: boolean;
  arrowPadding?: number;
  /** Shifts along the side axis too, without limit, like Base UI's context menu. */
  shiftSide?: boolean;
};

/** The placement props of a positioner with its defaults. */
export const placementOf = (
  props: Placement,
  side: Side,
  align: Align,
): Placement => ({
  side: props.side ?? side,
  align: props.align ?? align,
  sideOffset: props.sideOffset,
  alignOffset: props.alignOffset,
  collisionAvoidance: props.collisionAvoidance,
  positionMethod: props.positionMethod,
  collisionPadding: props.collisionPadding,
  collisionBoundary: props.collisionBoundary,
  sticky: props.sticky,
  disableAnchorTracking: props.disableAnchorTracking,
  arrowPadding: props.arrowPadding,
});

/** Hands the placement to the store and returns the positioner style for it. */
export function usePlacement(store: PopupStore, placement: () => Placement) {
  createEffect(placement, (value) => {
    store.placement.current = value;
    store.measure();
  });
  return () => positionerStyle(placement());
}

const padding = (value: Padding | undefined, edge: Edge) =>
  typeof value === "number" ? value : (value?.[edge] ?? (value ? 0 : 5));

const num = (value: unknown) => (typeof value === "number" ? value : 0);

/** The viewport, cut to `collisionBoundary` and shrunk by `collisionPadding`, in viewport pixels. */
function collisionBox(placement: Placement) {
  const root = document.documentElement;
  const box = {
    top: 0,
    left: 0,
    right: root.clientWidth,
    bottom: root.clientHeight,
  };
  const boundary = placement.collisionBoundary;
  const items: unknown[] = Array.isArray(boundary) ? boundary : [boundary];
  for (const item of items) {
    let rect: Record<Edge, number> | undefined;
    if (item instanceof Element) {
      const r = item.getBoundingClientRect();
      const left = r.left + item.clientLeft;
      const top = r.top + item.clientTop;
      rect = {
        left,
        top,
        right: left + (item.clientWidth || r.width),
        bottom: top + (item.clientHeight || r.height),
      };
    } else if (typeof item === "object" && item !== null && "width" in item) {
      const left = "x" in item ? num(item.x) : 0;
      const top = "y" in item ? num(item.y) : 0;
      const height = "height" in item ? num(item.height) : 0;
      rect = { left, top, right: left + num(item.width), bottom: top + height };
    }
    if (!rect) continue;
    box.top = Math.max(box.top, rect.top);
    box.left = Math.max(box.left, rect.left);
    box.right = Math.min(box.right, rect.right);
    box.bottom = Math.min(box.bottom, rect.bottom);
  }
  const pad = placement.collisionPadding;
  box.top += padding(pad, "top");
  box.left += padding(pad, "left");
  box.right -= padding(pad, "right");
  box.bottom -= padding(pad, "bottom");
  return box;
}

const SHIFT_X = "--sbu-shift-x";
const SHIFT_Y = "--sbu-shift-y";

/** Floating UI's `clamp` with `limitShift`'s order: the lower bound wins. */
const clamp = (low: number, value: number, high: number) =>
  value < low ? low : value > high ? high : value;

/**
 * Reads back the side and alignment the browser picked for an anchor positioned popup, shifts
 * it into the collision boundary like Floating UI's `shift` and `limitShift`, and writes Base
 * UI's CSS variables.
 */
export function placePopup(
  anchor: Element,
  element: HTMLElement,
  arrow: HTMLElement | undefined,
  placement: Placement,
) {
  const style = element.style;
  style.removeProperty(SHIFT_X);
  style.removeProperty(SHIFT_Y);
  // Positioners sized by these variables are measured at their content size, like Base UI.
  style.setProperty("--positioner-width", "max-content");
  style.setProperty("--positioner-height", "max-content");
  const a = anchor.getBoundingClientRect();
  const p = element.getBoundingClientRect();
  const physical: Side =
    p.top >= a.bottom - 1
      ? "bottom"
      : p.bottom <= a.top + 1
        ? "top"
        : p.left >= a.right - 1
          ? "right"
          : "left";
  const wanted = placement.side ?? "bottom";
  const rtl = getComputedStyle(element).direction === "rtl";
  // Base UI reports logical sides as requested, so map the measured physical side back.
  const side: Side =
    (wanted === "inline-start" || wanted === "inline-end") &&
    (physical === "left" || physical === "right")
      ? (physical === "right") !== rtl
        ? "inline-end"
        : "inline-start"
      : physical;
  const vertical = physical === "top" || physical === "bottom";
  // Shifting keeps the alignment, only an inline flip swaps start and end.
  const [start, end] = vertical
    ? [p.left - a.left, p.right - a.right]
    : [p.top - a.top, p.bottom - a.bottom];
  const wantedAlign = placement.align ?? "center";
  const atStart = Math.abs(vertical && rtl ? end : start) < 1;
  const atEnd = Math.abs(vertical && rtl ? start : end) < 1;
  const align: Align =
    wantedAlign === "start" && atEnd && !atStart
      ? "end"
      : wantedAlign === "end" && atStart && !atEnd
        ? "start"
        : wantedAlign;

  const avoid = placement.collisionAvoidance;
  const alignMode = avoid === "none" ? "none" : (avoid?.align ?? "flip");
  const sideMode = avoid === "none" ? "none" : (avoid?.side ?? "flip");
  const sticky = placement.sticky ?? false;
  const box = collisionBox(placement);
  const pad = placement.collisionPadding;
  // The alignment axis runs along the anchor's side, the side axis away from it.
  const [alignLow, alignHigh, alignFrom, alignSize, anchorLow, anchorHigh] =
    vertical
      ? [box.left, box.right, p.left, p.width, a.left, a.right]
      : [box.top, box.bottom, p.top, p.height, a.top, a.bottom];
  const [sideLow, sideHigh, sideFrom, sideSize] = vertical
    ? [box.top, box.bottom, p.top, p.height]
    : [box.left, box.right, p.left, p.width];
  let along = 0;
  if (alignMode !== "none") {
    let to = clamp(alignLow, alignFrom, alignHigh - alignSize);
    if (!sticky && !placement.shiftSide) {
      // Keeps the popup attached to the anchor, past the arrow and half the padding.
      const limit = arrow
        ? (vertical ? arrow.offsetWidth : arrow.offsetHeight) / 2 +
          (vertical
            ? padding(pad, "left") + padding(pad, "right")
            : padding(pad, "top") + padding(pad, "bottom")) /
            2
        : 0;
      to = clamp(anchorLow - alignSize + limit, to, anchorHigh - limit);
    }
    along = to - alignFrom;
  }
  const across =
    (alignMode !== "none" || sideMode === "shift") &&
    (sticky || placement.shiftSide || sideMode === "shift")
      ? clamp(sideLow, sideFrom, sideHigh - sideSize) - sideFrom
      : 0;
  const [dx, dy] = vertical ? [along, across] : [across, along];
  if (dx) style.setProperty(SHIFT_X, `${dx}px`);
  if (dy) style.setProperty(SHIFT_Y, `${dy}px`);
  const q = new DOMRect(p.x + dx, p.y + dy, p.width, p.height);

  style.setProperty("--anchor-width", `${a.width}px`);
  style.setProperty("--anchor-height", `${a.height}px`);
  style.setProperty("--positioner-width", `${p.width}px`);
  style.setProperty("--positioner-height", `${p.height}px`);
  style.setProperty(
    "--available-height",
    `${physical === "bottom" ? box.bottom - p.top : physical === "top" ? p.bottom - box.top : box.bottom - box.top}px`,
  );
  style.setProperty(
    "--available-width",
    `${physical === "right" ? box.right - p.left : physical === "left" ? p.right - box.left : box.right - box.left}px`,
  );

  let arrowOffset: number | undefined;
  let uncentered = false;
  const extent = arrow
    ? vertical
      ? arrow.offsetWidth
      : arrow.offsetHeight
    : 0;
  const length = vertical ? q.width : q.height;
  const center = vertical
    ? a.left + a.width / 2 - q.left
    : a.top + a.height / 2 - q.top;
  if (arrow) {
    const space = placement.arrowPadding ?? 5;
    arrowOffset = Math.min(
      Math.max(center - extent / 2, space),
      Math.max(space, length - extent - space),
    );
    uncentered = Math.abs(arrowOffset - (center - extent / 2)) > 0.5;
  }
  // An aligned popup without an arrow grows from its aligned edge until a shift breaks the alignment.
  const crossOrigin =
    arrowOffset !== undefined
      ? arrowOffset + extent / 2
      : align !== "center" && Math.abs(along) <= 1
        ? (align === "start") === (vertical && rtl)
          ? length
          : 0
        : Math.min(Math.max(center, 0), length);
  // The anchor facing edge, or the anchor's center once a side shift overlaps the popup with it.
  const gap = vertical
    ? physical === "bottom"
      ? p.top - a.bottom
      : a.top - p.bottom
    : physical === "right"
      ? p.left - a.right
      : a.left - p.right;
  const sideOrigin =
    vertical && Math.abs(dy) > gap
      ? a.top + a.height / 2 - q.top
      : physical === "bottom"
        ? a.bottom - q.top
        : physical === "top"
          ? a.top - q.top
          : physical === "right"
            ? a.right - q.left
            : a.left - q.left;
  style.setProperty(
    "--transform-origin",
    vertical
      ? `${crossOrigin}px ${sideOrigin}px`
      : `${sideOrigin}px ${crossOrigin}px`,
  );
  const arrowStyle: JSX.CSSProperties =
    arrowOffset === undefined
      ? {}
      : { [vertical ? "left" : "top"]: `${arrowOffset}px` };
  return {
    side,
    align,
    anchorHidden: isClipped(anchor, a),
    arrow: arrowStyle,
    uncentered,
  };
}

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

const FAR_EDGE: Record<Side, Edge> = {
  top: "top",
  bottom: "bottom",
  left: "left",
  right: "right",
  "inline-start": "left",
  "inline-end": "right",
};

/** Inline styles that turn the popover into an anchor positioned box next to its trigger. */
export function positionerStyle(options: Placement): JSX.CSSProperties {
  const side = options.side ?? "bottom";
  const align = options.align ?? "center";
  const vertical = side === "top" || side === "bottom";
  const area = vertical
    ? AREA[align].inline
    : side === "left" || side === "right"
      ? AREA[align].physical
      : AREA[align].block;
  const avoid = options.collisionAvoidance;
  const flip = avoid !== "none" && (avoid?.side ?? "flip") === "flip";
  const [x, y] = vertical
    ? [options.alignOffset ?? 0, 0]
    : [0, options.alignOffset ?? 0];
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
    "position-visibility": options.sticky ? "always" : "anchor-visible",
    [OPPOSITE_MARGIN[side]]: `${options.sideOffset ?? 0}px`,
    // The far margin keeps collisionPadding free before the browser flips, fallbacks flip it with the side.
    [OPPOSITE_MARGIN[OPPOSITE[side]]]:
      `${padding(options.collisionPadding, FAR_EDGE[side])}px`,
    translate: `calc(${x}px + var(${SHIFT_X}, 0px)) calc(${y}px + var(${SHIFT_Y}, 0px))`,
  };
  if (flip)
    style["position-try-fallbacks"] = vertical
      ? "flip-block, flip-inline, flip-block flip-inline"
      : "flip-inline, flip-block, flip-inline flip-block";
  return style;
}

const OPPOSITE: Record<Side, Side> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
  "inline-start": "inline-end",
  "inline-end": "inline-start",
};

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

/** Clip path of a full screen layer with the element cut out of it. */
function cutoutClipPath(cutout: Element | undefined) {
  if (!cutout) return undefined;
  const rect = cutout.getBoundingClientRect();
  return `polygon(0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${rect.left}px ${rect.top}px,${rect.left}px ${rect.bottom}px,${rect.right}px ${rect.bottom}px,${rect.right}px ${rect.top}px,${rect.left}px ${rect.top}px)`;
}

/**
 * Base UI's InternalBackdrop: a full screen layer under a modal popup that takes every outside
 * press and hover, except on the cutout. Inert while the popup animates out.
 */
export function InternalBackdrop(props: {
  inert?: boolean;
  cutout?: Element;
  onContextMenu?: (event: MouseEvent) => void;
}) {
  return (
    <div
      role="presentation"
      data-base-ui-inert=""
      inert={props.inert}
      onContextMenu={(event) => props.onContextMenu?.(event)}
      style={{
        position: "fixed",
        inset: "0",
        "user-select": "none",
        "-webkit-user-select": "none",
        "clip-path": props.inert ? undefined : cutoutClipPath(props.cutout),
      }}
    />
  );
}
