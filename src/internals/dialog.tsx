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
import { buttonProps } from "./button";
import { lockScroll } from "./composite";
import { PortalMount, PortalMountContext } from "./popup";
import {
  openAttributes,
  renderElement,
  transitionAttributes,
  type BaseProps,
  type StateAttributes,
  type TransitionStatus,
} from "./render";
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails,
} from "./state";

export type DialogMode = "dialog" | "alert-dialog" | "drawer";
export type DialogChangeReason =
  | "trigger-press"
  | "outside-press"
  | "escape-key"
  | "close-watcher"
  | "close-press"
  | "focus-out"
  | "imperative-action"
  | "swipe"
  | "none";
export type DialogChangeDetails<Reason extends string = DialogChangeReason> =
  ChangeEventDetails<Reason> & {
    /** Prevents the popup from unmounting until the `unmount` action is called. */
    preventUnmountOnClose: () => void;
  };
export type InteractionType = "mouse" | "touch" | "pen" | "keyboard";
export type RefObject<T> = { current: T | null };
export type FocusTarget =
  | boolean
  | HTMLElement
  | RefObject<HTMLElement>
  | ((type: InteractionType) => boolean | HTMLElement | null | void);
export type DialogActions = { unmount: () => void; close: () => void };
export type Modal = boolean | "trap-focus";
export type PayloadChildren<Payload> =
  | JSX.Element
  | ((context: { payload: Payload | undefined }) => JSX.Element);

/** Method signatures keep the callbacks bivariant, so each module can narrow its reasons. */
export type InternalRootProps<Payload> = {
  open?: boolean;
  defaultOpen?: boolean;
  modal?: Modal;
  onOpenChange?(open: boolean, details: DialogChangeDetails): void;
  onOpenChangeComplete?(open: boolean): void;
  disablePointerDismissal?: boolean;
  actionsRef?: RefObject<DialogActions>;
  handle?: DialogHandle<Payload>;
  triggerId?: string | null;
  defaultTriggerId?: string | null;
};

type FocusProps = { initial?: FocusTarget; final?: FocusTarget };

/** Members taking a payload are methods, so a typed store still fits the untyped context. */
export interface DialogStore<Payload = unknown> {
  readonly id: string;
  readonly popupId: string;
  readonly mode: DialogMode;
  readonly role: "dialog" | "alertdialog";
  readonly nested: boolean;
  readonly parent: DialogStore | null;
  modal: () => Modal;
  pointerDismissal: () => boolean;
  open: () => boolean;
  setOpen: (
    next: boolean,
    details: ChangeEventDetails<DialogChangeReason>,
  ) => boolean;
  openBy: (
    triggerId: string | null,
    details: ChangeEventDetails<DialogChangeReason>,
  ) => boolean;
  mounted: () => boolean;
  transitionStatus: () => TransitionStatus;
  dialog: () => HTMLDialogElement | undefined;
  setDialog: (element: HTMLDialogElement | undefined) => void;
  popup: () => HTMLElement | undefined;
  setPopup: (element: HTMLElement) => void;
  backdrop: () => HTMLElement | undefined;
  setBackdrop: (element: HTMLElement) => void;
  viewport: () => HTMLElement | undefined;
  setViewport: (element: HTMLElement) => void;
  titleId: () => string | undefined;
  setTitleId: (id: string | undefined) => void;
  descriptionId: () => string | undefined;
  setDescriptionId: (id: string | undefined) => void;
  payload(): Payload | undefined;
  setPayload(value: Payload | undefined): void;
  nestedDialogCount: () => number;
  nestedDrawerCount: () => number;
  addChild: (child: DialogStore) => () => void;
  activeTriggerId: () => string | null;
  activeTrigger: () => HTMLElement | undefined;
  triggerIds: () => string[];
  registerTrigger(
    triggerId: string,
    element: HTMLElement,
    payload: () => Payload | undefined,
  ): () => void;
  readonly focus: FocusProps;
  readonly interaction: { open: InteractionType; close: InteractionType };
}

export const DialogContext = createContext<DialogStore | null>(null);

export function useDialogStore(part: string): DialogStore {
  const store = useContext(DialogContext);
  if (!store)
    throw new Error(`Base UI: <${part}> must be placed within its Root.`);
  return store;
}

