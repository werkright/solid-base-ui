import type { JSX } from "@solidjs/web";
import { createMemo, createSignal } from "solid-js";
import type { Align, Side } from "../internals/popup";

export type ToastManagerPositionerProps = {
  anchor?: Element | null;
  side?: Side;
  align?: Align;
  sideOffset?: number;
  alignOffset?: number;
  positionMethod?: "absolute" | "fixed";
  collisionAvoidance?:
    | { side?: "flip" | "none"; align?: "shift" | "flip" | "none" }
    | "none";
  collisionPadding?: number;
  arrowPadding?: number;
  sticky?: boolean;
};

export type ToastObject<Data extends object = Record<string, unknown>> = {
  id: string;
  ref?: { current: HTMLElement | null };
  title?: JSX.Element;
  type?: string;
  description?: JSX.Element;
  timeout?: number;
  priority?: "low" | "high";
  transitionStatus?: "starting" | "ending";
  updateKey?: number;
  limited?: boolean;
  height?: number;
  onClose?: () => void;
  onRemove?: () => void;
  actionProps?: JSX.ButtonHTMLAttributes<HTMLButtonElement>;
  positionerProps?: ToastManagerPositionerProps;
  data?: Data;
};

export type ToastManagerAddOptions<Data extends object> = Omit<
  ToastObject<Data>,
  "id" | "height" | "ref" | "limited" | "updateKey"
> & { id?: string };

export type ToastManagerUpdateOptions<Data extends object> = Partial<
  Omit<
    ToastObject<Data>,
    "id" | "ref" | "height" | "transitionStatus" | "limited" | "updateKey"
  >
>;

// Method syntax keeps the parameter bivariant, so updaters typed for a narrower `Data` still fit.
type Updater<Data extends object> = {
  update(previous: ToastObject<Data>): ToastManagerUpdateOptions<Data>;
}["update"];

type UpdateInput<Data extends object> =
  | ToastManagerUpdateOptions<Data>
  | Updater<Data>;

type PromiseState<Value, Data extends object> =
  | string
  | ToastManagerUpdateOptions<Data>
  | ((value: Value) => string | ToastManagerUpdateOptions<Data>);

export type ToastManagerPromiseOptions<Value, Data extends object> = {
  loading: string | ToastManagerUpdateOptions<Data>;
  success: PromiseState<Value, Data>;
  error: PromiseState<unknown, Data>;
};

type ManagerEvent =
  | { action: "add"; options: ToastManagerAddOptions<object> & { id: string } }
  | { action: "close"; id?: string }
  | { action: "update"; id: string; updates: UpdateInput<object> }
  | { action: "promise"; run: (api: PromiseApi) => void };

type PromiseApi = {
  add: (options: ToastManagerAddOptions<object>) => string;
  update: (id: string, updates: UpdateInput<object>) => void;
};

export type ToastManager<Data extends object = Record<string, unknown>> = {
  " subscribe": (listener: (event: ManagerEvent) => void) => () => void;
  add: <T extends Data = Data>(options: ToastManagerAddOptions<T>) => string;
  close: (id?: string) => void;
  update: <T extends Data = Data>(id: string, updates: UpdateInput<T>) => void;
  promise: <Value, T extends Data = Data>(
    promise: Promise<Value>,
    options: ToastManagerPromiseOptions<Value, T>,
  ) => Promise<Value>;
};

let counter = 0;
const generateId = () => `toast-${Date.now().toString(36)}-${(counter += 1)}`;

/** A toast manager usable outside the component tree, passed to `<Toast.Provider toastManager>`. */
export function createToastManager<
  Data extends object = Record<string, unknown>,
