import { createEffect, onCleanup } from "solid-js";

type Rect = DOMRect;

const within = (rect: Rect, x: number, y: number) =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

const along = (start: number, end: number, value: number) =>
  end === start ? -1 : (value - start) / (end - start);

/** The hull between the facing edges of `a` and `b`, a cheap stand-in for floating-ui's safePolygon. */
export function inSafeArea(a: Element, b: Element, x: number, y: number) {
  const r = a.getBoundingClientRect();
  const f = b.getBoundingClientRect();
  if (within(r, x, y) || within(f, x, y)) return true;
  let t = -1;
  let low = 0;
  let high = 0;
  let cross = 0;
  if (f.top >= r.bottom - 1 || f.bottom <= r.top + 1) {
    const below = f.top >= r.bottom - 1;
    t = below
      ? along(r.bottom - 1, f.top + 1, y)
      : along(r.top + 1, f.bottom - 1, y);
    low = lerp(r.left, f.left, t);
    high = lerp(r.right, f.right, t);
    cross = x;
  } else if (f.left >= r.right - 1 || f.right <= r.left + 1) {
    const right = f.left >= r.right - 1;
    t = right
      ? along(r.right - 1, f.left + 1, x)
      : along(r.left + 1, f.right - 1, x);
    low = lerp(r.top, f.top, t);
    high = lerp(r.bottom, f.bottom, t);
    cross = y;
  }
  return t >= 0 && t <= 1 && cross >= low && cross <= high;
}

export type HoverIntentOptions = {
  enabled: () => boolean;
  delay: () => number;
  closeDelay: () => number;
  /** Plain mirror of the open state, read in handlers. */
  isOpen: () => boolean;
  /** False when a hover leave must not close, for example after a click opened it. */
  closable?: () => boolean;
  reference: () => Element | undefined;
  /** The hoverable popup, `undefined` closes as soon as the pointer leaves the reference. */
  floating: () => Element | undefined;
  onOpen: (event: PointerEvent) => void;
  onClose: (event: PointerEvent) => void;
  /**
   * While the pointer travels from the reference to the open popup, everything in this scope
   * but the two ignores the pointer, so it never opens a sibling on the way. Like Base UI's
   * `safePolygon({ blockPointerEvents })`.
   */
  blockScope?: () => HTMLElement | undefined;
};

const blockers = new WeakMap<HTMLElement, () => void>();

function blockPointer(
  scope: HTMLElement,
  reference: Element,
  floating: Element,
) {
  blockers.get(scope)?.();
  const styled = [scope, reference, floating].filter(
    (element) => element instanceof HTMLElement,
  );
  scope.style.pointerEvents = "none";
  for (const element of styled.slice(1)) element.style.pointerEvents = "auto";
  const clear = () => {
    if (blockers.get(scope) !== clear) return;
    blockers.delete(scope);
    for (const element of styled)
      element.style.removeProperty("pointer-events");
  };
  blockers.set(scope, clear);
  return clear;
}

/** Mouse hover open and close with delays, like floating-ui's useHover with a safe area. */
export function createHoverIntent(options: HoverIntentOptions) {
  let openTimer = 0;
  let closeTimer = 0;
  let tracking: ((event: PointerEvent) => void) | undefined;
  let unblock: (() => void) | undefined;
  const release = () => {
    unblock?.();
    unblock = undefined;
  };

  const stopTracking = () => {
    if (tracking) document.removeEventListener("pointermove", tracking);
    tracking = undefined;
  };
  const cancelClose = () => {
    clearTimeout(closeTimer);
    closeTimer = 0;
    stopTracking();
  };
  const cancel = () => {
    clearTimeout(openTimer);
    openTimer = 0;
    cancelClose();
    release();
  };
  const scheduleClose = (event: PointerEvent) => {
    stopTracking();
    clearTimeout(closeTimer);
    const delay = options.closeDelay();
    if (delay <= 0) options.onClose(event);
    else
      closeTimer = window.setTimeout(() => {
        closeTimer = 0;
        options.onClose(event);
      }, delay);
  };
  const leave = (event: PointerEvent) => {
    clearTimeout(openTimer);
    openTimer = 0;
    if (event.pointerType === "touch" || !options.isOpen()) return release();
    const closable = () => options.closable?.() ?? true;
    const reference = options.reference();
    const floating = options.floating();
    if (!reference || !floating) {
      release();
      if (closable()) scheduleClose(event);
      return;
    }
    stopTracking();
    const check = (move: PointerEvent) => {
      if (inSafeArea(reference, floating, move.clientX, move.clientY)) return;
      release();
      if (closable()) scheduleClose(move);
      else stopTracking();
    };
    tracking = check;
    document.addEventListener("pointermove", check);
    check(event);
  };
  onCleanup(cancel);
  const block = () => {
    const scope = options.blockScope?.();
    const reference = options.reference();
    const floating = options.floating();
    if (!scope || !reference || !floating) return;
    release();
    unblock = blockPointer(scope, reference, floating);
  };

  return {
    cancel,
    reference: {
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType === "touch" || !options.enabled()) return;
        cancelClose();
        block();
        if (options.isOpen()) return;
        clearTimeout(openTimer);
        const delay = options.delay();
        if (delay <= 0) options.onOpen(event);
        else
          openTimer = window.setTimeout(() => {
            openTimer = 0;
            options.onOpen(event);
          }, delay);
      },
      onPointerLeave: leave,
    },
    floating: {
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        cancelClose();
        release();
      },
      onPointerLeave: leave,
    },
  };
}

/**
 * Outside press and Escape through plain listeners. Hover opened popups use this instead of a
 * CloseWatcher, which would join the group of an open menu and close it on the same Escape.
 */
export function createDismiss(options: {
  active: () => boolean;
  inside: (target: Node) => boolean;
  onDismiss: (
    reason: "outside-press" | "escape-key",
    event: PointerEvent | KeyboardEvent,
  ) => void;
}) {
  const down = (event: PointerEvent) => {
    if (event.target instanceof Node && !options.inside(event.target))
      options.onDismiss("outside-press", event);
  };
  const key = (event: KeyboardEvent) => {
    if (event.key === "Escape" && !event.defaultPrevented)
      options.onDismiss("escape-key", event);
  };
  createEffect(
    () => options.active(),
    (active) => {
      if (!active) return;
      document.addEventListener("pointerdown", down, true);
      document.addEventListener("keydown", key);
      return () => {
        document.removeEventListener("pointerdown", down, true);
        document.removeEventListener("keydown", key);
      };
    },
  );
}

const TABBABLE =
  "a[href],area[href],button,input,select,textarea,iframe,summary,[contenteditable=''],[contenteditable=true],[tabindex]";

/** Elements reachable with Tab inside `root`, in document order. */
export function tabbables(root: ParentNode = document): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(":disabled, [inert] *, [inert]") &&
      element.checkVisibility(),
  );
}

/** Whether focus arrived from the keyboard, Base UI opens tooltips on focus only then. */
export const focusVisible = (element: Element) =>
  element.matches(":focus-visible");