/** Imperative control and detached triggers, like Base UI's `Dialog.createHandle()`. */
export class DialogHandle<Payload = unknown> {
  #store: DialogStore<Payload> | null = null;
  #listeners = new Set<() => void>();

  /** The attached root's store, read by detached triggers. */
  store(): DialogStore<Payload> | null {
    return this.#store;
  }

  /** Detached triggers re-read `store()` when a root attaches or detaches. */
  subscribe(listener: () => void) {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  attach(store: DialogStore<Payload>) {
    this.#store = store;
    for (const listener of this.#listeners) listener();
  }

  detach(store: DialogStore<Payload>) {
    if (this.#store !== store) return;
    this.#store = null;
    for (const listener of this.#listeners) listener();
  }

  /** Opens the popup, optionally on behalf of the trigger with this id. */
  open(triggerId: string | null) {
    this.#store?.openBy(
      triggerId,
      eventDetails<DialogChangeReason>("imperative-action"),
    );
  }

  openWithPayload(payload: Payload) {
    const store = this.#store;
    if (!store) return;
    if (store.openBy(null, eventDetails("imperative-action")))
      store.setPayload(payload);
  }

  close() {
    this.#store?.setOpen(false, eventDetails("imperative-action"));
  }

  get isOpen() {
    return this.#store?.open() ?? false;
  }
}

const TABBABLE =
  "a[href],area[href],button,input,select,textarea,iframe,summary,audio[controls],video[controls],[contenteditable]:not([contenteditable=false]),[tabindex]";

export const tabbables = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(":disabled") &&
      element.checkVisibility(),
  );

/** `"default"` asks for the built in target, `null` means leave focus alone. */
function resolveFocus(
  target: FocusTarget | undefined,
  type: InteractionType,
): HTMLElement | "default" | null {
  if (target === undefined) return "default";
  const value = typeof target === "function" ? target(type) : target;
  if (value === true || value === null) return "default";
  if (value === false || value === undefined) return null;
  if (value instanceof HTMLElement) return value;
  return value.current ?? "default";
}

// CloseWatcher ships in Chrome 126, Firefox 149 and Safari 27.3, TypeScript's DOM lib lacks it.
type CloseWatcherLike = EventTarget & { destroy(): void };
const closeWatcher = (): CloseWatcherLike =>
  new (Reflect.get(globalThis, "CloseWatcher"))();

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Waits for finite time based animations, so a spinner or a scroll driven effect never blocks closing. */
async function settled(element: Element) {
  await nextFrame();
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .filter(
        (animation) =>
          animation.timeline === document.timeline &&
          animation.effect?.getComputedTiming().endTime !== Infinity,
      )
      .map((animation) => animation.finished.catch(() => {})),
  );
}

let sheetAdded = false;
// The Portal dialog spans the viewport, so the UA backdrop tint must go, and a non modal one lays out nothing.
function addSheet() {
  if (sheetAdded || isServer) return;
  sheetAdded = true;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(
    "dialog[data-base-ui-portal]::backdrop{background:none}dialog[data-base-ui-portal][open]:not(:modal){display:contents}",
  );
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

const COMPOSITE_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
]);

const show = (element: HTMLDialogElement, kind: Modal) => {
  if (element.open || !element.isConnected) return;
  if (kind === true) element.showModal();
  else element.show();
};

/** Open and close counts, so exit and enter phases can be told apart without effect writes. */
type Phase = { open: boolean; opens: number; closes: number; resumed: boolean };

/**
 * State of one dialog: the Portal is a `<dialog>` in the body shown with `showModal()` (or
 * `show()` when not modal). Closing waits for exit animations before `close()`, Esc and the
 * Android back gesture arrive as the dialog's `cancel` event.
 */
