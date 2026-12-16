import type { JSX } from "@solidjs/web";
import {
  For,
  Show,
  children,
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  onCleanup,
  onSettled,
  useContext,
} from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { visuallyHidden } from "../internals/number";
import {
  Portal as PopupPortal,
  isClipped,
  type PortalProps,
  type PortalState,
  positionerStyle,
  type Align,
  type PositionerOptions,
  type Side,
} from "../internals/popup";
import {
  mergeProps,
  renderElement,
  transitionAttributes,
  type BaseProps,
  type TransitionStatus,
} from "../internals/render";
import { useId } from "../internals/state";
import {
  createToastStore,
  type ToastManager,
  type ToastManagerAddOptions,
  type ToastManagerPromiseOptions,
  type ToastManagerUpdateOptions,
  type ToastObject as StoreToast,
  type ToastStore,
} from "./store";

export { createToastManager } from "./store";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Button = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
>;
type Direction = "up" | "down" | "left" | "right";

const ToastContext = createContext<ToastStore | null>(null);

function useStore(part: string): ToastStore {
  const store = useContext(ToastContext);
  if (!store)
    throw new Error(
      `Base UI: useToastManager must be used within <Toast.Provider>. (${part})`,
    );
  return store;
}

// Provider

export type ToastProviderProps = {
  children?: JSX.Element;
  /** @default 5000 */
  timeout?: number;
  /** @default 3 */
  limit?: number;
  toastManager?: ToastManager<object>;
};

export function Provider(props: ToastProviderProps) {
  const store = createToastStore({
    timeout: () => props.timeout ?? 5000,
    limit: () => props.limit ?? 3,
  });
  createEffect(
    () => props.limit ?? 3,
    () => store.syncLimit(),
    { defer: true },
  );
  createEffect(
    () => props.toastManager,
    (manager) => (manager ? store.subscribe(manager) : undefined),
  );
  onCleanup(store.dispose);
  return <ToastContext value={store}>{props.children}</ToastContext>;
}

export namespace Provider {
  export type Props = ToastProviderProps;
  export type State = Record<string, never>;
}

// useToastManager

export type UseToastManagerReturnValue<
  Data extends object = Record<string, unknown>,
> = {
  readonly toasts: StoreToast<Data>[];
  add: <T extends Data = Data>(options: ToastManagerAddOptions<T>) => string;
  close: (id?: string) => void;
  update: <T extends Data = Data>(
    id: string,
    updates:
      | ToastManagerUpdateOptions<T>
      | ((previous: StoreToast<T>) => ToastManagerUpdateOptions<T>),
  ) => void;
  promise: <Value, T extends Data = Data>(
    promise: Promise<Value>,
    options: ToastManagerPromiseOptions<Value, T>,
  ) => Promise<Value>;
};

/** The provider's toasts (a reactive getter) and the methods that manage them. */
export function useToastManager<
  Data extends object = Record<string, unknown>,
>(): UseToastManagerReturnValue<Data> {
  const store = useStore("useToastManager");
  return {
    get toasts() {
      // `Data` is the caller's claim about `toast.data`, as in Base UI, the store cannot check it.
      return store
        .toasts()
        .filter(
          (toast): toast is typeof toast & StoreToast<Data> =>
            typeof toast.id === "string",
        );
    },
    add: store.addToast,
    close: store.closeToast,
    update: store.updateToast,
    promise: store.promiseToast,
  };
}

// Portal

export type ToastPortalProps = Omit<PortalProps, "keepMounted">;

/** Renders the viewport into `document.body`, on the client only like Base UI's portals. */
export function Portal(props: ToastPortalProps) {
  return <PopupPortal {...props} />;
}

export namespace Portal {
  export type Props = ToastPortalProps;
  export type State = PortalState;
}

// Viewport

export type ToastViewportState = { expanded: boolean };
export type ToastViewportProps = Div & BaseProps<ToastViewportState>;

function FocusGuard(props: { onFocus: (event: FocusEvent) => void }) {
  return (
    <span
      tabindex={0}
      aria-hidden="true"
      data-base-ui-focus-guard=""
      style={visuallyHidden}
      onFocus={(event) => props.onFocus(event)}
    />
  );
}

