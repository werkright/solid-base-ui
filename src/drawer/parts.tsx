import { isServer, type JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  merge,
  omit,
  onCleanup,
  useContext,
} from "solid-js";
import {
  DialogContext,
  DialogHandle,
  backdropAttributes,
  backdropState,
  createDialogStore,
  popupProps,
  rootChildren,
  useDialogStore,
  type BackdropState,
  type DialogActions,
  type DialogChangeDetails,
  type DialogStore,
  type FocusOptions,
  type Modal,
  type PayloadChildren,
  type RefObject,
} from "../internals/dialog";
import {
  openAttributes,
  renderElement,
  transitionAttributes,
  type BaseProps,
  type StateAttributes,
  type TransitionStatus,
} from "../internals/render";
import {
  eventDetails,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";

export { Close, Description, Portal, Title, Trigger } from "../dialog/parts";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Empty = Record<string, never>;

export type SwipeDirection = "up" | "down" | "left" | "right";
export type SnapPointValue = number | string;
type ResolvedSnapPoint = {
  value: SnapPointValue;
  height: number;
  offset: number;
};

const FAST_SWIPE_VELOCITY = 0.5;
const SNAP_VELOCITY_THRESHOLD = 0.5;
const SNAP_VELOCITY_MULTIPLIER = 300;
const MAX_SNAP_VELOCITY = 4;
const AXIS_SLOP = 6;
const RELEASE_SAMPLE_AGE = 80;
const IGNORE =
  'button,a,input,select,textarea,label,[role="button"],[data-drawer-content]';
const SWIPE_IGNORE = "[data-base-ui-swipe-ignore],[data-swipe-ignore]";

/** Capture fails for a pointer that is no longer active, which is harmless here. */
function capture(element: Element, pointerId: number) {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // The pointer went away before the gesture started.
  }
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const vertical = (direction: SwipeDirection) =>
  direction === "up" || direction === "down";

/** Displacement toward the dismiss direction. */
const along = (direction: SwipeDirection, dx: number, dy: number) =>
  direction === "down"
    ? dy
    : direction === "up"
      ? -dy
      : direction === "right"
        ? dx
        : -dx;

// Unregistered, an unset swipe variable makes the whole transform invalid. Not inherited, so a
// drag only restyles the popup.
let registered = false;
function registerProperties() {
  if (registered || isServer) return;
  registered = true;
  const properties: [string, string, string][] = [
    ["--drawer-swipe-movement-x", "<length>", "0px"],
    ["--drawer-swipe-movement-y", "<length>", "0px"],
    ["--drawer-snap-point-offset", "<length>", "0px"],
    ["--drawer-swipe-progress", "<number>", "0"],
    ["--drawer-swipe-strength", "<number>", "1"],
  ];
  for (const [name, syntax, initialValue] of properties)
    try {
      CSS.registerProperty({ name, syntax, inherits: false, initialValue });
    } catch {
      // Already registered by another copy of this module.
    }
}

function resolveSnapPoint(
  point: SnapPointValue,
  viewport: number,
  rem: number,
) {
  if (typeof point === "number") {
    if (!Number.isFinite(point)) return null;
    return point <= 1 ? clamp(point, 0, 1) * viewport : point;
  }
  const value = Number.parseFloat(point);
  if (!Number.isFinite(value)) return null;
  if (point.trim().endsWith("rem")) return value * rem;
  return point.trim().endsWith("px") ? value : null;
}

const closestIndex = (values: number[], target: number) => {
  let best = -1;
  let distance = Infinity;
  values.forEach((value, index) => {
    if (Math.abs(value - target) < distance) {
      distance = Math.abs(value - target);
      best = index;
    }
  });
  return best;
};

// Provider, Indent, IndentBackground

type VisualState = { swipeProgress: number; frontmostHeight: number };

/** An open drawer reports its resting visual state, a gesture overrides it while it runs. */
type ProviderEntry = { open: () => boolean; visual: () => VisualState };

type ProviderContext = {
  active: () => boolean;
  register: (entry: ProviderEntry) => () => void;
  visual: () => VisualState;
  setVisual: (state: VisualState | null) => void;
};

const ProviderContext = createContext<ProviderContext | null>(null);

export function Provider(props: { children?: JSX.Element }) {
  // Drawers register while rendering, nested ones unregister while their parent's portal is disposed.
  const [entries, setEntries] = createSignal<ProviderEntry[]>([], {
    ownedWrite: true,
  });
  const [gesture, setVisual] = createSignal<VisualState | null>(null);
  const context: ProviderContext = {
    active: () => entries().some((entry) => entry.open()),
    register: (entry) => {
      setEntries((list) => [...list, entry]);
      return () =>
        setEntries((list) => list.filter((other) => other !== entry));
    },
    visual: () =>
      gesture() ??
      entries()
        .find((entry) => entry.open() && entry.visual().swipeProgress > 0)
        ?.visual() ?? { swipeProgress: 0, frontmostHeight: 0 },
    setVisual,
  };
  return <ProviderContext value={context}>{props.children}</ProviderContext>;
}

export namespace Provider {
  export type Props = { children?: JSX.Element };
  export type State = Empty;
}

export type IndentState = { active: boolean };
const indentAttributes: StateAttributes<IndentState> = {
  "data-active": (s) => s.active,
  "data-inactive": (s) => !s.active,
};

export function Indent(props: Div & BaseProps<IndentState>) {
  const provider = useContext(ProviderContext);
  return renderElement("div", props, {
    state: {
      get active() {
        return provider?.active() ?? false;
      },
    },
    attributes: indentAttributes,
    props: {
      get style() {
        const visual = provider?.visual();
        return {
          "--drawer-swipe-progress": String(visual?.swipeProgress ?? 0),
          "--drawer-height": visual?.frontmostHeight
            ? `${visual.frontmostHeight}px`
            : undefined,
        };
      },
    },
  });
}

export namespace Indent {
  export type Props = Div & BaseProps<IndentState>;
  export type State = IndentState;
}

export function IndentBackground(props: Div & BaseProps<IndentState>) {
  const provider = useContext(ProviderContext);
  return renderElement("div", props, {
    state: {
      get active() {
        return provider?.active() ?? false;
      },
    },
    attributes: indentAttributes,
  });
}

export namespace IndentBackground {
  export type Props = Div & BaseProps<IndentState>;
  export type State = IndentState;
}

// Root

export type SnapPointChangeDetails =
  BaseChangeEventDetails<Root.ChangeEventReason>;

type DrawerContext = {
  store: DialogStore;
  parent: DrawerContext | null;
  swipeDirection: () => SwipeDirection;
  snapPoints: () => SnapPointValue[] | undefined;
  sequential: () => boolean;
  activeSnapPoint: () => SnapPointValue | null;
  setActiveSnapPoint: (
    point: SnapPointValue | null,
    details: SnapPointChangeDetails,
  ) => boolean;
  resolvedSnapPoints: () => ResolvedSnapPoint[];
  activeOffset: () => number | null;
  setViewportHeight: (height: number) => void;
  popupHeight: () => number;
  setPopupHeight: (height: number) => void;
  frontmostHeight: () => number;
  hasNestedDrawer: () => boolean;
  addChild: (child: DrawerContext) => () => void;
  swiping: () => boolean;
  setSwiping: (swiping: boolean) => void;
  nestedSwiping: () => boolean;
  setNestedSwiping: (swiping: boolean) => void;
  /** Swipe progress of this drawer, nested or not. */
  ownProgress: () => number;
  progress: () => number;
  /** A gesture's progress, `null` returns to the resting one. */
  setProgress: (progress: number | null) => void;
  nestedProgress: () => number;
  swipeStrength: () => number;
  setSwipeStrength: (strength: number) => void;
  swipeDismissed: () => boolean;
  setSwipeDismissed: (dismissed: boolean) => void;
  provider: ProviderContext | null;
};

const DrawerContext = createContext<DrawerContext | null>(null);

function useDrawer(part: string): DrawerContext {
  const drawer = useContext(DrawerContext);
  if (!drawer)
    throw new Error(
      `Base UI: <Drawer.${part}> must be placed within <Drawer.Root>.`,
    );
  return drawer;
}

export type RootProps<Payload = unknown> = {
  open?: boolean;
  defaultOpen?: boolean;
  modal?: Modal;
  onOpenChange?: (
    open: boolean,
    details: DialogChangeDetails<Root.ChangeEventReason>,
  ) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  disablePointerDismissal?: boolean;
  actionsRef?: RefObject<DialogActions>;
  handle?: DrawerHandle<Payload>;
  triggerId?: string | null;
  defaultTriggerId?: string | null;
  children?: PayloadChildren<Payload>;
  swipeDirection?: SwipeDirection;
  snapPoints?: SnapPointValue[];
  snapToSequentialPoints?: boolean;
  snapPoint?: SnapPointValue | null;
  defaultSnapPoint?: SnapPointValue | null;
  onSnapPointChange?: (
    snapPoint: SnapPointValue | null,
    details: SnapPointChangeDetails,
  ) => void;
};

export function Root<Payload = unknown>(props: RootProps<Payload>) {
  const parent = useContext(DrawerContext);
  const provider = useContext(ProviderContext);
  const defaultSnap = () =>
    props.defaultSnapPoint !== undefined
      ? props.defaultSnapPoint
      : (props.snapPoints?.[0] ?? null);
  const [localSnap, setLocalSnap] = createSignal<SnapPointValue | null>(() =>
    defaultSnap(),
  );
  const activeSnapPoint = () => {
    if (props.snapPoint !== undefined) return props.snapPoint;
    const points = props.snapPoints;
    const local = localSnap();
    if (!points?.length) return local;
    return local !== null && points.some((point) => Object.is(point, local))
      ? local
      : defaultSnap();
  };
  const setActiveSnapPoint = (
    point: SnapPointValue | null,
    details: SnapPointChangeDetails,
  ) => {
    props.onSnapPointChange?.(point, details);
    if (details.isCanceled) return false;
    setLocalSnap(() => point);
    return true;
  };

  const [swipeStrength, setSwipeStrength] = createSignal(1);
  const [swipeDismissed, setSwipeDismissed] = createSignal(false);
  const store = createDialogStore<Payload>(
    "drawer",
    merge(props, {
      onOpenChange(open: boolean, details: DialogChangeDetails) {
        props.onOpenChange?.(open, details);
        if (details.isCanceled) return;
        if (details.reason !== "swipe") {
          setSwipeDismissed(false);
          setSwipeStrength(1);
        }
        if (open || !props.snapPoints?.length) return;
        setActiveSnapPoint(
          defaultSnap(),
          eventDetails(details.reason, details.event, details.trigger),
        );
      },
    }),
  );

  const [viewportHeight, setViewportHeight] = createSignal(0);
  const [popupHeight, setPopupHeight] = createSignal(0);
  // Children register while rendering, so the parent derives its stack state without effects.
  const [children, setChildren] = createSignal<DrawerContext[]>([], {
    ownedWrite: true,
  });
  const childFrontmost = () =>
    Math.max(
      0,
      ...children().map((child) =>
        child.store.open() ? child.frontmostHeight() : 0,
      ),
    );
  const [swiping, setSwiping] = createSignal(false);
  const [nestedSwiping, setNestedSwiping] = createSignal(false);
  const [gestureProgress, setProgress] = createSignal<number | null>(null);

  const resolvedSnapPoints = createMemo<ResolvedSnapPoint[]>(() => {
    const points = props.snapPoints;
    const viewport = viewportHeight();
    const height = popupHeight();
    if (!points?.length || viewport <= 0 || height <= 0) return [];
    const max = Math.min(height, viewport);
    const rem = isServer
      ? 16
      : Number.parseFloat(
          getComputedStyle(document.documentElement).fontSize,
        ) || 16;
    const resolved: ResolvedSnapPoint[] = [];
    for (const value of points) {
      const raw = resolveSnapPoint(value, viewport, rem);
      if (raw === null) continue;
      const clamped = clamp(raw, 0, max);
      if (resolved.some((point) => Math.abs(point.height - clamped) <= 1))
        continue;
      resolved.push({
        value,
        height: clamped,
        offset: Math.max(0, height - clamped),
      });
    }
    return resolved;
  });

  const activeOffset = createMemo(() => {
    const active = activeSnapPoint();
    if (active === null) return null;
    const resolved = resolvedSnapPoints();
    const exact = resolved.find((point) => Object.is(point.value, active));
    if (exact) return exact.offset;
    const raw = resolveSnapPoint(active, viewportHeight(), 16);
    if (raw === null || !resolved.length) return null;
    return (
      resolved[
        closestIndex(
          resolved.map((point) => point.height),
          raw,
        )
      ]?.offset ?? null
    );
  });

  // At rest on a snap point the backdrop still follows the offset.
  const restProgress = createMemo(() => {
    const offsets = resolvedSnapPoints()
      .map((point) => point.offset)
      .toSorted((a, b) => a - b);
    const [min = 0, next = 0] = offsets;
    const offset = activeOffset();
    if (
      offsets.length < 2 ||
      !vertical(props.swipeDirection ?? "down") ||
      !store.open() ||
      offset === null
    )
      return 0;
    return clamp((offset - min) / (next - min), 0, 1);
  });
  const ownProgress = () => gestureProgress() ?? restProgress();

  const drawer: DrawerContext = {
    store,
    parent,
    swipeDirection: () => props.swipeDirection ?? "down",
    snapPoints: () => props.snapPoints,
    sequential: () => props.snapToSequentialPoints ?? false,
    activeSnapPoint,
    setActiveSnapPoint,
    resolvedSnapPoints,
    activeOffset,
    setViewportHeight,
    popupHeight,
    setPopupHeight,
    frontmostHeight: () => childFrontmost() || popupHeight(),
    hasNestedDrawer: () =>
      children().some(
        (child) =>
          child.store.open() || child.store.transitionStatus() === "ending",
      ),
    addChild: (child) => {
      setChildren((list) => [...list, child]);
      return () =>
        setChildren((list) => list.filter((other) => other !== child));
    },
    swiping,
    setSwiping,
    nestedSwiping,
    setNestedSwiping,
    ownProgress,
    progress: () => (store.nested ? 0 : ownProgress()),
    setProgress,
    nestedProgress: () =>
      Math.max(
        0,
        ...children().map((child) =>
          child.store.open() ? child.ownProgress() : 0,
        ),
      ),
    swipeStrength,
    setSwipeStrength,
    swipeDismissed,
    setSwipeDismissed,
    provider,
  };

  if (parent && !isServer) onCleanup(parent.addChild(drawer));
  if (provider && !isServer)
    onCleanup(
      provider.register({
        open: () => store.open(),
        visual: () => {
          const progress = restProgress();
          return {
            swipeProgress: store.nested ? 0 : progress,
            frontmostHeight: progress > 0 ? drawer.frontmostHeight() : 0,
          };
        },
      }),
    );

  return (
    <DialogContext value={store}>
      <DrawerContext value={drawer}>
        {rootChildren(store, props.children)}
      </DrawerContext>
    </DialogContext>
  );
}

export namespace Root {
  export type Props<Payload = unknown> = RootProps<Payload>;
  export type State = Empty;
  export type Actions = DialogActions;
  export type ChangeEventReason =
    | "trigger-press"
    | "outside-press"
    | "escape-key"
    | "close-watcher"
    | "close-press"
    | "focus-out"
    | "imperative-action"
    | "swipe"
    | "none";
  export type ChangeEventDetails = DialogChangeDetails<ChangeEventReason>;
  export type SnapPointChangeEventReason = ChangeEventReason;
  export type SnapPointChangeEventDetails = SnapPointChangeDetails;
  export type SnapPoint = number | string;
}

class DrawerHandle<Payload = unknown> extends DialogHandle<Payload> {
  declare private readonly drawerBrand: never;
}

export { DrawerHandle as Handle };

export function createHandle<Payload = unknown>() {
  return new DrawerHandle<Payload>();
}

// Backdrop

export type BackdropProps = Div &
  BaseProps<BackdropState> & { forceRender?: boolean };

export function Backdrop(props: BackdropProps) {
  const drawer = useDrawer("Backdrop");
  const store = drawer.store;
  const rest = omit(props, "forceRender");
  return (
    <Show when={props.forceRender || !store.nested}>
      {renderElement("div", rest, {
        state: backdropState(store),
        attributes: {
          ...backdropAttributes,
          "data-swiping": () => drawer.swiping(),
          "data-swipe-dismiss": () => drawer.swipeDismissed(),
        },
        props: {
          role: "presentation",
          ref: store.setBackdrop,
          get style() {
            const progress = drawer.progress();
            return {
              "pointer-events": store.open() ? undefined : "none",
              "user-select": "none",
              "-webkit-user-select": "none",
              "--drawer-swipe-progress": String(progress),
              "--drawer-swipe-strength": String(drawer.swipeStrength()),
              "--drawer-height":
                progress > 0 && drawer.frontmostHeight()
                  ? `${drawer.frontmostHeight()}px`
                  : undefined,
            };
          },
        },
      })}
    </Show>
  );
}

export namespace Backdrop {
  export type Props = BackdropProps;
  export type State = BackdropState;
}

// Viewport: the swipe gesture lives here, like Base UI.

export type ViewportState = {
  open: boolean;
  transitionStatus: TransitionStatus;
  nested: boolean;
  nestedDialogOpen: boolean;
};

const viewportAttributes: StateAttributes<ViewportState> = {
  ...openAttributes<ViewportState>(),
  ...transitionAttributes<ViewportState>(),
  "data-nested": (s) => s.nested,
};

type Gesture = {
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  lastTime: number;
  velocityX: number;
  velocityY: number;
  active: boolean;
  touch: boolean;
  pointerId: number;
  scroller: HTMLElement | null;
};

function scrollableAncestor(
  target: Element,
  root: Element,
  isVertical: boolean,
): HTMLElement | null {
  for (
    let node: Element | null = target;
    node && node !== root.parentElement;
    node = node.parentElement
  ) {
    if (!(node instanceof HTMLElement)) continue;
    const style = getComputedStyle(node);
    const overflow = isVertical ? style.overflowY : style.overflowX;
    const scrollable = isVertical
      ? node.scrollHeight > node.clientHeight
      : node.scrollWidth > node.clientWidth;
    if (scrollable && /auto|scroll/.test(overflow)) return node;
  }
  return null;
}

/** Scrolled to the edge the dismiss swipe starts from. */
function atStartEdge(scroller: HTMLElement, direction: SwipeDirection) {
  if (direction === "down") return scroller.scrollTop <= 0;
  if (direction === "right") return scroller.scrollLeft <= 0;
  if (direction === "up")
    return (
      scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 1
    );
  return scroller.scrollLeft >= scroller.scrollWidth - scroller.clientWidth - 1;
}

/** Scales the release transition (0.1 to 1) by how fast the remaining distance is covered. */
function releaseStrength(remaining: number, velocity: number) {
  if (remaining <= 0 || velocity <= 0.2) return 1;
  const duration = clamp(remaining / clamp(velocity, 0.2, 4), 80, 360);
  return 0.1 + ((duration - 80) / 280) * 0.9;
}

export function Viewport(props: Div & BaseProps<ViewportState>) {
  const drawer = useDrawer("Viewport");
  const store = drawer.store;
  let gesture: Gesture | null = null;

  const setMovement = (value: number) => {
    const popup = store.popup();
    if (!popup) return;
    const isVertical = vertical(drawer.swipeDirection());
    popup.style.setProperty(
      isVertical ? "--drawer-swipe-movement-y" : "--drawer-swipe-movement-x",
      `${value}px`,
    );
  };
  const resetMovement = () => {
    const popup = store.popup();
    popup?.style.setProperty("--drawer-swipe-movement-x", "0px");
    popup?.style.setProperty("--drawer-swipe-movement-y", "0px");
  };

  const snapRange = () => {
    const offsets = drawer
      .resolvedSnapPoints()
      .map((point) => point.offset)
      .toSorted((a, b) => a - b);
    const [min = 0, next = 0] = offsets;
    return offsets.length > 1 && vertical(drawer.swipeDirection())
      ? { min, range: next - min }
      : null;
  };

  const report = (progress: number | null) => {
    drawer.setProgress(progress);
    drawer.provider?.setVisual(
      progress === null
        ? null
        : {
            swipeProgress: store.nested ? 0 : progress,
            frontmostHeight: progress > 0 ? drawer.frontmostHeight() : 0,
          },
    );
  };

  createEffect(
    () => (store.mounted() ? undefined : store.popup()),
    (popup) => {
      if (!popup) return;
      popup.style.setProperty("--drawer-swipe-movement-x", "0px");
      popup.style.setProperty("--drawer-swipe-movement-y", "0px");
    },
  );

  const start = (
    x: number,
    y: number,
    target: EventTarget | null,
    touch: boolean,
    pointerId: number,
  ) => {
    gesture = null;
    const popup = store.popup();
    if (
      !store.open() ||
      store.nestedDrawerCount() > 0 ||
      !popup ||
      !(target instanceof Element) ||
      !popup.contains(target) ||
      target.closest(SWIPE_IGNORE) ||
      (!touch && target.closest(IGNORE))
    )
      return;
    gesture = {
      x,
      y,
      lastX: x,
      lastY: y,
      lastTime: performance.now(),
      velocityX: 0,
      velocityY: 0,
      active: false,
      touch,
      pointerId,
      scroller: touch
        ? scrollableAncestor(target, popup, vertical(drawer.swipeDirection()))
        : null,
    };
  };

  const move = (x: number, y: number, event: Event) => {
    const current = gesture;
    const popup = store.popup();
    if (!current || !popup) return;
    const direction = drawer.swipeDirection();
    const isVertical = vertical(direction);
    const dx = x - current.x;
    const dy = y - current.y;
    if (!current.active) {
      const main = Math.abs(isVertical ? dy : dx);
      const cross = Math.abs(isVertical ? dx : dy);
      if (main < AXIS_SLOP && cross < AXIS_SLOP) return;
      const toward = along(direction, dx, dy) > 0;
      if (
        cross > main ||
        (current.scroller &&
          (!toward || !atStartEdge(current.scroller, direction)))
      ) {
        gesture = null;
        return;
      }
      current.active = true;
      drawer.setSwiping(true);
      drawer.parent?.setNestedSwiping(true);
      drawer.setSwipeStrength(1);
      document.getSelection()?.removeAllRanges();
      if (!current.touch) capture(popup, current.pointerId);
    }
    if (event.cancelable) event.preventDefault();
    const now = performance.now();
    const elapsed = Math.max(now - current.lastTime, 1);
    current.velocityX = (x - current.lastX) / elapsed;
    current.velocityY = (y - current.lastY) / elapsed;
    current.lastX = x;
    current.lastY = y;
    current.lastTime = now;

    const displacement = along(direction, dx, dy);
    const sign = direction === "down" || direction === "right" ? 1 : -1;
    const height = drawer.popupHeight();
    const hasSnapPoints = drawer.resolvedSnapPoints().length > 0;
    let movement: number;
    if (hasSnapPoints && isVertical) {
      const base = drawer.activeOffset() ?? 0;
      const next = base + displacement;
      movement = next >= 0 ? displacement : -Math.sqrt(-next) - base;
    } else
      movement = displacement >= 0 ? displacement : -Math.sqrt(-displacement);
    setMovement(movement * sign);

    const range = snapRange();
    const size = isVertical ? popup.offsetHeight : popup.offsetWidth;
    report(
      range && height > 0
        ? clamp(
            (clamp(
              (drawer.activeOffset() ?? range.min) + displacement,
              0,
              height,
            ) -
              range.min) /
              range.range,
            0,
            1,
          )
        : clamp(displacement / Math.max(size, 1), 0, 1),
    );
  };

  const settle = () => {
    resetMovement();
    report(null);
  };

  const close = (event: Event, remaining: number, velocity: number) => {
    drawer.setSwipeStrength(releaseStrength(remaining, velocity));
    drawer.setSwipeDismissed(true);
    if (!store.setOpen(false, eventDetails("swipe", event))) {
      drawer.setSwipeDismissed(false);
      settle();
      return false;
    }
    report(null);
    return true;
  };

  const end = (event: Event) => {
    const current = gesture;
    gesture = null;
    const popup = store.popup();
    if (!current?.active || !popup) return;
    drawer.setSwiping(false);
    drawer.parent?.setNestedSwiping(false);
    const direction = drawer.swipeDirection();
    const isVertical = vertical(direction);
    const displacement = along(
      direction,
      current.lastX - current.x,
      current.lastY - current.y,
    );
    const fresh = performance.now() - current.lastTime <= RELEASE_SAMPLE_AGE;
    const velocity = fresh
      ? along(direction, current.velocityX, current.velocityY)
      : 0;
    const size = isVertical ? popup.offsetHeight : popup.offsetWidth;
    const points = drawer.resolvedSnapPoints();

    if (!points.length || !isVertical) {
      if (
        displacement > 0 &&
        (velocity >= FAST_SWIPE_VELOCITY ||
          displacement > Math.max(size * 0.5, 10))
      )
        close(event, size - displacement, velocity);
      else settle();
      return;
    }

    const height = drawer.popupHeight();
    const offset = drawer.activeOffset() ?? 0;
    const dragged = clamp(offset + displacement, 0, height);
    const details = () => eventDetails<Root.ChangeEventReason>("swipe", event);
    const toClose = (fallback: ResolvedSnapPoint) => {
      const previous = drawer.activeSnapPoint();
      if (!drawer.setActiveSnapPoint(null, details())) return settle();
      if (!close(event, height - dragged, velocity)) {
        drawer.setActiveSnapPoint(previous ?? fallback.value, details());
      }
    };
    const toPoint = (point: ResolvedSnapPoint) => {
      drawer.setActiveSnapPoint(point.value, details());
      settle();
    };
    const ordered = points.toSorted((a, b) => a.offset - b.offset);
    const offsets = ordered.map((point) => point.offset);
    if (drawer.sequential()) {
      const index = closestIndex(offsets, offset);
      let target = ordered[closestIndex(offsets, dragged)] ?? ordered[0]!;
      let targetOffset = dragged;
      const step = Math.sign(displacement);
      if (
        step !== 0 &&
        Math.sign(velocity) === step &&
        Math.abs(velocity) >= SNAP_VELOCITY_THRESHOLD
      ) {
        const adjacent = ordered[clamp(index + step, 0, ordered.length - 1)];
        if (adjacent && adjacent !== ordered[index]) {
          if (
            step > 0 ? dragged < adjacent.offset : dragged > adjacent.offset
          ) {
            target = adjacent;
            targetOffset = adjacent.offset;
          }
        } else if (step > 0) return toClose(target);
      }
      if (
        Math.abs(targetOffset - height) < Math.abs(targetOffset - target.offset)
      )
        return toClose(target);
      return toPoint(target);
    }
    const boost =
      Math.abs(velocity) >= SNAP_VELOCITY_THRESHOLD
        ? clamp(velocity, -MAX_SNAP_VELOCITY, MAX_SNAP_VELOCITY) *
          SNAP_VELOCITY_MULTIPLIER
        : 0;
    const target = clamp(dragged + boost, 0, height);
    const closest = ordered[closestIndex(offsets, target)] ?? ordered[0]!;
    if (velocity >= FAST_SWIPE_VELOCITY && displacement > 0)
      return toClose(closest);
    if (Math.abs(target - height) < Math.abs(target - closest.offset))
      return toClose(closest);
    toPoint(closest);
  };

  const cancel = () => {
    if (gesture?.active) {
      drawer.setSwiping(false);
      drawer.parent?.setNestedSwiping(false);
      settle();
    }
    gesture = null;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== "touch" && event.button === 0)
      start(event.clientX, event.clientY, event.target, false, event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "touch")
      move(event.clientX, event.clientY, event);
  };
  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerType !== "touch") end(event);
  };
  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (event.touches.length === 1 && touch)
      start(touch.clientX, touch.clientY, event.target, true, 0);
    else cancel();
  };
  const onTouchMove = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (touch) move(touch.clientX, touch.clientY, event);
  };
  const onTouchEnd = (event: TouchEvent) => end(event);

  const [element, setElement] = createSignal<HTMLElement>();
  createEffect(element, (node) => {
    if (!node) return;
    const measure = () =>
      drawer.setViewportHeight(node.offsetHeight || innerHeight);
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.addEventListener("pointerdown", onPointerDown);
    node.addEventListener("pointermove", onPointerMove);
    node.addEventListener("pointerup", onPointerUp);
    node.addEventListener("pointercancel", cancel);
    node.addEventListener("touchstart", onTouchStart, { passive: true });
    node.addEventListener("touchmove", onTouchMove, { passive: false });
    node.addEventListener("touchend", onTouchEnd);
    node.addEventListener("touchcancel", cancel);
    return () => {
      observer.disconnect();
      node.removeEventListener("pointerdown", onPointerDown);
      node.removeEventListener("pointermove", onPointerMove);
      node.removeEventListener("pointerup", onPointerUp);
      node.removeEventListener("pointercancel", cancel);
      node.removeEventListener("touchstart", onTouchStart);
      node.removeEventListener("touchmove", onTouchMove);
      node.removeEventListener("touchend", onTouchEnd);
      node.removeEventListener("touchcancel", cancel);
    };
  });

  const state: ViewportState = {
    get open() {
      return store.open();
    },
    get transitionStatus() {
      return store.transitionStatus();
    },
    nested: store.nested,
    get nestedDialogOpen() {
      return store.nestedDialogCount() > 0;
    },
  };
  return renderElement("div", props, {
    state,
    attributes: viewportAttributes,
    props: {
      role: "presentation",
      ref: (node: HTMLElement) => {
        store.setViewport(node);
        setElement(node);
      },
      get style() {
        return { "pointer-events": store.open() ? undefined : "none" };
      },
    },
  });
}