export function createDialogStore<Payload>(
  mode: DialogMode,
  props: InternalRootProps<Payload>,
): DialogStore<Payload> {
  const parent = useContext(DialogContext);
  const id = useId("dialog");
  const alert = mode === "alert-dialog";
  const modal = (): Modal => (alert ? true : (props.modal ?? true));
  const pointerDismissal = () =>
    !alert && !(props.disablePointerDismissal ?? false);

  const [open, setOpenValue] = createControllable<boolean>({
    value: () => props.open,
    defaultValue: () => props.defaultOpen ?? false,
  });
  // Written only from frame and animation callbacks: the open count whose starting style ended,
  // and the close count whose exit finished.
  const [started, setStarted] = createSignal(0);
  const [exited, setExited] = createSignal(0);
  const phase = createMemo<Phase>((prev) => {
    const isOpen = open();
    const done = exited();
    if (!prev) return { open: isOpen, opens: 0, closes: 0, resumed: false };
    if (prev.open === isOpen) return prev;
    return isOpen
      ? {
          open: true,
          opens: prev.opens + 1,
          closes: prev.closes,
          resumed: done < prev.closes,
        }
      : {
          open: false,
          opens: prev.opens,
          closes: prev.closes + 1,
          resumed: false,
        };
  });
  const mounted = createMemo(() => {
    const current = phase();
    return current.open || exited() < current.closes;
  });
  // Reopening mid exit skips the starting style, so the transition simply reverses.
  const transitionStatus = createMemo<TransitionStatus>(() => {
    const current = phase();
    if (current.open)
      return current.resumed || started() >= current.opens
        ? undefined
        : "starting";
    return exited() < current.closes ? "ending" : undefined;
  });
  // Cleared while the Portal unmounts, which runs inside its owner.
  const [dialog, setDialog] = createSignal<HTMLDialogElement | undefined>(
    undefined,
    { ownedWrite: true },
  );
  const [popup, setPopup] = createSignal<HTMLElement>();
  const [backdrop, setBackdrop] = createSignal<HTMLElement>();
  const [viewport, setViewport] = createSignal<HTMLElement>();
  const [titleId, setTitleId] = createSignal<string>();
  const [descriptionId, setDescriptionId] = createSignal<string>();
  const [ownPayload, setPayloadValue] = createSignal<Payload>();
  // Nested roots register while rendering, so the counts derive in the same flush.
  const [children, setChildren] = createSignal<DialogStore[]>([], {
    ownedWrite: true,
  });
  const nestedCounts = createMemo<[number, number]>(() => {
    let dialogs = 0;
    let drawers = 0;
    for (const child of children())
      if (child.open()) {
        dialogs += child.nestedDialogCount() + 1;
        drawers +=
          child.nestedDrawerCount() + (child.mode === "drawer" ? 1 : 0);
      }
    return [dialogs, drawers];
  });

  const [localTriggerId, setLocalTriggerId] = createSignal<string | null>(
    () => props.defaultTriggerId ?? null,
  );
  const [triggerIds, setTriggerIds] = createSignal<string[]>([]);
  const triggers = new Map<
    string,
    { element: HTMLElement; payload: () => Payload | undefined }
  >();
  const activeTriggerId = () =>
    props.triggerId !== undefined ? props.triggerId : localTriggerId();
  /** With one trigger and none recorded, that trigger is the active one, like Base UI. */
  const activeTrigger = (): HTMLElement | undefined => {
    const ids = triggerIds();
    const key = activeTriggerId() ?? (ids.length === 1 ? ids[0] : undefined);
    return key ? triggers.get(key)?.element : undefined;
  };

  const focus: FocusProps = {};
  const interaction: { open: InteractionType; close: InteractionType } = {
    open: "mouse",
    close: "mouse",
  };
  // Plain mirrors, so `setOpen` reads no signal when an effect calls it.
  let isOpenNow = false;
  let triggerNow: HTMLElement | undefined;
  let keepOnClose = false;
  let finishClose: (() => void) | undefined;

  const setOpen = (
    next: boolean,
    details: ChangeEventDetails<DialogChangeReason>,
  ) => {
    if (next === isOpenNow) return true;
    let keep = false;
    const full: DialogChangeDetails = Object.assign(details, {
      preventUnmountOnClose: () => (keep = true),
    });
    if (!next && !full.trigger) full.trigger = triggerNow;
    props.onOpenChange?.(next, full);
    if (full.isCanceled) return false;
    keepOnClose = keep;
    setOpenValue(next, full);
    return true;
  };

  const openBy = (
    triggerId: string | null,
    details: ChangeEventDetails<DialogChangeReason>,
  ) => {
    const trigger = triggerId ? triggers.get(triggerId) : undefined;
    if (trigger && !details.trigger) details.trigger = trigger.element;
    if (!setOpen(true, details)) return false;
    setLocalTriggerId(triggerId);
    return true;
  };

  // The active trigger owns the payload, so a controlled `triggerId` applies it too.
  const payload = () => {
    triggerIds();
    const key = activeTriggerId();
    const trigger = key ? triggers.get(key) : undefined;
    return trigger ? trigger.payload() : ownPayload();
  };

  const setPayload = (value: Payload | undefined) => {
    setPayloadValue(() => value);
  };

  const registerTrigger = (
    triggerId: string,
    element: HTMLElement,
    triggerPayload: () => Payload | undefined,
  ) => {
    triggers.set(triggerId, { element, payload: triggerPayload });
    setTriggerIds((ids) => [...ids, triggerId]);
    return () => {
      if (triggers.get(triggerId)?.element !== element) return;
      triggers.delete(triggerId);
      setTriggerIds((ids) => ids.filter((other) => other !== triggerId));
    };
  };

  const focusInitial = () => {
    const content = popup();
    if (!content) return;
    const target = resolveFocus(focus.initial, interaction.open);
    if (target === null) return;
    const fallback =
      mode === "drawer" || interaction.open === "touch"
        ? content
        : (tabbables(content)[0] ?? content);
    (target === "default" ? fallback : target).focus();
  };

  let shown = false;
  let token = 0;
  let handledOpen = -1;
  let handledClose = 0;
  createEffect(
    () => ({
      current: phase(),
      element: dialog(),
      kind: modal(),
      trigger: activeTrigger(),
    }),
    ({ current, element, kind, trigger }) => {
      isOpenNow = current.open;
      triggerNow = trigger;
      if (current.open) {
        if (!element || (handledOpen === current.opens && element.open)) return;
        handledOpen = current.opens;
        const run = ++token;
        shown = true;
        finishClose = undefined;
        show(element, kind);
        requestAnimationFrame(() => {
          if (run !== token) return;
          focusInitial();
          requestAnimationFrame(() => {
            if (run === token) setStarted(current.opens);
          });
        });
        void settled(element).then(() => {
          if (run === token) props.onOpenChangeComplete?.(true);
        });
        return;
      }
      if (handledClose === current.closes) return;
      handledClose = current.closes;
      const run = ++token;
      finishClose = () => {
        if (run !== token) return;
        finishClose = undefined;
        shown = false;
        const active = document.activeElement;
        const owned =
          !active ||
          active === document.body ||
          Boolean(element?.contains(active));
        const target = owned
          ? resolveFocus(focus.final, interaction.close)
          : null;
        if (owned && target === null && active instanceof HTMLElement)
          active.blur();
        if (element?.open) element.close();
        setExited(current.closes);
        if (target === "default") trigger?.focus();
        else target?.focus();
        props.onOpenChangeComplete?.(false);
      };
      if (!shown || !element) finishClose();
      else if (!keepOnClose) void settled(element).then(() => finishClose?.());
    },
  );

  let escape = false;
  const onEscapeKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    escape = true;
    setTimeout(() => (escape = false));
  };
  /** A close request without an Escape press is the Android back gesture. */
  const closeReason = (): DialogChangeReason =>
    escape || mode !== "drawer" ? "escape-key" : "close-watcher";

  // Native events of the Portal dialog: Esc, the Android back gesture, a close we did not start.
  createEffect(dialog, (element) => {
    if (!element) return;
    const reason = closeReason;
    const onCancel = (event: Event) => {
      if (event.target !== element || !event.cancelable) return;
      event.preventDefault();
      interaction.close = "keyboard";
      setOpen(false, eventDetails(reason(), event));
    };
    // A close request without user activation is not cancelable and closes the dialog natively.
    const onClose = (event: Event) => {
      if (event.target !== element || !isOpenNow) return;
      const details = eventDetails(reason(), event);
      details.cancel = () => {};
      setOpen(false, details);
    };
    document.addEventListener("keydown", onEscapeKey, true);
    element.addEventListener("cancel", onCancel);
    element.addEventListener("close", onClose);
    return () => {
      document.removeEventListener("keydown", onEscapeKey, true);
      element.removeEventListener("cancel", onCancel);
      element.removeEventListener("close", onClose);
    };
  });

  /** Popups mount into the dialog, so a press inside one of them is not outside. */
  const outside = (target: EventTarget | null) => {
    const content = popup();
    if (!(target instanceof Element) || !content) return false;
    if (content.contains(target) || activeTrigger()?.contains(target))
      return false;
    const layer = target.closest("[popover]");
    return !(layer && dialog()?.contains(layer));
  };

  // Our own light dismiss: a native one closes at once and skips exit animations.
  createEffect(
    () => open() && pointerDismissal(),
    (active) => {
      if (!active) return;
      let pressedOutside = false;
      const onPointerDown = (event: PointerEvent) => {
        pressedOutside =
          event.button === 0 &&
          nestedCounts()[0] === 0 &&
          outside(event.target);
        if (event.pointerType === "mouse" || event.pointerType === "touch")
          interaction.close = event.pointerType;
        else interaction.close = "pen";
      };
      const onClick = (event: MouseEvent) => {
        if (pressedOutside && outside(event.target))
          setOpen(false, eventDetails("outside-press", event));
        pressedOutside = false;
      };
      document.addEventListener("pointerdown", onPointerDown, true);
      document.addEventListener("click", onClick, true);
      return () => {
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("click", onClick, true);
      };
    },
  );

  createEffect(
    () => open() && modal() === true,
    (locked) => (locked ? lockScroll() : undefined),
  );

  // Only `showModal()` gives the dialog a close watcher, so a non modal one listens itself.
  createEffect(
    () => open() && modal() !== true,
    (active) => {
      if (!active) return;
      let watcher: CloseWatcherLike | undefined;
      const watch = () => {
        watcher = closeWatcher();
        watcher.addEventListener("close", (event) => {
          interaction.close = "keyboard";
          if (!setOpen(false, eventDetails(closeReason(), event))) watch();
        });
      };
      watch();
      return () => watcher?.destroy();
    },
  );

  const addChild = (child: DialogStore) => {
    setChildren((list) => [...list, child]);
    return () => setChildren((list) => list.filter((other) => other !== child));
  };

  if (parent)
    createEffect(
      () => parent.open(),
      (parentOpen) => {
        if (!parentOpen) setOpen(false, eventDetails("none"));
      },
    );

  const actions: DialogActions = {
    unmount: () => finishClose?.(),
    close: () => setOpen(false, eventDetails("imperative-action")),
  };

  const store: DialogStore<Payload> = {
    id,
    popupId: `${id}-popup`,
    mode,
    role: alert ? "alertdialog" : "dialog",
    nested: parent !== null,
    parent,
    modal,
    pointerDismissal,
    open,
    setOpen,
    openBy,
    mounted,
    transitionStatus,
    dialog,
    setDialog,
    popup,
    setPopup,
    backdrop,
    setBackdrop,
    viewport,
    setViewport,
    titleId,
    setTitleId,
    descriptionId,
    setDescriptionId,
    payload,
    setPayload,
    nestedDialogCount: () => nestedCounts()[0],
    nestedDrawerCount: () => nestedCounts()[1],
    addChild,
    activeTriggerId,
    activeTrigger,
    triggerIds,
    registerTrigger,
    focus,
    interaction,
  };

  if (parent && !isServer) onCleanup(parent.addChild(store));

  createEffect(
    () => props.actionsRef,
    (ref) => {
      if (ref) ref.current = actions;
    },
  );
  createEffect(
    () => props.handle,
    (handle) => {
      if (!handle) return;
      handle.attach(store);
      return () => handle.detach(store);
    },
  );

  return store;
}

