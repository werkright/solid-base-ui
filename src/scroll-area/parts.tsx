import type { JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  merge,
  omit,
  onCleanup,
  onSettled,
  useContext,
} from "solid-js";
import { useDirection } from "../direction-provider/parts";
import { renderElement, type BaseProps } from "../internals/render";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Axis = "vertical" | "horizontal";
type Size = { width: number; height: number };
type Edges = { xStart: boolean; xEnd: boolean; yStart: boolean; yEnd: boolean };
type Offsets = { xStart: number; xEnd: number; yStart: number; yEnd: number };
type Hidden = { x: boolean; y: boolean; corner: boolean };

const SCROLL_TIMEOUT = 500;
const MIN_THUMB_SIZE = 16;
const EDGE_TOLERANCE = 1;
const OVERFLOW_VARS = [
  "--scroll-area-overflow-x-start",
  "--scroll-area-overflow-x-end",
  "--scroll-area-overflow-y-start",
  "--scroll-area-overflow-y-end",
];

function sameShape<T extends object>(a: T, b: T) {
  for (const key in b) if (a[key] !== b[key]) return false;
  return true;
}

/** A signal holding an object, written only when a field changed. */
function createShape<T extends object>(initial: T) {
  const [value, setValue] = createSignal<T>(() => initial);
  let current = initial;
  return [
    value,
    (next: T) => {
      if (sameShape(current, next)) return;
      current = next;
      setValue(() => next);
    },
  ] as const;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function normalizeOffset(value: number, max: number) {
  if (max <= 0) return 0;
  const clamped = clamp(value, 0, max);
  const nearStart = clamped <= EDGE_TOLERANCE;
  const nearEnd = max - clamped <= EDGE_TOLERANCE;
  if (nearStart && nearEnd) return clamped <= max - clamped ? 0 : max;
  if (nearStart) return 0;
  if (nearEnd) return max;
  return clamped;
}

function getOffset(
  element: Element | undefined,
  prop: "margin" | "padding",
  axis: "x" | "y",
) {
  if (!element) return 0;
  const styles = getComputedStyle(element);
  const side = axis === "x" ? "inline" : "block";
  const start = parseFloat(styles.getPropertyValue(`${prop}-${side}-start`));
  if (axis === "x" && prop === "margin") return start * 2;
  return start + parseFloat(styles.getPropertyValue(`${prop}-${side}-end`));
}

const isRtl = (element: Element) =>
  getComputedStyle(element).direction === "rtl";

function overscrollThumb(
  thumb: HTMLElement,
  sizeVar: string,
  fromStart: number,
  maxScroll: number,
  content: number,
  size: number,
  maxOffset: number,
) {
  const clamped = clamp(fromStart, 0, maxScroll);
  const overscroll = fromStart - clamped;
  const next = Math.max(
    MIN_THUMB_SIZE,
    (size * content) / (content + Math.abs(overscroll)),
  );
  thumb.style.setProperty(sizeVar, overscroll ? `${next}px` : "");
  const offset = maxScroll ? (clamped / maxScroll) * maxOffset : 0;
  return offset + (overscroll > 0 ? size - next : 0);
}

let overflowVarsRegistered = false;

// Unregistered custom properties inherit, so nested scroll areas would read their parent's edges.
function registerOverflowVars() {
  if (overflowVarsRegistered) return;
  overflowVarsRegistered = true;
  for (const name of OVERFLOW_VARS)
    try {
      CSS.registerProperty({
        name,
        syntax: "<length>",
        inherits: false,
        initialValue: "0px",
      });
    } catch {
      // Already registered by another copy of the library.
    }
}

type Elements = {
  root?: HTMLElement;
  viewport?: HTMLElement;
  scrollbarX?: HTMLElement;
  scrollbarY?: HTMLElement;
  thumbX?: HTMLElement;
  thumbY?: HTMLElement;
  corner?: HTMLElement;
};

function createScrollArea(threshold: () => RootProps["overflowEdgeThreshold"]) {
  const elements: Elements = {};
  const [hovering, setHovering] = createSignal(false);
  const [scrollingX, setScrollingX] = createSignal(false);
  const [scrollingY, setScrollingY] = createSignal(false);
  const [touch, setTouch] = createSignal(false);
  const [measured, setMeasured] = createSignal(false);
  const [cornerSize, setCornerSize] = createShape<Size>({
    width: 0,
    height: 0,
  });
  const [thumbSize, setThumbSize] = createShape<Size>({ width: 0, height: 0 });
  const [offsets, setOffsets] = createShape<Offsets>({
    xStart: 0,
    xEnd: 0,
    yStart: 0,
    yEnd: 0,
  });
  const [hidden, setHidden] = createShape<Hidden>({
    x: true,
    y: true,
    corner: true,
  });
  const timers = { x: 0, y: 0 };
  let last = { x: 0, y: 0 };
  let cornerSized = false;

  const startScrolling = (vertical: boolean) => {
    const set = vertical ? setScrollingY : setScrollingX;
    const key = vertical ? "y" : "x";
    set(true);
    clearTimeout(timers[key]);
    timers[key] = window.setTimeout(() => set(false), SCROLL_TIMEOUT);
  };

  const scrolled = (x: number, y: number) => {
    if (y !== last.y) startScrolling(true);
    if (x !== last.x) startScrolling(false);
    last = { x, y };
  };

  const thresholds = () => {
    const value = threshold();
    const all =
      typeof value === "number"
        ? { xStart: value, xEnd: value, yStart: value, yEnd: value }
        : value;
    return {
      xStart: Math.max(0, all?.xStart ?? 0),
      xEnd: Math.max(0, all?.xEnd ?? 0),
      yStart: Math.max(0, all?.yStart ?? 0),
      yEnd: Math.max(0, all?.yEnd ?? 0),
    };
  };

  /** Base UI's computeThumbPosition: sizes, offsets, edges and the corner from the viewport. */
  const update = () => {
    const viewport = elements.viewport;
    if (!viewport) return;
    const { scrollbarX, scrollbarY, thumbX, thumbY } = elements;
    setMeasured(true);
    const contentHeight = viewport.scrollHeight;
    const contentWidth = viewport.scrollWidth;
    if (contentHeight === 0 || contentWidth === 0) return;
    const viewportHeight = viewport.clientHeight;
    const viewportWidth = viewport.clientWidth;
    const { scrollTop, scrollLeft } = viewport;
    const rtl = isRtl(viewport);
    const hiddenY = viewportHeight >= contentHeight;
    const hiddenX = viewportWidth >= contentWidth;
    const maxLeft = Math.max(0, contentWidth - viewportWidth);
    const maxTop = Math.max(0, contentHeight - viewportHeight);
    const leftFromStart = hiddenX
      ? 0
      : normalizeOffset(rtl ? -scrollLeft : scrollLeft, maxLeft);
    const topFromStart = hiddenY ? 0 : normalizeOffset(scrollTop, maxTop);
    const leftFromEnd = hiddenX ? 0 : maxLeft - leftFromStart;
    const topFromEnd = hiddenY ? 0 : maxTop - topFromStart;
    const cornerWidth = !hiddenX && !hiddenY ? scrollbarY?.offsetWidth || 0 : 0;
    const cornerHeight =
      !hiddenX && !hiddenY ? scrollbarX?.offsetHeight || 0 : 0;
    const cornerWidthOffset = cornerSized ? 0 : cornerWidth;
    const cornerHeightOffset = cornerSized ? 0 : cornerHeight;
    const scrollbarXOffset = getOffset(scrollbarX, "padding", "x");
    const scrollbarYOffset = getOffset(scrollbarY, "padding", "y");
    const thumbXOffset = getOffset(thumbX, "margin", "x");
    const thumbYOffset = getOffset(thumbY, "margin", "y");
    const idealWidth =
      (hiddenX ? 0 : viewportWidth) - scrollbarXOffset - thumbXOffset;
    const idealHeight =
      (hiddenY ? 0 : viewportHeight) - scrollbarYOffset - thumbYOffset;
    const maxWidth = scrollbarX
      ? Math.min(scrollbarX.offsetWidth - cornerWidthOffset, idealWidth)
      : idealWidth;
    const maxHeight = scrollbarY
      ? Math.min(scrollbarY.offsetHeight - cornerHeightOffset, idealHeight)
      : idealHeight;
    const width = Math.max(
      MIN_THUMB_SIZE,
      maxWidth * (viewportWidth / contentWidth),
    );
    const height = Math.max(
      MIN_THUMB_SIZE,
      maxHeight * (viewportHeight / contentHeight),
    );
    setThumbSize({ width, height });
    if (scrollbarY && thumbY) {
      const offset = overscrollThumb(
        thumbY,
        "--scroll-area-thumb-height",
        scrollTop,
        maxTop,
        contentHeight,
        height,
        scrollbarY.offsetHeight - height - scrollbarYOffset - thumbYOffset,
      );
      thumbY.style.transform = `translate3d(0,${offset}px,0)`;
    }
    if (scrollbarX && thumbX) {
      const offset = overscrollThumb(
        thumbX,
        "--scroll-area-thumb-width",
        rtl ? -scrollLeft : scrollLeft,
        maxLeft,
        contentWidth,
        width,
        scrollbarX.offsetWidth - width - scrollbarXOffset - thumbXOffset,
      );
      thumbX.style.transform = `translate3d(${rtl ? -offset : offset}px,0,0)`;
    }
    const metrics = [leftFromStart, leftFromEnd, topFromStart, topFromEnd];
    OVERFLOW_VARS.forEach((name, index) =>
      viewport.style.setProperty(name, `${metrics[index]}px`),
    );
    if (elements.corner) {
      cornerSized = cornerWidth > 0 || cornerHeight > 0;
      setCornerSize({ width: cornerWidth, height: cornerHeight });
    }
    setHidden({ x: hiddenX, y: hiddenY, corner: hiddenX || hiddenY });
    setOffsets({
      xStart: leftFromStart,
      xEnd: leftFromEnd,
      yStart: topFromStart,
      yEnd: topFromEnd,
    });
  };

  // Derived, so a changed threshold moves the edges without another measurement.
  const edges = createMemo((): Edges => {
    const offset = offsets();
    const limits = thresholds();
    const off = hidden();
    return {
      xStart: !off.x && offset.xStart > limits.xStart,
      xEnd: !off.x && offset.xEnd > limits.xEnd,
      yStart: !off.y && offset.yStart > limits.yStart,
      yEnd: !off.y && offset.yEnd > limits.yEnd,
    };
  });

  // Thumb dragging
  let pointer: number | null = null;
  let axis: Axis = "vertical";
  let start = { x: 0, y: 0, top: 0, left: 0 };
  let savedSnap: string | null = null;

  const disableSnap = () => {
    const viewport = elements.viewport;
    if (viewport && savedSnap === null) {
      savedSnap = viewport.style.scrollSnapType;
      viewport.style.scrollSnapType = "none";
    }
  };

  const thumbOf = (vertical: boolean) =>
    vertical ? elements.thumbY : elements.thumbX;

  const pointerDown = (event: PointerEvent, orientation: Axis) => {
    if (event.button !== 0) return;
    if (
      pointer !== null &&
      thumbOf(axis === "vertical")?.hasPointerCapture(pointer)
    )
      return;
    pointer = event.pointerId;
    axis = orientation;
    const viewport = elements.viewport;
    start = {
      x: event.clientX,
      y: event.clientY,
      top: viewport?.scrollTop ?? 0,
      left: viewport?.scrollLeft ?? 0,
    };
    disableSnap();
    thumbOf(orientation === "vertical")?.setPointerCapture(event.pointerId);
  };

  const pointerUp = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    (axis === "vertical" ? setScrollingY : setScrollingX)(false);
    if (savedSnap !== null) {
      if (elements.viewport) elements.viewport.style.scrollSnapType = savedSnap;
      savedSnap = null;
    }
    const thumb = thumbOf(axis === "vertical");
    if (thumb?.hasPointerCapture(event.pointerId))
      thumb.releasePointerCapture(event.pointerId);
  };

  const pointerMove = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    if (event.buttons % 2 === 0) return pointerUp(event);
    const viewport = elements.viewport;
    const vertical = axis === "vertical";
    const thumb = thumbOf(vertical);
    const scrollbar = vertical ? elements.scrollbarY : elements.scrollbarX;
    if (!viewport || !thumb || !scrollbar) return;
    const key = vertical ? "y" : "x";
    const thumbLength = vertical ? thumb.offsetHeight : thumb.offsetWidth;
    const track = vertical ? scrollbar.offsetHeight : scrollbar.offsetWidth;
    const maxOffset =
      track -
      thumbLength -
      getOffset(scrollbar, "padding", key) -
      getOffset(thumb, "margin", key);
    const delta = vertical ? event.clientY - start.y : event.clientX - start.x;
    const ratio = maxOffset <= 0 ? 0 : delta / maxOffset;
    const scrollable = vertical
      ? viewport.scrollHeight - viewport.clientHeight
      : viewport.scrollWidth - viewport.clientWidth;
    if (vertical) viewport.scrollTop = start.top + ratio * scrollable;
    else viewport.scrollLeft = start.left + ratio * scrollable;
    event.preventDefault();
    startScrolling(vertical);
  };

  onCleanup(() => {
    clearTimeout(timers.x);
    clearTimeout(timers.y);
  });

  return {
    elements,
    hovering,
    setHovering,
    scrollingX,
    scrollingY,
    touch,
    setTouch,
    measured,
    cornerSize,
    thumbSize,
    edges,
    hidden,
    update,
    scrolled,
    disableSnap,
    pointerDown,
    pointerMove,
    pointerUp,
  };
}