export namespace Viewport {
  export type Props = Div & BaseProps<ViewportState>;
  export type State = ViewportState;
}

// Popup

export type PopupState = {
  open: boolean;
  transitionStatus: TransitionStatus;
  expanded: boolean;
  nested: boolean;
  nestedDrawerOpen: boolean;
  nestedDrawerSwiping: boolean;
  swipeDirection: SwipeDirection;
  swiping: boolean;
};

const popupAttributes: StateAttributes<PopupState> = {
  ...openAttributes<PopupState>(),
  ...transitionAttributes<PopupState>(),
  "data-expanded": (s) => s.expanded,
  "data-nested": (s) => s.nested,
  "data-nested-drawer-open": (s) => s.nestedDrawerOpen,
  "data-nested-drawer-swiping": (s) => s.nestedDrawerSwiping,
  "data-swipe-direction": (s) => s.swipeDirection,
  "data-swiping": (s) => s.swiping,
};

export type PopupProps = Div & BaseProps<PopupState> & FocusOptions;

export function Popup(props: PopupProps) {
  const drawer = useDrawer("Popup");
  const store = drawer.store;
  registerProperties();
  const rest = omit(props, "initialFocus", "finalFocus");

  createEffect(
    () => (store.mounted() ? store.popup() : undefined),
    (popup) => {
      if (!popup) return;
      let last = 0;
      // While a nested drawer is open the popup keeps its own height for the stack.
      const measure = () => {
        if (last > 0 && drawer.hasNestedDrawer()) return;
        last = popup.offsetHeight;
        drawer.setPopupHeight(last);
      };
      const observer = new ResizeObserver(measure);
      observer.observe(popup);
      return () => observer.disconnect();
    },
  );

  const state: PopupState = {
    get open() {
      return store.open();
    },
    get transitionStatus() {
      return store.transitionStatus();
    },
    get expanded() {
      return drawer.activeSnapPoint() === 1;
    },
    nested: store.nested,
    get nestedDrawerOpen() {
      return store.nestedDrawerCount() > 0;
    },
    get nestedDrawerSwiping() {
      return drawer.nestedSwiping();
    },
    get swipeDirection() {
      return drawer.swipeDirection();
    },
    get swiping() {
      return drawer.swiping();
    },
  };

  const own = merge(popupProps(store, props), {
    get style() {
      const height = drawer.popupHeight();
      const fixed =
        drawer.hasNestedDrawer() || store.transitionStatus() === "ending";
      const offset = drawer.activeOffset();
      const snapping =
        drawer.resolvedSnapPoints().length > 0 &&
        vertical(drawer.swipeDirection());
      const frontmost = drawer.frontmostHeight();
      return {
        "--nested-drawers": String(store.nestedDrawerCount()),
        "--drawer-height": height && fixed ? `${height}px` : undefined,
        "--drawer-frontmost-height": frontmost ? `${frontmost}px` : undefined,
        "--drawer-snap-point-offset": `${
          snapping && offset !== null
            ? drawer.swipeDirection() === "up"
              ? -offset
              : offset
            : 0
        }px`,
        "--drawer-swipe-strength": String(drawer.swipeStrength()),
        "--drawer-swipe-progress": String(drawer.nestedProgress()),
      };
    },
  });
  return renderElement("div", rest, {
    state,
    attributes: {
      ...popupAttributes,
      "data-swipe-dismiss": () => drawer.swipeDismissed(),
    },
    props: own,
  });
}