export function Viewport(props: ToastViewportProps) {
  const store = useStore("Viewport");
  const rest = omit(props, "children");
  let guarding = false;
  let readyForLeave = false;
  let touchActive = false;
  let focusTimer = 0;
  const empty = () => store.toasts().length === 0;
  const state: ToastViewportState = {
    get expanded() {
      return store.expanded();
    },
  };

  const onWindowBlur = (event: FocusEvent) => {
    if (event.target !== window) return;
    store.setWindowFocused(false);
    store.pauseTimers();
  };
  createEffect(
    () => (empty() ? undefined : store.viewport()),
    (viewport) => {
      if (!viewport) return;
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "F6" || event.target === viewport) return;
        event.preventDefault();
        store.setPrevFocus(
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null,
        );
        viewport.focus({ preventScroll: true });
        store.pauseTimers();
        store.setFocused(true);
      };
      const onFocus = (event: FocusEvent) => {
        if (event.relatedTarget) return;
        const target = event.target;
        const active = document.activeElement;
        if (
          target === window ||
          !(target instanceof Node && viewport.contains(target)) ||
          !active?.matches(":focus-visible")
        )
          store.resumeTimers();
        clearTimeout(focusTimer);
        focusTimer = window.setTimeout(() => store.setWindowFocused(true));
      };
      const onPointerDown = (event: PointerEvent) => {
        if (event.pointerType !== "touch") return;
        if (event.target instanceof Node && viewport.contains(event.target))
          return;
        store.resumeTimers();
        store.setHovering(false);
        store.setFocused(false);
      };
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("blur", onWindowBlur, true);
      window.addEventListener("focus", onFocus, true);
      document.addEventListener("pointerdown", onPointerDown, true);
      return () => {
        clearTimeout(focusTimer);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("blur", onWindowBlur, true);
        window.removeEventListener("focus", onFocus, true);
        document.removeEventListener("pointerdown", onPointerDown, true);
      };
    },
  );

  const flushLeave = () => {
    const ending = store
      .current()
      .some((toast) => toast.transitionStatus === "ending");
    if (ending || touchActive || !readyForLeave) return;
    store.setHovering(false);
    if (!store.isExpandedOrOutOfFocus()) store.resumeTimers();
    readyForLeave = false;
  };
  createEffect(
    () => store.toasts().some((toast) => toast.transitionStatus === "ending"),
    () => flushLeave(),
  );

  const onGuardFocus = (event: FocusEvent) => {
    guarding = true;
    const first =
      event.relatedTarget === store.viewport()
        ? store
            .current()
            .find(
              (toast) => toast.transitionStatus !== "ending" && !toast.limited,
            )
        : undefined;
    if (first?.ref?.current) first.ref.current.focus();
    else store.restoreFocus();
  };
  const onFocus = () => {
    if (guarding) {
      guarding = false;
      return;
    }
    if (store.isFocused()) return;
    if (document.activeElement?.matches(":focus-visible")) {
      store.setFocused(true);
      store.pauseTimers();
    }
  };
  const enter = () => {
    store.pauseTimers();
    store.setHovering(true);
    readyForLeave = false;
  };
  const guard = () => !empty() && store.prevFocus() !== null;
  const highPriority = () =>
    store.toasts().filter((toast) => toast.priority === "high");
  const content = (
    <>
      <Show when={guard()}>
        <FocusGuard onFocus={onGuardFocus} />
      </Show>
      {props.children}
      <Show when={guard()}>
        <FocusGuard onFocus={onGuardFocus} />
      </Show>
    </>
  );

  return (
    <>
      <Show when={guard()}>
        <FocusGuard onFocus={onGuardFocus} />
      </Show>
      {renderElement("div", rest, {
        state,
        attributes: { "data-expanded": (s) => s.expanded },
        props: {
          ref: store.setViewport,
          tabindex: -1,
          role: "region",
          "aria-live": "polite",
          "aria-atomic": "false",
          "aria-relevant": "additions text",
          "aria-label": "Notifications",
          get style(): JSX.CSSProperties {
            const height = store.toasts()[0]?.height;
            return height ? { "--toast-frontmost-height": `${height}px` } : {};
          },
          onMouseEnter: enter,
          onMouseMove: enter,
          onMouseLeave: () => {
            readyForLeave = true;
            flushLeave();
          },
          onFocus,
          onClick: onFocus,
          onBlur: (event: FocusEvent) => {
            const next = event.relatedTarget;
            if (
              !store.isFocused() ||
              (next instanceof Node && store.viewport()?.contains(next))
            )
              return;
            store.setFocused(false);
            if (!store.isExpandedOrOutOfFocus()) store.resumeTimers();
          },
          onKeyDown: (event: KeyboardEvent) => {
            if (
              event.key === "Tab" &&
              event.shiftKey &&
              event.target === store.viewport()
            ) {
              event.preventDefault();
              store.restoreFocus();
            }
          },
          onPointerDown: (event: PointerEvent) => {
            if (event.pointerType === "touch") touchActive = true;
          },
          onPointerUp: (event: PointerEvent) => {
            if (event.pointerType !== "touch") return;
            touchActive = false;
            flushLeave();
          },
          onPointerCancel: (event: PointerEvent) => {
            if (event.pointerType !== "touch") return;
            touchActive = false;
            flushLeave();
          },
          children: content,
        },
      })}
      <Show when={!store.focused() && highPriority().length > 0}>
        <div style={visuallyHidden}>
          <For each={highPriority()}>
            {(toast) => (
              <div role="alert" aria-atomic="true">
                <div>{toast.title}</div>
                <div>{toast.description}</div>
              </div>
            )}
          </For>
        </div>
      </Show>
    </>
  );
}