>(): ToastManager<Data> {
  const listeners = new Set<(event: ManagerEvent) => void>();
  const emit = (event: ManagerEvent) =>
    listeners.forEach((listener) => listener(event));
  return {
    " subscribe": (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    add: (options) => {
      const id = options.id || generateId();
      emit({ action: "add", options: { ...options, id } });
      return id;
    },
    close: (id) => emit({ action: "close", id }),
    update: (id, updates) => emit({ action: "update", id, updates }),
    promise: (promise, options) => {
      let handled = promise;
      emit({
        action: "promise",
        run: (api) => (handled = runPromise(promise, options, api)),
      });
      return handled;
    },
  };
}

function resolveOptions<Value, Data extends object>(
  option: PromiseState<Value, Data>,
  value?: () => Value,
): ToastManagerUpdateOptions<Data> {
  const resolved =
    typeof option === "function" ? (value ? option(value()) : {}) : option;
  return typeof resolved === "string" ? { description: resolved } : resolved;
}

function runPromise<Value, Data extends object>(
  promise: Promise<Value>,
  options: ToastManagerPromiseOptions<Value, Data>,
  api: PromiseApi,
) {
  const id = api.add({ ...resolveOptions(options.loading), type: "loading" });
  return promise.then(
    (result) => {
      const success = resolveOptions(options.success, () => result);
      api.update(id, { ...success, type: "success", timeout: success.timeout });
      return result;
    },
    (error: unknown) => {
      const failure = resolveOptions(options.error, () => error);
      api.update(id, { ...failure, type: "error", timeout: failure.timeout });
      return Promise.reject(error);
    },
  );
}

type Timer = {
  handle: number | undefined;
  start: number;
  delay: number;
  remaining: number;
  callback: () => void;
};

type StoredToast = ToastObject<object> & { updateKey: number };

/** The provider's toast list, stacking metadata, interaction state and auto close timers. */
export function createToastStore(options: {
  timeout: () => number;
  limit: () => number;
}) {
  let list: StoredToast[] = [];
  const [toasts, setToastSignal] = createSignal<StoredToast[]>([]);
  const [hovering, setHoveringSignal] = createSignal(false);
  const [focused, setFocusedSignal] = createSignal(false);
  const [windowFocused, setWindowFocusedSignal] = createSignal(true);
  const [viewport, setViewportSignal] = createSignal<HTMLElement>();
  const [prevFocus, setPrevFocusSignal] = createSignal<HTMLElement | null>(
    null,
  );
  // Plain mirrors, because signal reads lag their writes until the next flush.
  const now: {
    hovering: boolean;
    focused: boolean;
    windowFocused: boolean;
    prevFocus: HTMLElement | null;
    viewport: HTMLElement | undefined;
  } = {
    hovering: false,
    focused: false,
    windowFocused: true,
    prevFocus: null,
    viewport: undefined,
  };
  const timers = new Map<string, Timer>();
  let paused = false;

  const metadata = createMemo(() => {
    const map = new Map<
      string,
      { domIndex: number; visibleIndex: number; offsetY: number }
    >();
    let visible = 0;
    let offset = 0;
    toasts().forEach((toast, index) => {
      const ending = toast.transitionStatus === "ending";
      map.set(toast.id, {
        domIndex: index,
        visibleIndex: ending ? -1 : visible,
        offsetY: offset,
      });
      offset += toast.height || 0;
      if (!ending) visible += 1;
    });
    return map;
  });

  const applyLimited = (items: StoredToast[]) => {
    let active = 0;
    const limit = options.limit();
    return items.map((toast) => {
      if (toast.transitionStatus === "ending") return toast;
      const limited = active >= limit;
      active += 1;
      return toast.limited === limited ? toast : { ...toast, limited };
    });
  };

  const setHovering = (value: boolean) => {
    now.hovering = value;
    setHoveringSignal(value);
  };
  const setFocused = (value: boolean) => {
    now.focused = value;
    setFocusedSignal(value);
  };
  const setWindowFocused = (value: boolean) => {
    now.windowFocused = value;
    setWindowFocusedSignal(value);
  };
  const setViewport = (value: HTMLElement | undefined) => {
    now.viewport = value;
    setViewportSignal(value);
  };
  const setPrevFocus = (value: HTMLElement | null) => {
    now.prevFocus = value;
    setPrevFocusSignal(value);
  };
  const expandedOrOutOfFocus = () =>
    now.hovering || now.focused || !now.windowFocused;

  const setToasts = (
    next: StoredToast[],
    clearInteraction = next.length === 0,
  ) => {
    list = next;
    setToastSignal(next);
    if (clearInteraction) {
      setHovering(false);
      setFocused(false);
    }
  };
  const find = (id: string) => list.find((toast) => toast.id === id);

  const timerFired = (id: string) => {
    timers.delete(id);
    if (timers.size === 0) paused = false;
  };
  const schedule = (id: string, delay: number, callback: () => void) => {
    const active = !expandedOrOutOfFocus();
    timers.set(id, {
      handle: active
        ? window.setTimeout(() => {
            timerFired(id);
            callback();
          }, delay)
        : undefined,
      start: Date.now(),
      delay,
      remaining: delay,
      callback,
    });
  };
  const clearTimer = (id: string) => {
    clearTimeout(timers.get(id)?.handle);
    timers.delete(id);
    if (timers.size === 0) paused = false;
  };
  const clearTimers = () => {
    timers.forEach((timer) => clearTimeout(timer.handle));
    timers.clear();
    paused = false;
  };
  const pauseTimers = () => {
    if (paused) return;
    paused = true;
    timers.forEach((timer) => {
      if (timer.handle === undefined) return;
      clearTimeout(timer.handle);
      timer.handle = undefined;
      timer.remaining = Math.max(
        timer.remaining - (Date.now() - timer.start),
        0,
      );
    });
  };
  const resumeTimers = () => {
    if (!paused) return;
    paused = false;
    timers.forEach((timer, id) => {
      timer.remaining = timer.remaining > 0 ? timer.remaining : timer.delay;
      clearTimeout(timer.handle);
      timer.handle = window.setTimeout(() => {
        timerFired(id);
        timer.callback();
      }, timer.remaining);
      timer.start = Date.now();
    });
  };

  const restoreFocus = () => now.prevFocus?.focus({ preventScroll: true });

  const removeToast = (id: string, skipOnRemove = false) => {
    const toast = find(id);
    if (!toast) return;
    if (!skipOnRemove) toast.onRemove?.();
    setToasts(list.filter((item) => item !== toast));
  };

  const updateInternal = (
    id: string,
    updates: Partial<Omit<StoredToast, "id" | "updateKey">>,
    resetTimer = false,
    markUpdated = false,
  ) => {
    const previous = find(id);
    if (!previous || previous.transitionStatus === "ending") return;
    const next: StoredToast = {
      ...previous,
      ...updates,
      ...(markUpdated ? { updateKey: previous.updateKey + 1 } : {}),
    };
    setToasts(list.map((toast) => (toast.id === id ? next : toast)));
    const timeout = options.timeout();
    const nextTimeout = next.timeout ?? timeout;
    const shouldHaveTimer =
      next.transitionStatus !== "ending" &&
      next.type !== "loading" &&
      nextTimeout > 0;
    const hasTimer = timers.has(id);
    if (!shouldHaveTimer && hasTimer) {
      clearTimer(id);
      return;
    }
    if (
      shouldHaveTimer &&
      (!hasTimer ||
        (previous.timeout ?? timeout) !== nextTimeout ||
        Object.hasOwn(updates, "timeout") ||
        previous.type === "loading" ||
        resetTimer)
    ) {
      clearTimer(id);
      schedule(id, nextTimeout, () => closeToast(id));
      if (expandedOrOutOfFocus()) pauseTimers();
    }
  };

  const focusVisibleInside = () => {
    const element = now.viewport;
    const active = document.activeElement;
    return (
      !!element &&
      !!active &&
      element.contains(active) &&
      active.matches(":focus-visible")
    );
  };

  const closeToast = (id?: string) => {
    const all = id === undefined;
    let closing: StoredToast[];
    if (all) {
      closing = list;
      clearTimers();
    } else {
      const toast = find(id);
      if (!toast) return;
      closing = [toast];
      clearTimer(id);
    }
    const manageFocus = focusVisibleInside();
    const index = all ? -1 : list.findIndex((toast) => toast.id === id);
    const next = applyLimited(
      list.map((toast) =>
        all || toast.id === id
          ? { ...toast, transitionStatus: "ending" as const, height: 0 }
          : toast,
      ),
    );
    setToasts(next, !next.some((toast) => toast.transitionStatus !== "ending"));
    closing.forEach((toast) => {
      if (toast.transitionStatus !== "ending") toast.onClose?.();
    });
    if (!manageFocus) return;
    if (all) {
      restoreFocus();
      return;
    }
    const scan = (from: number, step: number) => {
      for (let i = from; i >= 0 && i < next.length; i += step)
        if (next[i]!.transitionStatus !== "ending") return next[i];
      return undefined;
    };
    const neighbour = scan(index + 1, 1) ?? scan(index - 1, -1);
    if (neighbour?.ref?.current) neighbour.ref.current.focus();
    else restoreFocus();
  };

  const addToast = (toast: ToastManagerAddOptions<object>) => {
    const id = toast.id || generateId();
    if (toast.id) {
      const existing = find(toast.id);
      if (existing) {
        if (existing.transitionStatus === "ending") removeToast(toast.id, true);
        else {
          const updates = { ...toast };
          delete updates.id;
          delete updates.transitionStatus;
          updateInternal(toast.id, updates, true, true);
          return toast.id;
        }
      }
    }
    const added: StoredToast = {
      ...toast,
      id,
      updateKey: 0,
      transitionStatus: "starting",
    };
    setToasts(applyLimited([added, ...list]));
    const duration = added.timeout ?? options.timeout();
    if (added.type !== "loading" && duration > 0)
      schedule(id, duration, () => closeToast(id));
    if (expandedOrOutOfFocus()) pauseTimers();
    return id;
  };

  const updateToast = (id: string, updates: UpdateInput<object>) => {
    const previous = find(id);
    if (!previous || previous.transitionStatus === "ending") return;
    updateInternal(
      id,
      typeof updates === "function" ? updates(previous) : updates,
      false,
      true,
    );
  };

  const promiseToast = <Value, Data extends object>(
    promise: Promise<Value>,
    promiseOptions: ToastManagerPromiseOptions<Value, Data>,
  ) =>
    runPromise(promise, promiseOptions, { add: addToast, update: updateToast });

  return {
    toasts,
    metadata,
    hovering,
    focused,
    windowFocused,
    viewport,
    prevFocus,
    expanded: () => hovering() || focused(),
    isFocused: () => now.focused,
    isExpandedOrOutOfFocus: expandedOrOutOfFocus,
    current: () => list,
    setViewport,
    setHovering,
    setFocused,
    setWindowFocused,
    setPrevFocus,
    pauseTimers,
    resumeTimers,
    restoreFocus,
    addToast,
    updateToast,
    updateInternal,
    closeToast,
    removeToast,
    promiseToast,
    syncLimit: () => setToasts(applyLimited(list), false),
    dispose: clearTimers,
    subscribe: (manager: ToastManager<object>) =>
      manager[" subscribe"]((event) => {
        if (event.action === "promise")
          event.run({ add: addToast, update: updateToast });
        else if (event.action === "update")
          updateToast(event.id, event.updates);
        else if (event.action === "close") closeToast(event.id);
        else addToast(event.options);
      }),
  };
}

export type ToastStore = ReturnType<typeof createToastStore>;