export namespace Popup {
  export type Props = PopupProps;
  export type State = PopupState;
}

// Content

export function Content(props: Div & BaseProps<Empty>) {
  useDialogStore("Drawer.Content");
  return renderElement("div", props, {
    state: {},
    props: { "data-drawer-content": "" },
  });
}

export namespace Content {
  export type Props = Div & BaseProps<Empty>;
  export type State = Empty;
}

// SwipeArea

export type SwipeAreaState = {
  open: boolean;
  swiping: boolean;
  swipeDirection: SwipeDirection;
  disabled: boolean;
};

const OPPOSITE: Record<SwipeDirection, SwipeDirection> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const SWIPE_OPEN_RATIO = 0.5;
const SWIPE_OPEN_VELOCITY = 0.1;
const SWIPE_OPEN_FALLBACK = 40;

export type SwipeAreaProps = Div &
  BaseProps<SwipeAreaState> & {
    disabled?: boolean;
    swipeDirection?: SwipeDirection;
  };

type OpenGesture = {
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  lastTime: number;
  velocityX: number;
  velocityY: number;
  opened: boolean;
  closedOffset: number | null;
  transition: string | null;
};

/** The popup's distance from its resting place, from its size or a starting transform. */
function closedOffset(popup: HTMLElement, isVertical: boolean) {
  const size = isVertical ? popup.offsetHeight : popup.offsetWidth;
  if (size <= 0) return null;
  const transform = getComputedStyle(popup).transform;
  if (!transform || transform === "none") return size;
  const matrix = new DOMMatrixReadOnly(transform);
  const shift = Math.abs(isVertical ? matrix.m42 : matrix.m41);
  return shift > 0.5 ? Math.min(size, shift) : size;
}