export namespace Viewport {
  export type Props = ToastViewportProps;
  export type State = ToastViewportState;
}

// Root

type ToastRootContext = {
  toast: () => StoreToast<object>;
  setTitleId: (id: string | undefined) => void;
  setDescriptionId: (id: string | undefined) => void;
  recalculateHeight: () => void;
  visibleIndex: () => number;
  expanded: () => boolean;
};

const RootContext = createContext<ToastRootContext | null>(null);

function useRoot(part: string): ToastRootContext {
  const context = useContext(RootContext);
  if (!context)
    throw new Error(
      `Base UI: ToastRootContext is missing. Toast parts must be used within <Toast.Root>. (${part})`,
    );
  return context;
}

export type ToastRootState = {
  transitionStatus: TransitionStatus;
  expanded: boolean;
  limited: boolean;
  type: string | undefined;
  swiping: boolean;
  swipeDirection: Direction | undefined;
};

export type ToastRootProps = Div &
  BaseProps<ToastRootState> & {
    toast: StoreToast<object>;
    swipeDirection?: Direction | Direction[];
  };

const SWIPE_THRESHOLD = 40;
const REVERSE_CANCEL_THRESHOLD = 10;
const IGNORE_SWIPE =
  'button,a,input,textarea,[role="button"],[data-swipe-ignore],[data-base-ui-swipe-ignore]';

const soften = (delta: number) =>
  delta > 0 ? delta ** 0.5 : -(Math.abs(delta) ** 0.5);

const displacement = (direction: Direction, x: number, y: number) =>
  direction === "up"
    ? -y
    : direction === "down"
      ? y
      : direction === "left"
        ? -x
        : x;

function elementTransform(element: HTMLElement) {
  const matrix = getComputedStyle(element).transform.match(
    /matrix(?:3d)?\(([^)]+)\)/,
  );
  if (!matrix?.[1]) return { x: 0, y: 0, scale: 1 };
  const values = matrix[1].split(", ").map(Number.parseFloat);
  if (values.length === 6)
    return {
      x: values[4]!,
      y: values[5]!,
      scale: Math.hypot(values[0]!, values[1]!),
    };
  return { x: values[12] ?? 0, y: values[13] ?? 0, scale: values[0] ?? 1 };
}

async function animationsFinished(element: Element) {
  await new Promise(requestAnimationFrame);
  await Promise.all(
    element
      .getAnimations()
      .map((animation) => animation.finished.catch(() => {})),
  );
}