const isRenderFunction = <Payload,>(
  children: PayloadChildren<Payload>,
): children is (context: { payload: Payload | undefined }) => JSX.Element =>
  typeof children === "function" && children.length > 0;

/** Root's children, called with the active trigger's payload when they are a function. */
export function rootChildren<Payload>(
  store: DialogStore<Payload>,
  children: PayloadChildren<Payload>,
): JSX.Element {
  if (!isRenderFunction(children)) return children;
  return children({
    get payload() {
      return store.payload();
    },
  });
}

// Parts shared by Dialog, AlertDialog and Drawer.

export type TriggerState = { disabled: boolean; open: boolean };
export type TriggerProps<Payload = unknown> = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & {
    disabled?: boolean;
    nativeButton?: boolean;
    handle?: DialogHandle<Payload>;
    payload?: Payload;
    id?: string;
  };

const pointerType = (type: string): InteractionType =>
  type === "touch" || type === "pen" ? type : "mouse";

export function renderTrigger<Payload>(
  props: TriggerProps<Payload>,
  rest: object,
  part: string,
) {
  const context = useContext(DialogContext);
  if (!context && !props.handle)
    throw new Error(
      `Base UI: <${part}> must be used within its Root or provided with a handle.`,
    );
  // A handle is plain data, so a root attaching to it later is announced through `subscribe`.
  const [attached, setAttached] = createSignal(0);
  createEffect(
    () => props.handle,
    (handle) => {
      if (!handle) return;
      setAttached((count) => count + 1);
      return handle.subscribe(() => setAttached((count) => count + 1));
    },
  );
  const store = () => {
    attached();
    return props.handle?.store() ?? context;
  };
  const fallbackId = useId("dialog-trigger");
  const triggerId = () => props.id ?? fallbackId;
  const [element, setElement] = createSignal<HTMLElement>();
  createEffect(
    () => ({ target: store(), node: element(), key: triggerId() }),
    ({ target, node, key }) => {
      if (!target || !node) return;
      return target.registerTrigger(key, node, () => props.payload);
    },
  );
  const disabled = () => props.disabled ?? false;
  const native = () => props.nativeButton ?? true;
  const active = () => {
    const target = store();
    return !!target && target.open() && target.activeTrigger() === element();
  };
  const state: TriggerState = {
    get disabled() {
      return disabled();
    },
    get open() {
      return active();
    },
  };
  const button = buttonProps({ disabled, native, props });
  const own = merge(button, {
    ref: setElement,
    get id() {
      return triggerId();
    },
    "aria-haspopup": "dialog",
    get "aria-expanded"() {
      return active() ? "true" : "false";
    },
    get "aria-controls"() {
      return active() ? store()?.popupId : undefined;
    },
    onPointerDown: (event: PointerEvent) => {
      button.onPointerDown(event);
      const target = store();
      if (target) target.interaction.open = pointerType(event.pointerType);
    },
    onKeyDown: (event: KeyboardEvent) => {
      button.onKeyDown(event);
      const target = store();
      if (target && (event.key === "Enter" || event.key === " "))
        target.interaction.open = "keyboard";
    },
    onClick: (event: MouseEvent) => {
      button.onClick(event);
      const target = store();
      if (disabled() || event.defaultPrevented || !target) return;
      if (event.detail === 0) target.interaction.open = "keyboard";
      if (target.open())
        target.setOpen(false, eventDetails("trigger-press", event, element()));
      else
        target.openBy(
          triggerId(),
          eventDetails("trigger-press", event, element()),
        );
    },
  });
  return renderElement("button", rest, {
    state,
    attributes: {
      "data-disabled": (s) => s.disabled,
      "data-popup-open": (s) => s.open,
    },
    props: own,
  });
}