/** Opens the drawer with a swipe, the popup following the finger like Base UI. */
export function SwipeArea(props: SwipeAreaProps) {
  const drawer = useDrawer("SwipeArea");
  const store = drawer.store;
  const rest = omit(props, "disabled", "swipeDirection");
  const direction = () =>
    props.swipeDirection ?? OPPOSITE[drawer.swipeDirection()];
  const disabled = () => props.disabled ?? false;
  const [swiping, setSwiping] = createSignal(false);
  const enabled = () => !disabled() && (!store.open() || swiping());
  let gesture: OpenGesture | null = null;
  let area: HTMLElement | undefined;

  type Frame = {
    popup: HTMLElement | undefined;
    open: boolean;
    openDirection: SwipeDirection;
    frontmost: number;
  };
  const frameState = (): Frame => ({
    popup: store.popup(),
    open: store.open(),
    openDirection: direction(),
    frontmost: drawer.frontmostHeight(),
  });
  const apply = (current: OpenGesture, frame: Frame) => {
    const popup = frame.popup;
    const openDirection = frame.openDirection;
    if (!popup || !frame.open) return;
    const dismiss = OPPOSITE[openDirection];
    const isVertical = vertical(dismiss);
    current.closedOffset ??= closedOffset(popup, isVertical);
    const offset = current.closedOffset;
    if (offset === null) return;
    const displacement = Math.max(
      0,
      along(
        openDirection,
        current.lastX - current.x,
        current.lastY - current.y,
      ),
    );
    const damped =
      displacement > offset
        ? offset + Math.sqrt(displacement - offset)
        : displacement;
    const sign = dismiss === "left" || dismiss === "up" ? -1 : 1;
    const movement = (offset - damped) * sign;
    popup.style.setProperty(
      "--drawer-swipe-movement-x",
      `${isVertical ? 0 : movement}px`,
    );
    popup.style.setProperty(
      "--drawer-swipe-movement-y",
      `${isVertical ? movement : 0}px`,
    );
    if (current.transition === null) {
      current.transition = popup.style.transition;
      popup.style.transition = "none";
    }
    const progress = clamp(displacement / offset, 0, 1);
    drawer.setProgress(1 - progress);
    drawer.provider?.setVisual({
      swipeProgress: progress,
      frontmostHeight: progress > 0 ? frame.frontmost : 0,
    });
  };

  const clear = (current: OpenGesture) => {
    const popup = store.popup();
    if (popup) {
      popup.style.setProperty("--drawer-swipe-movement-x", "0px");
      popup.style.setProperty("--drawer-swipe-movement-y", "0px");
      if (current.transition !== null)
        popup.style.transition = current.transition;
    }
    drawer.setSwiping(false);
    drawer.setProgress(null);
    drawer.provider?.setVisual(null);
  };

  const start = (x: number, y: number) => {
    gesture = {
      x,
      y,
      lastX: x,
      lastY: y,
      lastTime: performance.now(),
      velocityX: 0,
      velocityY: 0,
      opened: false,
      closedOffset: null,
      transition: null,
    };
  };

  const move = (x: number, y: number, event: Event) => {
    const current = gesture;
    if (!current) return;
    const now = performance.now();
    const elapsed = Math.max(now - current.lastTime, 1);
    current.velocityX = (x - current.lastX) / elapsed;
    current.velocityY = (y - current.lastY) / elapsed;
    current.lastX = x;
    current.lastY = y;
    current.lastTime = now;
    const displacement = along(direction(), x - current.x, y - current.y);
    if (!current.opened && displacement < 1) return;
    if (event.cancelable) event.preventDefault();
    if (!current.opened) {
      current.opened = true;
      setSwiping(true);
      drawer.setSwiping(true);
      if (
        !store.open() &&
        !store.setOpen(true, eventDetails("swipe", event, area))
      ) {
        gesture = null;
        setSwiping(false);
        drawer.setSwiping(false);
        return;
      }
    }
    apply(current, frameState());
  };

  const end = (event: Event) => {
    const current = gesture;
    gesture = null;
    if (!current) return;
    setSwiping(false);
    if (!current.opened) return;
    const openDirection = direction();
    const displacement = along(
      openDirection,
      current.lastX - current.x,
      current.lastY - current.y,
    );
    const fresh = performance.now() - current.lastTime <= RELEASE_SAMPLE_AGE;
    const velocity = fresh
      ? along(openDirection, current.velocityX, current.velocityY)
      : 0;
    const threshold =
      current.closedOffset === null
        ? SWIPE_OPEN_FALLBACK
        : current.closedOffset * SWIPE_OPEN_RATIO;
    clear(current);
    if (
      (displacement < threshold && velocity < SWIPE_OPEN_VELOCITY) ||
      disabled()
    )
      store.setOpen(false, eventDetails("swipe", event, area));
  };

  const cancel = (event: Event) => {
    const current = gesture;
    gesture = null;
    setSwiping(false);
    if (!current?.opened) return;
    clear(current);
    store.setOpen(false, eventDetails("swipe", event, area));
  };

  // The store renders the popup a flush after opening, so the first frame needs its movement too.
  createEffect(
    () => (swiping() ? frameState() : undefined),
    (frame) => {
      if (frame && gesture) apply(gesture, frame);
    },
  );

  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (event.touches.length === 1 && touch)
      start(touch.clientX, touch.clientY);
    else if (gesture) cancel(event);
  };
  const onTouchMove = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (touch) move(touch.clientX, touch.clientY, event);
  };

  const [element, setElement] = createSignal<HTMLElement>();
  createEffect(element, (node) => {
    if (!node) return;
    area = node;
    node.addEventListener("touchstart", onTouchStart, { passive: true });
    node.addEventListener("touchmove", onTouchMove, { passive: false });
    node.addEventListener("touchend", end);
    node.addEventListener("touchcancel", cancel);
    return () => {
      node.removeEventListener("touchstart", onTouchStart);
      node.removeEventListener("touchmove", onTouchMove);
      node.removeEventListener("touchend", end);
      node.removeEventListener("touchcancel", cancel);
    };
  });

  const state: SwipeAreaState = {
    get open() {
      return store.open();
    },
    get swiping() {
      return swiping();
    },
    get swipeDirection() {
      return direction();
    },
    get disabled() {
      return disabled();
    },
  };
  return renderElement("div", rest, {
    state,
    attributes: {
      ...openAttributes<SwipeAreaState>(),
      "data-swiping": (s) => s.swiping,
      "data-swipe-direction": (s) => s.swipeDirection,
      "data-disabled": (s) => s.disabled,
    },
    props: {
      role: "presentation",
      "aria-hidden": "true",
      ref: setElement,
      get style() {
        return {
          "pointer-events": enabled() ? undefined : "none",
          "touch-action": vertical(direction()) ? "pan-x" : "pan-y",
        };
      },
      onPointerDown: (event: PointerEvent) => {
        if (event.pointerType === "touch" || !enabled() || event.button !== 0)
          return;
        if (event.cancelable) event.preventDefault();
        start(event.clientX, event.clientY);
        if (event.currentTarget instanceof Element)
          capture(event.currentTarget, event.pointerId);
      },
      onPointerMove: (event: PointerEvent) => {
        if (event.pointerType !== "touch")
          move(event.clientX, event.clientY, event);
      },
      onPointerUp: (event: PointerEvent) => {
        if (event.pointerType !== "touch") end(event);
      },
      onPointerCancel: (event: PointerEvent) => {
        if (event.pointerType !== "touch") cancel(event);
      },
    },
  });
}