export function Root(props: ToastRootProps) {
  const store = useStore("Root");
  const rest = omit(props, "toast", "swipeDirection");
  const [titleId, setTitleId] = createSignal<string>();
  const [descriptionId, setDescriptionId] = createSignal<string>();
  const [swipeDirection, setSwipeDirection] = createSignal<Direction>();
  const [swiping, setSwiping] = createSignal(false);
  const [offset, setOffset] = createSignal({ x: 0, y: 0 });
  const [initial, setInitial] = createSignal({ x: 0, y: 0, scale: 1 });
  const ref: { current: HTMLElement | null } = { current: null };
  let pointer: number | null = null;
  let start = { x: 0, y: 0 };
  let baseline = { x: 0, y: 0 };
  let intended: Direction | undefined;
  let maxDisplacement = 0;
  let cancelled = false;
  let firstMove = false;
  let realSwipe = false;
  let locked: "horizontal" | "vertical" | null = null;
  let current = { x: 0, y: 0 };
  let startTransform = { x: 0, y: 0, scale: 1 };
  let dragging: AbortController | undefined;

  const toast = () => props.toast;
  const directions = (): Direction[] => {
    if (toast().positionerProps?.anchor !== undefined) return [];
    const value = props.swipeDirection ?? ["down", "right"];
    return Array.isArray(value) ? value : [value];
  };
  const meta = () => store.metadata().get(toast().id);
  const visibleIndex = () => meta()?.visibleIndex ?? -1;

  let currentId: string | undefined;
  const recalculateHeight = () => {
    const element = ref.current;
    if (!element || currentId === undefined) return;
    const previous = element.style.height;
    element.style.height = "auto";
    const height = element.offsetHeight;
    element.style.height = previous;
    const stored = store.current().find((item) => item.id === currentId);
    if (stored && height !== stored.height)
      store.updateInternal(currentId, { ref, height });
  };

  // Measured on mount, then `data-starting-style` is dropped one frame later so the enter
  // transition runs from it.
  createEffect(
    () => toast().id,
    (id) => {
      if (currentId !== undefined && currentId !== id) {
        setSwipeDirection(undefined);
        setInitial({ x: 0, y: 0, scale: 1 });
        setDrag({ x: 0, y: 0 });
      }
      currentId = id;
      recalculateHeight();
      const frame = requestAnimationFrame(() =>
        store.updateInternal(id, { ref, transitionStatus: undefined }),
      );
      return () => cancelAnimationFrame(frame);
    },
  );

  createEffect(
    () => (toast().transitionStatus === "ending" ? toast().id : undefined),
    (id) => {
      if (id === undefined || !ref.current) return;
      void animationsFinished(ref.current).then(() => {
        if (
          store.current().find((item) => item.id === id)?.transitionStatus ===
          "ending"
        )
          store.removeToast(id);
      });
    },
  );

  onCleanup(() => dragging?.abort());

  const setDrag = (next: { x: number; y: number }) => {
    current = next;
    setOffset(next);
  };

  const damp = (x: number, y: number) => {
    const list = directions();
    return {
      x:
        (x > 0 && !list.includes("right")) || (x < 0 && !list.includes("left"))
          ? soften(x)
          : x,
      y:
        (y > 0 && !list.includes("down")) || (y < 0 && !list.includes("up"))
          ? soften(y)
          : y,
    };
  };

  const swipeEnd = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    dragging?.abort();
    dragging = undefined;
    setSwiping(false);
    realSwipe = false;
    locked = null;
    const from = startTransform;
    if (event.type === "pointercancel" || cancelled) {
      setDrag({ x: from.x, y: from.y });
      setSwipeDirection(undefined);
      return;
    }
    const dx = current.x - from.x;
    const dy = current.y - from.y;
    const dismiss = directions().find(
      (direction) => displacement(direction, dx, dy) > SWIPE_THRESHOLD,
    );
    if (dismiss) {
      setSwipeDirection(dismiss);
      store.closeToast(toast().id);
    } else {
      setDrag({ x: from.x, y: from.y });
      setSwipeDirection(undefined);
    }
  };

  const swipeMove = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    event.preventDefault();
    if (firstMove) {
      start = { x: event.clientX, y: event.clientY };
      firstMove = false;
    }
    const { clientX, clientY, movementX, movementY } = event;
    if (
      (movementY < 0 && clientY > baseline.y) ||
      (movementY > 0 && clientY < baseline.y)
    )
      baseline = { x: baseline.x, y: clientY };
    if (
      (movementX < 0 && clientX > baseline.x) ||
      (movementX > 0 && clientX < baseline.x)
    )
      baseline = { x: clientX, y: baseline.y };
    const dx = clientX - start.x;
    const dy = clientY - start.y;
    const list = directions();
    const horizontal = list.includes("left") || list.includes("right");
    const vertical = list.includes("up") || list.includes("down");
    if (!realSwipe && Math.hypot(dx, dy) >= 1) {
      realSwipe = true;
      if (horizontal && vertical)
        locked = Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
    }
    if (!intended) {
      let candidate: Direction | undefined;
      if (locked === "vertical")
        candidate = dy > 0 ? "down" : dy < 0 ? "up" : undefined;
      else if (locked === "horizontal")
        candidate = dx > 0 ? "right" : dx < 0 ? "left" : undefined;
      else if (Math.abs(dx) >= Math.abs(dy))
        candidate = dx > 0 ? "right" : "left";
      else candidate = dy > 0 ? "down" : "up";
      if (candidate && list.includes(candidate)) {
        intended = candidate;
        maxDisplacement = displacement(candidate, dx, dy);
        setSwipeDirection(candidate);
      }
    } else {
      const now = displacement(
        intended,
        clientX - baseline.x,
        clientY - baseline.y,
      );
      if (now > SWIPE_THRESHOLD) {
        cancelled = false;
        setSwipeDirection(intended);
      } else if (
        !(list.includes("left") && list.includes("right")) &&
        !(list.includes("up") && list.includes("down")) &&
        maxDisplacement - now >= REVERSE_CANCEL_THRESHOLD
      )
        cancelled = true;
    }
    const damped = damp(dx, dy);
    setDrag({
      x:
        startTransform.x + (locked !== "vertical" && horizontal ? damped.x : 0),
      y:
        startTransform.y + (locked !== "horizontal" && vertical ? damped.y : 0),
    });
  };

  const state: ToastRootState = {
    get transitionStatus() {
      return toast().transitionStatus;
    },
    get expanded() {
      return store.expanded();
    },
    get limited() {
      return toast().limited ?? false;
    },
    get type() {
      return toast().type;
    },
    get swiping() {
      return swiping();
    },
    get swipeDirection() {
      return swipeDirection();
    },
  };

  const context: ToastRootContext = {
    toast,
    setTitleId,
    setDescriptionId,
    recalculateHeight,
    visibleIndex,
    expanded: store.expanded,
  };

  const Part = () => {
    return renderElement("div", rest, {
      state,
      attributes: (s: ToastRootState) => ({
        ...Object.fromEntries(
          Object.entries(transitionAttributes<ToastRootState>()).map(
            ([name, read]) => [name, read(s)],
          ),
        ),
        "data-expanded": s.expanded,
        "data-limited": s.limited,
        "data-type": s.type,
        "data-swiping": s.swiping,
        "data-swipe-direction": s.swipeDirection,
      }),
      props: {
        ref: (element: HTMLElement) => (ref.current = element),
        get role() {
          return toast().priority === "high" ? "alertdialog" : "dialog";
        },
        tabindex: 0,
        "aria-modal": "false",
        get "aria-labelledby"() {
          return titleId();
        },
        get "aria-describedby"() {
          return descriptionId();
        },
        get "aria-hidden"() {
          return toast().priority === "high" && !store.focused()
            ? "true"
            : undefined;
        },
        get inert() {
          return toast().limited ? true : undefined;
        },
        get style(): JSX.CSSProperties {
          const drag = offset();
          const from = initial();
          const t = toast();
          return {
            transition: swiping() ? "none" : undefined,
            transform: swiping()
              ? `translateX(${drag.x}px) translateY(${drag.y}px) scale(${from.scale})`
              : undefined,
            "--toast-swipe-movement-x": `${drag.x - from.x}px`,
            "--toast-swipe-movement-y": `${drag.y - from.y}px`,
            "--toast-index": String(
              t.transitionStatus === "ending"
                ? (meta()?.domIndex ?? -1)
                : visibleIndex(),
            ),
            "--toast-offset-y": `${meta()?.offsetY ?? 0}px`,
            "--toast-height": t.height ? `${t.height}px` : undefined,
          };
        },
        onKeyDown: (event: KeyboardEvent) => {
          if (event.key !== "Escape") return;
          if (!ref.current?.contains(document.activeElement)) return;
          store.closeToast(toast().id);
        },
        onPointerDown: (event: PointerEvent) => {
          if (event.button !== 0 || directions().length === 0) return;
          if (event.pointerType === "touch") store.pauseTimers();
          if (
            event.target instanceof Element &&
            event.target.closest(IGNORE_SWIPE)
          )
            return;
          const element = event.currentTarget;
          if (!(element instanceof HTMLElement)) return;
          cancelled = false;
          intended = undefined;
          maxDisplacement = 0;
          pointer = event.pointerId;
          start = { x: event.clientX, y: event.clientY };
          baseline = start;
          startTransform = elementTransform(element);
          setInitial(startTransform);
          setDrag({ x: startTransform.x, y: startTransform.y });
          store.setHovering(true);
          setSwiping(true);
          realSwipe = false;
          locked = null;
          firstMove = true;
          dragging?.abort();
          dragging = new AbortController();
          const listen = { signal: dragging.signal };
          document.addEventListener("pointerup", swipeEnd, listen);
          document.addEventListener("pointercancel", swipeEnd, listen);
          element.setPointerCapture(event.pointerId);
        },
        onPointerMove: swipeMove,
        onPointerUp: swipeEnd,
        onPointerCancel: swipeEnd,
      },
    });
  };

  return (
    <RootContext value={context}>
      <Part />
    </RootContext>
  );
}