type ScrollArea = ReturnType<typeof createScrollArea>;

const ScrollAreaContext = createContext<ScrollArea | null>(null);

function useScrollArea(part: string) {
  const context = useContext(ScrollAreaContext);
  if (!context)
    throw new Error(
      `Base UI: <ScrollArea.${part}> must be placed within <ScrollArea.Root>.`,
    );
  return context;
}

// Root

export type RootState = {
  scrolling: boolean;
  hasOverflowX: boolean;
  hasOverflowY: boolean;
  overflowXStart: boolean;
  overflowXEnd: boolean;
  overflowYStart: boolean;
  overflowYEnd: boolean;
  cornerHidden: boolean;
};

const rootAttributes = {
  "data-scrolling": (s: RootState) => s.scrolling,
  "data-has-overflow-x": (s: RootState) => s.hasOverflowX,
  "data-has-overflow-y": (s: RootState) => s.hasOverflowY,
  "data-overflow-x-start": (s: RootState) => s.overflowXStart,
  "data-overflow-x-end": (s: RootState) => s.overflowXEnd,
  "data-overflow-y-start": (s: RootState) => s.overflowYStart,
  "data-overflow-y-end": (s: RootState) => s.overflowYEnd,
};

function rootState(area: ScrollArea): RootState {
  return {
    get scrolling() {
      return area.scrollingX() || area.scrollingY();
    },
    get hasOverflowX() {
      return !area.hidden().x;
    },
    get hasOverflowY() {
      return !area.hidden().y;
    },
    get overflowXStart() {
      return area.edges().xStart;
    },
    get overflowXEnd() {
      return area.edges().xEnd;
    },
    get overflowYStart() {
      return area.edges().yStart;
    },
    get overflowYEnd() {
      return area.edges().yEnd;
    },
    get cornerHidden() {
      return area.hidden().corner;
    },
  };
}