export namespace SwipeArea {
  export type Props = SwipeAreaProps;
  export type State = SwipeAreaState;
}

// VirtualKeyboardProvider

const KEYBOARD_THRESHOLD = 60;
const KEYBOARD_MARGIN = 16;
const KEYBOARD_INPUTS = new Set([
  "email",
  "number",
  "password",
  "search",
  "tel",
  "text",
  "url",
]);

const opensKeyboard = (node: unknown): node is HTMLElement =>
  node instanceof HTMLElement &&
  !node.matches(":disabled, [readonly]") &&
  (node instanceof HTMLTextAreaElement ||
    node.isContentEditable ||
    (node instanceof HTMLInputElement && KEYBOARD_INPUTS.has(node.type)));

function scrollParent(target: Element, root: Element): HTMLElement | null {
  for (
    let node = target.parentElement;
    node && root.contains(node);
    node = node.parentElement
  ) {
    const overflow = getComputedStyle(node).overflowY;
    if (/auto|scroll/.test(overflow) && node.scrollHeight > node.clientHeight)
      return node;
  }
  return null;
}

/**
 * Keeps a focused field of a bottom drawer above the software keyboard: measures the keyboard
 * through the visual viewport as `--drawer-keyboard-inset` on the Viewport, adds scroll room and
 * centers the field in what stays visible. Place it inside `Drawer.Root`.
 */