export namespace Root {
  export type Props = ToastRootProps;
  export type State = ToastRootState;
  export type ToastObject<Data extends object = Record<string, unknown>> =
    StoreToast<Data>;
}

// Content

export type ToastContentState = { expanded: boolean; behind: boolean };
export type ToastContentProps = Div & BaseProps<ToastContentState>;

export function Content(props: ToastContentProps) {
  const root = useRoot("Content");
  const [element, setElement] = createSignal<HTMLElement>();
  createEffect(element, (node) => {
    if (!node) return;
    root.recalculateHeight();
    const resize = new ResizeObserver(() => root.recalculateHeight());
    const mutation = new MutationObserver(() => root.recalculateHeight());
    resize.observe(node);
    mutation.observe(node, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  });
  const state: ToastContentState = {
    get expanded() {
      return root.expanded();
    },
    get behind() {
      return root.visibleIndex() > 0;
    },
  };
  return renderElement("div", props, {
    state,
    attributes: {
      "data-expanded": (s) => s.expanded,
      "data-behind": (s) => s.behind,
    },
    props: {
      ref: setElement,
    },
  });
}

export namespace Content {
  export type Props = ToastContentProps;
  export type State = ToastContentState;
}

// Title, Description

export type ToastTitleState = { type: string | undefined };
export type ToastTitleProps = Omit<
  JSX.HTMLAttributes<HTMLHeadingElement>,
  "class" | "style"
> &
  BaseProps<ToastTitleState>;
export type ToastDescriptionState = { type: string | undefined };
export type ToastDescriptionProps = Omit<
  JSX.HTMLAttributes<HTMLParagraphElement>,
  "class" | "style"
> &
  BaseProps<ToastDescriptionState>;

function labelPart(
  tag: "h2" | "p",
  part: "title" | "description",
  props: ToastTitleProps | ToastDescriptionProps,
) {
  const root = useRoot(part === "title" ? "Title" : "Description");
  const fallback = useId(`toast-${part}`);
  const id = () => props.id || fallback;
  const own = children(() => props.children);
  const content = () =>
    own() ?? (part === "title" ? root.toast().title : root.toast().description);
  const visible = () => {
    const value = content();
    return (
      value != null &&
      value !== false &&
      value !== "" &&
      !(Array.isArray(value) && value.length === 0)
    );
  };
  const setId = part === "title" ? root.setTitleId : root.setDescriptionId;
  createEffect(
    () => (visible() ? id() : undefined),
    (current) => {
      setId(current);
      return () => setId(undefined);
    },
  );
  const state = {
    get type() {
      return root.toast().type;
    },
  };
  return (
    <Show when={visible()}>
      {renderElement(tag, omit(props, "children"), {
        state,
        props: {
          get id() {
            return id();
          },
          get children() {
            return content();
          },
        },
      })}
    </Show>
  );
}

export function Title(props: ToastTitleProps) {
  return labelPart("h2", "title", props);
}

export namespace Title {
  export type Props = ToastTitleProps;
  export type State = ToastTitleState;
}

export function Description(props: ToastDescriptionProps) {
  return labelPart("p", "description", props);
}

export namespace Description {
  export type Props = ToastDescriptionProps;
  export type State = ToastDescriptionState;
}

// Action, Close

export type ToastActionState = { type: string | undefined };
export type ToastActionProps = Button &
  BaseProps<ToastActionState> & { disabled?: boolean; nativeButton?: boolean };

export function Action(props: ToastActionProps) {
  const root = useRoot("Action");
  const own = children(() => props.children);
  const actionProps = () => root.toast().actionProps ?? {};
  const content = () => actionProps().children ?? own();
  const user = mergeProps(
    omit(props, "children", "disabled", "nativeButton"),
    merge(() => omit(actionProps(), "children")),
  );
  const rest = omit(user, ...BUTTON_HANDLERS);
  const button = buttonProps({
    disabled: () => props.disabled ?? false,
    native: () => props.nativeButton ?? true,
    props: user,
  });
  const state: ToastActionState = {
    get type() {
      return root.toast().type;
    },
  };
  return (
    <Show when={content() != null && content() !== false}>
      {renderElement("button", rest, {
        state,
        props: {
          ...Object.fromEntries(
            Object.entries(button).filter(([name]) => name.startsWith("on")),
          ),
          get type() {
            return button.type;
          },
          get role() {
            return button.role;
          },
          get disabled() {
            return button.disabled;
          },
          get "aria-disabled"() {
            return button["aria-disabled"];
          },
          get children() {
            return content();
          },
        },
      })}
    </Show>
  );
}

export namespace Action {
  export type Props = ToastActionProps;
  export type State = ToastActionState;
}

export type ToastCloseState = { type: string | undefined };
export type ToastCloseProps = Button &
  BaseProps<ToastCloseState> & { disabled?: boolean; nativeButton?: boolean };

export function Close(props: ToastCloseProps) {
  const store = useStore("Close");
  const root = useRoot("Close");
  const [focused, setFocused] = createSignal(false);
  const rest = omit(props, "disabled", "nativeButton", ...BUTTON_HANDLERS);
  const button = buttonProps({
    disabled: () => props.disabled ?? false,
    native: () => props.nativeButton ?? true,
    props,
  });
  const state: ToastCloseState = {
    get type() {
      return root.toast().type;
    },
  };
  return renderElement("button", rest, {
    state,
    props: {
      get type() {
        return button.type;
      },
      get role() {
        return button.role;
      },
      get disabled() {
        return button.disabled;
      },
      get "aria-disabled"() {
        return button["aria-disabled"];
      },
      get "aria-hidden"() {
        return !root.expanded() && !focused() ? "true" : undefined;
      },
      onMouseDown: button.onMouseDown,
      onPointerDown: button.onPointerDown,
      onKeyDown: button.onKeyDown,
      onKeyUp: button.onKeyUp,
      onClick: (event: MouseEvent) => {
        button.onClick(event);
        if (!event.defaultPrevented && !(props.disabled ?? false))
          store.closeToast(root.toast().id);
      },
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
  });
}

export namespace Close {
  export type Props = ToastCloseProps;
  export type State = ToastCloseState;
}

// Positioner, Arrow

type ToastPositionerContext = {
  side: () => Side;
  align: () => Align;
  arrowStyle: () => JSX.CSSProperties;
  uncentered: () => boolean;
  setArrow: (element: HTMLElement | undefined) => void;
};
const PositionerContext = createContext<ToastPositionerContext | null>(null);

export type ToastPositionerState = {
  side: Side;
  align: Align;
  anchorHidden: boolean;
};
export type ToastPositionerProps = Div &
  BaseProps<ToastPositionerState> &
  PositionerOptions & {
    toast: StoreToast<object>;
    anchor?: Element | null;
    /** Accepted like Base UI, CSS anchor positioning always collides with the viewport. */
    collisionBoundary?: unknown;
    /** Accepted like Base UI, the browser keeps tracking the anchor. */
    disableAnchorTracking?: boolean;
    /** Space kept between the toast and the viewport edge before it flips. @default 5 */
    collisionPadding?: number;
    /** Space kept between the arrow and the toast's edges. @default 5 */
    arrowPadding?: number;
    /** Keeps the toast shown while its anchor is scrolled out of view. @default false */
    sticky?: boolean;
  };

const ARROW_EDGE: Record<Side, string> = {
  top: "top",
  bottom: "bottom",
  left: "left",
  right: "right",
  "inline-start": "inset-inline-start",
  "inline-end": "inset-inline-end",
};

const FAR_MARGIN: Record<Side, string> = {
  top: "margin-top",
  bottom: "margin-bottom",
  left: "margin-left",
  right: "margin-right",
  "inline-start": "margin-inline-start",
  "inline-end": "margin-inline-end",
};

/** Shows an anchored toast as a manual popover next to `anchor`, placed by CSS anchor positioning. */
export function Positioner(props: ToastPositionerProps) {
  const store = useStore("Positioner");
  const rest = omit(
    props,
    "toast",
    "anchor",
    "side",
    "align",
    "sideOffset",
    "alignOffset",
    "collisionAvoidance",
    "positionMethod",
    "collisionPadding",
    "arrowPadding",
    "sticky",
    "collisionBoundary",
    "disableAnchorTracking",
  );
  const options = () => props.toast.positionerProps ?? {};
  const requestedSide = () => props.side ?? options().side ?? "top";
  const requestedAlign = () => props.align ?? options().align ?? "center";
  const anchor = () => props.anchor ?? options().anchor ?? null;
  const [element, setElement] = createSignal<HTMLElement>();
  const [arrow, setArrow] = createSignal<HTMLElement>();
  const [measured, setMeasured] = createSignal<{
    side: Side;
    align: Align;
    anchorHidden: boolean;
    arrow: JSX.CSSProperties;
    uncentered: boolean;
  }>();

  // The browser flips and shifts the popover, so the placement it chose is read back from layout.
  const measure = (node: HTMLElement, source: Element) => {
    if (!node.matches(":popover-open")) return;
    const a = source.getBoundingClientRect();
    const p = node.getBoundingClientRect();
    const physical: Side =
      p.top >= a.bottom - 1
        ? "bottom"
        : p.bottom <= a.top + 1
          ? "top"
          : p.left >= a.right - 1
            ? "right"
            : "left";
    const wanted = requestedSide();
    const logical = wanted === "inline-start" || wanted === "inline-end";
    const rtl = getComputedStyle(node).direction === "rtl";
    const side: Side =
      logical && (physical === "left" || physical === "right")
        ? (physical === "right") !== rtl
          ? "inline-end"
          : "inline-start"
        : physical;
    const vertical = physical === "top" || physical === "bottom";
    const [start, end] = vertical
      ? [p.left - a.left, p.right - a.right]
      : [p.top - a.top, p.bottom - a.bottom];
    // Shifting keeps the alignment, only an inline flip swaps start and end.
    const wantedAlign = requestedAlign();
    const flipped = vertical && rtl;
    const atStart = Math.abs(flipped ? end : start) < 1;
    const atEnd = Math.abs(flipped ? start : end) < 1;
    const align: Align =
      wantedAlign === "start" && atEnd && !atStart
        ? "end"
        : wantedAlign === "end" && atStart && !atEnd
          ? "start"
          : wantedAlign;
    const anchorHidden = isClipped(source, a);
    const style = node.style;
    style.setProperty("--anchor-width", `${a.width}px`);
    style.setProperty("--anchor-height", `${a.height}px`);
    style.setProperty(
      "--available-width",
      `${physical === "right" ? innerWidth - a.right : physical === "left" ? a.left : innerWidth}px`,
    );
    style.setProperty(
      "--available-height",
      `${physical === "bottom" ? innerHeight - a.bottom : physical === "top" ? a.top : innerHeight}px`,
    );
    const originX =
      physical === "left"
        ? p.width
        : physical === "right"
          ? 0
          : a.left + a.width / 2 - p.left;
    const originY =
      physical === "top"
        ? p.height
        : physical === "bottom"
          ? 0
          : a.top + a.height / 2 - p.top;
    style.setProperty("--transform-origin", `${originX}px ${originY}px`);
    const arrowElement = arrow();
    let arrowStyle: JSX.CSSProperties = {};
    let uncentered = false;
    if (arrowElement) {
      const padding = props.arrowPadding ?? options().arrowPadding ?? 5;
      const size = vertical
        ? arrowElement.offsetWidth
        : arrowElement.offsetHeight;
      const length = vertical ? p.width : p.height;
      const center = vertical
        ? a.left + a.width / 2 - p.left - size / 2
        : a.top + a.height / 2 - p.top - size / 2;
      const offset = Math.min(
        Math.max(center, padding),
        Math.max(padding, length - size - padding),
      );
      uncentered = Math.abs(offset - center) > 0.5;
      arrowStyle = { [vertical ? "left" : "top"]: `${offset}px` };
    }
    setMeasured({ side, align, anchorHidden, arrow: arrowStyle, uncentered });
  };

  createEffect(
    () => ({ node: element(), source: anchor() }),
    ({ node, source }) => {
      if (!node || !(source instanceof HTMLElement)) return;
      if (!node.matches(":popover-open")) node.showPopover({ source });
      let frame = 0;
      const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => measure(node, source));
      };
      schedule();
      const observer = new ResizeObserver(schedule);
      observer.observe(node);
      observer.observe(source);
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
  const side = () => measured()?.side ?? requestedSide();
  const align = () => measured()?.align ?? requestedAlign();
  const meta = () => store.metadata().get(props.toast.id);
  const state: ToastPositionerState = {
    get side() {
      return side();
    },
    get align() {
      return align();
    },
    get anchorHidden() {
      return measured()?.anchorHidden ?? false;
    },
  };
  const positionerProps = merge({
    ref: setElement,
    popover: "manual",
    role: "presentation",
    get "data-starting-style"() {
      return props.toast.transitionStatus === "starting" ? "" : undefined;
    },
    get "data-ending-style"() {
      return props.toast.transitionStatus === "ending" ? "" : undefined;
    },
    get style(): JSX.CSSProperties {
      const wanted = requestedSide();
      return {
        ...positionerStyle({
          side: wanted,
          align: requestedAlign(),
          sideOffset: props.sideOffset ?? options().sideOffset ?? 0,
          alignOffset: props.alignOffset ?? options().alignOffset ?? 0,
          collisionAvoidance:
            props.collisionAvoidance ?? options().collisionAvoidance,
          positionMethod:
            props.positionMethod ?? options().positionMethod ?? "absolute",
        }),
        // The far margin shrinks the space a placement fits in, fallbacks flip it with the side.
        [FAR_MARGIN[wanted]]:
          `${props.collisionPadding ?? options().collisionPadding ?? 5}px`,
        "position-visibility":
          (props.sticky ?? options().sticky) ? "always" : "anchor-visible",
        "--toast-index": String(
          props.toast.transitionStatus === "ending"
            ? (meta()?.domIndex ?? -1)
            : (meta()?.visibleIndex ?? -1),
        ),
      };
    },
  });
  const context: ToastPositionerContext = {
    side,
    align,
    arrowStyle: () => measured()?.arrow ?? {},
    uncentered: () => measured()?.uncentered ?? false,
    setArrow,
  };
  const Part = () =>
    renderElement("div", rest, {
      state,
      attributes: {
        "data-side": (s) => s.side,
        "data-align": (s) => s.align,
        "data-anchor-hidden": (s) => s.anchorHidden,
      },
      props: positionerProps,
    });
  return (
    <PositionerContext value={context}>
      <Part />
    </PositionerContext>
  );
}

export namespace Positioner {
  export type Props = ToastPositionerProps;
  export type State = ToastPositionerState;
}

export type ToastArrowState = { side: Side; align: Align; uncentered: boolean };
export type ToastArrowProps = Div & BaseProps<ToastArrowState>;

export function Arrow(props: ToastArrowProps) {
  const positioner = useContext(PositionerContext);
  if (!positioner)
    throw new Error(
      "Base UI: ToastPositionerContext is missing. ToastPositioner parts must be placed within <Toast.Positioner>.",
    );
  onSettled(() => () => positioner.setArrow(undefined));
  const state: ToastArrowState = {
    get side() {
      return positioner.side();
    },
    get align() {
      return positioner.align();
    },
    get uncentered() {
      return positioner.uncentered();
    },
  };
  return renderElement("div", props, {
    state,
    attributes: {
      "data-side": (s) => s.side,
      "data-align": (s) => s.align,
      "data-uncentered": (s) => s.uncentered,
    },
    props: {
      "aria-hidden": "true",
      ref: positioner.setArrow,
      get style(): JSX.CSSProperties {
        const side = positioner.side();
        const vertical = side === "top" || side === "bottom";
        const placed = positioner.arrowStyle();
        const centered = Object.keys(placed).length === 0;
        return {
          position: "absolute",
          [ARROW_EDGE[side]]: "100%",
          ...(centered
            ? {
                [vertical ? "left" : "top"]: "50%",
                translate: vertical ? "-50% 0" : "0 -50%",
              }
            : placed),
        };
      },
    },
  });
}

export namespace Arrow {
  export type Props = ToastArrowProps;
  export type State = ToastArrowState;
}