export type CloseState = { disabled: boolean };
export type CloseProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<CloseState> & { disabled?: boolean; nativeButton?: boolean };

export function renderClose(props: CloseProps, rest: object, part: string) {
  const store = useDialogStore(part);
  const disabled = () => props.disabled ?? false;
  const native = () => props.nativeButton ?? true;
  const button = buttonProps({ disabled, native, props });
  const own = merge(button, {
    onPointerDown: (event: PointerEvent) => {
      button.onPointerDown(event);
      store.interaction.close = pointerType(event.pointerType);
    },
    onClick: (event: MouseEvent) => {
      button.onClick(event);
      if (disabled() || event.defaultPrevented) return;
      if (event.detail === 0) store.interaction.close = "keyboard";
      if (store.open())
        store.setOpen(false, eventDetails("close-press", event));
    },
  });
  return renderElement("button", rest, {
    state: {
      get disabled() {
        return disabled();
      },
    },
    attributes: { "data-disabled": (s: CloseState) => s.disabled },
    props: own,
  });
}

export type PortalProps = Omit<
  JSX.HTMLAttributes<HTMLDialogElement>,
  "class" | "style"
> &
  Omit<BaseProps<Record<string, never>>, "render"> & {
    /** Whether to keep the portal mounted in the DOM while the popup is hidden. */
    keepMounted?: boolean;
    /** A parent element to render the portal element into. */
    container?:
      | HTMLElement
      | ShadowRoot
      | RefObject<HTMLElement | ShadowRoot>
      | null;
  };