export type RootProps = Div &
  BaseProps<RootState> & {
    overflowEdgeThreshold?:
      | number
      | Partial<{ xStart: number; xEnd: number; yStart: number; yEnd: number }>;
  };

export function Root(props: RootProps) {
  const rest = omit(props, "overflowEdgeThreshold");
  const area = createScrollArea(() => props.overflowEdgeThreshold);
  const hover = (event: PointerEvent) => {
    area.setTouch(event.pointerType === "touch");
    if (event.pointerType !== "touch")
      area.setHovering(
        event.target instanceof Node &&
          (area.elements.root?.contains(event.target) ?? false),
      );
  };
  return (
    <ScrollAreaContext value={area}>
      {renderElement("div", rest, {
        state: rootState(area),
        attributes: rootAttributes,
        props: {
          role: "presentation",
          ref: (node: HTMLElement) => (area.elements.root = node),
          onPointerEnter: hover,
          onPointerMove: hover,
          onPointerDown: (event: PointerEvent) =>
            area.setTouch(event.pointerType === "touch"),
          onPointerLeave: () => area.setHovering(false),
          get style(): JSX.CSSProperties {
            const corner = area.cornerSize();
            return {
              position: "relative",
              "--scroll-area-corner-height": `${corner.height}px`,
              "--scroll-area-corner-width": `${corner.width}px`,
            };
          },
        },
      })}
    </ScrollAreaContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = RootState;
}

// Viewport

export type ViewportState = RootState;
export type ViewportProps = Div & BaseProps<ViewportState>;

export function Viewport(props: ViewportProps) {
  const area = useScrollArea("Viewport");
  const direction = useDirection();
  let programmatic = true;
  let scrollEnd = 0;
  const interacted = () => (programmatic = false);
  // The thumb math reads the direction from layout, so a flip measures again.
  createEffect(direction, () => area.update(), { defer: true });
  onSettled(() => {
    const viewport = area.elements.viewport;
    if (!viewport) return;
    registerOverflowVars();
    area.update();
    if (viewport.matches(":hover")) area.setHovering(true);
    const observer = new ResizeObserver(() => area.update());
    observer.observe(viewport);
    // Content that animates in changes size without resizing the viewport.
    const animations = viewport
      .getAnimations({ subtree: true })
      .filter(
        (animation) => animation.effect?.getTiming().iterations !== Infinity,
      );
    if (animations.length)
      void Promise.allSettled(animations.map((a) => a.finished)).then(
        area.update,
      );
    return () => {
      observer.disconnect();
      clearTimeout(scrollEnd);
    };
  });
  return renderElement("div", props, {
    state: rootState(area),
    attributes: rootAttributes,
    props: {
      ref: (node: HTMLElement) => (area.elements.viewport = node),
      get tabindex() {
        const hidden = area.hidden();
        return hidden.x && hidden.y ? -1 : 0;
      },
      // Native scrolling stays, only its scrollbars are swapped for ours.
      style: { overflow: "scroll", "scrollbar-width": "none" },
      onScroll: (event: Event) => {
        const viewport = event.currentTarget;
        if (!(viewport instanceof HTMLElement)) return;
        area.update();
        if (area.touch() || !programmatic)
          area.scrolled(viewport.scrollLeft, viewport.scrollTop);
        clearTimeout(scrollEnd);
        scrollEnd = window.setTimeout(() => (programmatic = true), 100);
      },
      onWheel: interacted,
      onPointerMove: interacted,
      onPointerEnter: interacted,
      onKeyDown: interacted,
    },
  });
}

export namespace Viewport {
  export type Props = ViewportProps;
  export type State = ViewportState;
}

// Content

export type ContentState = RootState;
export type ContentProps = Div & BaseProps<ContentState>;

export function Content(props: ContentProps) {
  const area = useScrollArea("Content");
  let element: HTMLElement | undefined;
  onSettled(() => {
    if (!element) return;
    let initial = true;
    const observer = new ResizeObserver(() => {
      if (initial) return void (initial = false);
      area.update();
    });
    observer.observe(element);
    return () => observer.disconnect();
  });
  return renderElement("div", props, {
    state: rootState(area),
    attributes: rootAttributes,
    props: {
      role: "presentation",
      ref: (node: HTMLElement) => (element = node),
      style: { "min-width": "fit-content" },
    },
  });
}

export namespace Content {
  export type Props = ContentProps;
  export type State = ContentState;
}

// Scrollbar

export type ScrollbarState = RootState & {
  hovering: boolean;
  scrolling: boolean;
  orientation: Axis;
};

const ScrollbarContext = createContext<() => Axis>(() => "vertical");

export type ScrollbarProps = Div &
  BaseProps<ScrollbarState> & { orientation?: Axis; keepMounted?: boolean };

export function Scrollbar(props: ScrollbarProps) {
  const area = useScrollArea("Scrollbar");
  const rest = omit(props, "orientation", "keepMounted");
  const orientation = () => props.orientation ?? "vertical";
  const vertical = () => orientation() === "vertical";
  const base = rootState(area);
  const state: ScrollbarState = merge(base, {
    get hovering() {
      return area.hovering();
    },
    get scrolling() {
      return vertical() ? area.scrollingY() : area.scrollingX();
    },
    get orientation() {
      return orientation();
    },
  });
  const onWheel = (event: WheelEvent) => {
    const viewport = area.elements.viewport;
    if (!viewport || event.ctrlKey) return;
    const horizontal = !vertical();
    const delta = horizontal ? event.deltaX : event.deltaY;
    if (delta === 0) return;
    const max = horizontal
      ? viewport.scrollWidth - viewport.clientWidth
      : viewport.scrollHeight - viewport.clientHeight;
    const rtl = horizontal && isRtl(viewport);
    const min = rtl ? -max : 0;
    const top = rtl ? 0 : max;
    const value = horizontal ? viewport.scrollLeft : viewport.scrollTop;
    if ((value <= min && delta < 0) || (value >= top && delta > 0)) return;
    event.preventDefault();
    const next = Math.min(top, Math.max(min, value + delta));
    if (horizontal) viewport.scrollLeft = next;
    else viewport.scrollTop = next;
    area.scrolled(viewport.scrollLeft, viewport.scrollTop);
  };
  const Element = () => {
    let element: HTMLElement | undefined;
    onSettled(() => {
      const node = element;
      if (!node) return;
      // Passive listeners cannot keep the page from scrolling, so this one is added by hand.
      node.addEventListener("wheel", onWheel, { passive: false });
      return () => {
        node.removeEventListener("wheel", onWheel);
        if (vertical()) area.elements.scrollbarY = undefined;
        else area.elements.scrollbarX = undefined;
      };
    });
    return renderElement("div", rest, {
      state,
      attributes: {
        ...rootAttributes,
        "data-orientation": (s) => s.orientation,
        "data-hovering": (s) => s.hovering,
        "data-scrolling": (s) => s.scrolling,
      },
      props: {
        "aria-hidden": "true",
        ref: (node: HTMLElement) => {
          element = node;
          if (vertical()) area.elements.scrollbarY = node;
          else area.elements.scrollbarX = node;
        },
        onPointerDown: (event: PointerEvent) => {
          if (event.button !== 0) return;
          const isVertical = vertical();
          const thumb = isVertical
            ? area.elements.thumbY
            : area.elements.thumbX;
          const viewport = area.elements.viewport;
          const scrollbar = event.currentTarget;
          if (
            !thumb ||
            !viewport ||
            !(scrollbar instanceof HTMLElement) ||
            (event.target instanceof Node && thumb.contains(event.target))
          )
            return;
          const key = isVertical ? "y" : "x";
          const thumbOffset = getOffset(thumb, "margin", key);
          const scrollbarOffset = getOffset(scrollbar, "padding", key);
          const thumbLength = isVertical
            ? thumb.offsetHeight
            : thumb.offsetWidth;
          const rect = scrollbar.getBoundingClientRect();
          const click =
            (isVertical
              ? event.clientY - rect.top
              : event.clientX - rect.left) -
            thumbLength / 2 -
            scrollbarOffset +
            thumbOffset / 2;
          const track = isVertical
            ? scrollbar.offsetHeight
            : scrollbar.offsetWidth;
          const maxOffset = track - thumbLength - scrollbarOffset - thumbOffset;
          if (maxOffset <= 0) return;
          const ratio = click / maxOffset;
          const distance = isVertical
            ? viewport.scrollHeight - viewport.clientHeight
            : viewport.scrollWidth - viewport.clientWidth;
          area.disableSnap();
          if (isVertical) viewport.scrollTop = ratio * distance;
          else if (isRtl(viewport))
            viewport.scrollLeft = -(1 - ratio) * distance;
          else viewport.scrollLeft = ratio * distance;
          area.scrolled(viewport.scrollLeft, viewport.scrollTop);
          area.pointerDown(event, orientation());
        },
        onMouseDown: (event: MouseEvent) => event.preventDefault(),
        onPointerUp: area.pointerUp,
        onPointerCancel: area.pointerUp,
        get style(): JSX.CSSProperties {
          const size = area.thumbSize();
          return {
            position: "absolute",
            "touch-action": "none",
            "user-select": "none",
            visibility:
              !area.measured() && !props.keepMounted ? "hidden" : undefined,
            ...(vertical()
              ? {
                  top: "0",
                  bottom: "var(--scroll-area-corner-height)",
                  "inset-inline-end": "0",
                  "--scroll-area-thumb-height": `${size.height}px`,
                }
              : {
                  "inset-inline-start": "0",
                  "inset-inline-end": "var(--scroll-area-corner-width)",
                  bottom: "0",
                  "--scroll-area-thumb-width": `${size.width}px`,
                }),
          };
        },
      },
    });
  };
  return (
    <Show
      when={
        props.keepMounted || (vertical() ? !area.hidden().y : !area.hidden().x)
      }
    >
      <ScrollbarContext value={orientation}>
        <Element />
      </ScrollbarContext>
    </Show>
  );
}

export namespace Scrollbar {
  export type Props = ScrollbarProps;
  export type State = ScrollbarState;
}

// Thumb

export type ThumbState = { scrolling: boolean; orientation: Axis };
export type ThumbProps = Div & BaseProps<ThumbState>;

export function Thumb(props: ThumbProps) {
  const area = useScrollArea("Thumb");
  const orientation = useContext(ScrollbarContext);
  const vertical = () => orientation() === "vertical";
  onSettled(() => () => {
    if (vertical()) area.elements.thumbY = undefined;
    else area.elements.thumbX = undefined;
  });
  const state: ThumbState = {
    get scrolling() {
      return vertical() ? area.scrollingY() : area.scrollingX();
    },
    get orientation() {
      return orientation();
    },
  };
  return renderElement("div", props, {
    state,
    attributes: {
      "data-orientation": (s) => s.orientation,
      "data-scrolling": (s) => s.scrolling,
    },
    props: {
      ref: (node: HTMLElement) => {
        if (vertical()) area.elements.thumbY = node;
        else area.elements.thumbX = node;
        // The scrollbar mounts after the first measurement, so measure again with the thumb.
        queueMicrotask(area.update);
      },
      onPointerDown: (event: PointerEvent) =>
        area.pointerDown(event, orientation()),
      onPointerMove: area.pointerMove,
      onPointerUp: area.pointerUp,
      onPointerCancel: area.pointerUp,
      get style(): JSX.CSSProperties {
        return {
          visibility: area.measured() ? undefined : "hidden",
          ...(vertical()
            ? { height: "var(--scroll-area-thumb-height)" }
            : { width: "var(--scroll-area-thumb-width)" }),
        };
      },
    },
  });
}

export namespace Thumb {
  export type Props = ThumbProps;
  export type State = ThumbState;
}

// Corner

export type CornerProps = Div & BaseProps<Record<string, never>>;

export function Corner(props: CornerProps) {
  const area = useScrollArea("Corner");
  onSettled(() => () => {
    area.elements.corner = undefined;
  });
  return (
    <Show when={!area.hidden().corner}>
      {renderElement("div", props, {
        state: {},
        props: {
          "aria-hidden": "true",
          ref: (node: HTMLElement) => {
            area.elements.corner = node;
            queueMicrotask(area.update);
          },
          get style(): JSX.CSSProperties {
            const size = area.cornerSize();
            return {
              position: "absolute",
              bottom: "0",
              "inset-inline-end": "0",
              width: `${size.width}px`,
              height: `${size.height}px`,
            };
          },
        },
      })}
    </Show>
  );
}

export namespace Corner {
  export type Props = CornerProps;
  export type State = Record<string, never>;
}