export function VirtualKeyboardProvider(props: { children?: JSX.Element }) {
  const store = useDialogStore("Drawer.VirtualKeyboardProvider");
  createEffect(
    () => ({
      root: store.open() && store.mounted() ? store.viewport() : undefined,
      nested: store.nestedDrawerCount() > 0,
      modal: store.modal() === true,
    }),
    ({ root, nested, modal }) => {
      const viewport = window.visualViewport;
      if (!root || !viewport) return;
      let target: HTMLElement | null = null;
      let probe: HTMLElement | null = null;
      let keyboardHeight = -1;
      let frame = 0;
      let slack: { element: HTMLElement; padding: string } | null = null;
      const baseX = scrollX;
      const baseY = scrollY;

      // With interactive-widget=resizes-content the layout viewport already follows the keyboard,
      // and an inset would lift fixed content twice.
      const keyboard = () => {
        if (viewport.scale !== 1) return null;
        if (innerHeight - viewport.height > KEYBOARD_THRESHOLD)
          keyboardHeight = viewport.height;
        else if (
          Math.abs(viewport.height - keyboardHeight) > KEYBOARD_THRESHOLD
        ) {
          keyboardHeight = -1;
          return null;
        }
        if (!probe) {
          probe = document.createElement("div");
          probe.style.cssText =
            "position:fixed;top:0;height:100svh;visibility:hidden;pointer-events:none";
          document.body.append(probe);
        }
        const follows =
          probe.offsetHeight - viewport.height <= KEYBOARD_THRESHOLD;
        const top = Math.max(0, viewport.offsetTop);
        return {
          top,
          bottom: follows
            ? innerHeight
            : Math.min(innerHeight, top + viewport.height),
        };
      };
      const restoreSlack = () => {
        if (slack) slack.element.style.paddingBottom = slack.padding;
        slack = null;
      };
      const setInset = (inset: number) =>
        root.style.setProperty(
          "--drawer-keyboard-inset",
          `${Math.max(0, Math.ceil(inset))}px`,
        );

      const align = () => {
        frame = 0;
        const band = target && !nested ? keyboard() : null;
        if (!target || !band || !root.contains(target)) {
          setInset(0);
          restoreSlack();
          return;
        }
        // WebKit's reveal scroll moves even a scroll locked page.
        if (modal && (scrollX !== baseX || scrollY !== baseY))
          scrollTo({ left: baseX, top: baseY, behavior: "instant" });
        setInset(innerHeight - band.bottom);
        const scroller = scrollParent(target, root);
        if (!scroller) return restoreSlack();
        const box = scroller.getBoundingClientRect();
        const overlap = Math.max(0, box.bottom - band.bottom);
        if (slack?.element !== scroller) {
          restoreSlack();
          slack = {
            element: scroller,
            padding: scroller.style.paddingBottom,
          };
        }
        const base =
          Number.parseFloat(getComputedStyle(scroller).paddingBottom) || 0;
        scroller.style.paddingBottom = overlap
          ? `${overlap + Math.max(base, KEYBOARD_MARGIN)}px`
          : slack.padding;
        const top = Math.max(box.top, band.top) + KEYBOARD_MARGIN;
        const bottom = Math.min(box.bottom, band.bottom) - KEYBOARD_MARGIN;
        if (bottom <= top) return;
        const rect = target.getBoundingClientRect();
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        scroller.scrollTo({
          top: scroller.scrollTop + (rect.top + rect.bottom - top - bottom) / 2,
          behavior: reduced ? "auto" : "smooth",
        });
      };
      const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(align);
      };
      const onFocusIn = (event: FocusEvent) => {
        if (opensKeyboard(event.target)) target = event.target;
        schedule();
      };
      const onFocusOut = (event: FocusEvent) => {
        if (event.target !== target) return;
        const next = event.relatedTarget;
        if (!(opensKeyboard(next) && root.contains(next))) target = null;
        schedule();
      };
      const active = document.activeElement;
      if (opensKeyboard(active) && root.contains(active)) target = active;
      setInset(0);
      schedule();
      root.addEventListener("focusin", onFocusIn);
      root.addEventListener("focusout", onFocusOut);
      viewport.addEventListener("resize", schedule);
      viewport.addEventListener("scroll", schedule);
      return () => {
        cancelAnimationFrame(frame);
        root.removeEventListener("focusin", onFocusIn);
        root.removeEventListener("focusout", onFocusOut);
        viewport.removeEventListener("resize", schedule);
        viewport.removeEventListener("scroll", schedule);
        root.style.removeProperty("--drawer-keyboard-inset");
        restoreSlack();
        probe?.remove();
      };
    },
  );
  return <>{props.children}</>;
}

export namespace VirtualKeyboardProvider {
  export type Props = { children?: JSX.Element };
  export type State = Record<string, never>;
}