const PORTAL_STYLE: JSX.CSSProperties = {
  position: "fixed",
  inset: "0",
  width: "auto",
  height: "auto",
  "max-width": "none",
  "max-height": "none",
  margin: "0",
  padding: "0",
  border: "0",
  background: "transparent",
  color: "inherit",
  overflow: "visible",
  outline: "none",
};

/**
 * The `<dialog>` element mounted into the body like Base UI's portal, so an enclosing form does not
 * own its buttons. Popups opened inside mount into it, because a modal dialog makes the rest inert.
 */
export function renderPortal(props: PortalProps, part: string) {
  const store = useDialogStore(part);
  addSheet();
  const rest = omit(props, "keepMounted", "container");
  const container = () => {
    const value = props.container;
    return value && "current" in value ? value.current : value;
  };
  return (
    <Show when={store.mounted() || props.keepMounted}>
      <PortalMount container={container()}>
        <PortalHost store={store}>
          {(element) =>
            renderElement("dialog", merge(rest, { render: element }), {
              state: {},
              props: {
                id: store.id,
                ref: store.setDialog,
                "data-base-ui-portal": "",
                closedby: "closerequest",
                style: PORTAL_STYLE,
              },
            })
          }
        </PortalHost>
      </PortalMount>
    </Show>
  );
}

/** Creates the dialog up front, so popups rendered inside it already know where to mount. */
function PortalHost(host: {
  store: DialogStore;
  children: (element: HTMLDialogElement) => JSX.Element;
}) {
  const element = document.createElement("dialog");
  if (!isServer) onCleanup(() => host.store.setDialog(undefined));
  return (
    <PortalMountContext value={element}>
      {host.children(element)}
    </PortalMountContext>
  );
}

export type BackdropState = {
  open: boolean;
  transitionStatus: TransitionStatus;
};

export const backdropAttributes: StateAttributes<BackdropState> = {
  ...openAttributes<BackdropState>(),
  ...transitionAttributes<BackdropState>(),
};

export const backdropState = (store: DialogStore): BackdropState => ({
  get open() {
    return store.open();
  },
  get transitionStatus() {
    return store.transitionStatus();
  },
});

export type PopupState = {
  open: boolean;
  transitionStatus: TransitionStatus;
  nested: boolean;
  nestedDialogOpen: boolean;
};

export const popupAttributes: StateAttributes<PopupState> = {
  ...openAttributes<PopupState>(),
  ...transitionAttributes<PopupState>(),
  "data-nested": (s) => s.nested,
  "data-nested-dialog-open": (s) => s.nestedDialogOpen,
};

export const popupState = (store: DialogStore): PopupState => ({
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
});

export type FocusOptions = {
  initialFocus?: FocusTarget;
  finalFocus?: FocusTarget;
};

/** Element props of the popup: role and labels, the Tab loop, focus out dismissal. */
export function popupProps(store: DialogStore, props: FocusOptions) {
  Object.defineProperties(store.focus, {
    initial: { get: () => props.initialFocus, configurable: true },
    final: { get: () => props.finalFocus, configurable: true },
  });
  return {
    id: store.popupId,
    ref: store.setPopup,
    tabindex: -1,
    get role() {
      return store.role;
    },
    get "aria-labelledby"() {
      return store.titleId();
    },
    get "aria-describedby"() {
      return store.descriptionId();
    },
    get "aria-modal"() {
      return store.modal() !== false ? "true" : undefined;
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (COMPOSITE_KEYS.has(event.key)) event.stopPropagation();
      const content = store.popup();
      if (event.key !== "Tab" || store.modal() === false || !content) return;
      const list = tabbables(content);
      const first = list[0];
      const last = list.at(-1);
      const current = document.activeElement;
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      if (event.shiftKey && (current === first || current === content)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    },
    onFocusOut: (event: FocusEvent) => {
      const content = store.popup();
      const next = event.relatedTarget;
      if (
        store.modal() !== false ||
        !store.pointerDismissal() ||
        !content ||
        !(next instanceof Node) ||
        content.contains(next) ||
        store.dialog()?.contains(next) ||
        store.activeTrigger()?.contains(next)
      )
        return;
      store.setOpen(false, eventDetails("focus-out", event));
    },
  };
}

/** Title and Description register their id so the popup can point at them. */
export function useLabelId(
  props: { id?: unknown },
  set: (id: string | undefined) => void,
  prefix: string,
) {
  const fallback = useId(prefix);
  const id = () => (typeof props.id === "string" ? props.id : fallback);
  createEffect(id, (value) => {
    set(value);
    return () => set(undefined);
  });
  return id;
}
