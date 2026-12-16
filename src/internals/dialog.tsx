import { isServer, type JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  merge,
  onCleanup,
  useContext,
} from "solid-js";
import { buttonProps } from "./button";
import { lockScroll } from "./composite";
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
  setDialog: (element: HTMLDialogElement) => void;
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
  #store = createSignal<DialogStore<Payload> | null>(null);

  /** The attached root's store, read by detached triggers. */
  store(): DialogStore<Payload> | null {
    return this.#store[0]();
  }

  attach(store: DialogStore<Payload>) {
    this.#store[1](() => store);
  }

  detach(store: DialogStore<Payload>) {
    if (this.store() === store) this.#store[1](null);
  }

  /** Opens the popup, optionally on behalf of the trigger with this id. */
  open(triggerId: string | null) {
    this.store()?.openBy(
      triggerId,
      eventDetails<DialogChangeReason>("imperative-action"),
    );
  }

  openWithPayload(payload: Payload) {
    const store = this.store();
    if (!store) return;
    if (store.setOpen(true, eventDetails("imperative-action")))
      store.setPayload(payload);
  }

  close() {
    this.store()?.setOpen(false, eventDetails("imperative-action"));
  }

  get isOpen() {
    return this.store()?.open() ?? false;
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

/**
 * State of one dialog: the Portal is a `<dialog>` shown with `showModal()` (or `show()` when not
 * modal). Closing waits for exit animations before `close()`, Esc arrives as the cancelable
 * `cancel` event and invoker commands from Trigger and Close as `command` events.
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
  // Written only from frame and animation callbacks, so status follows `open` in the same flush.
  const [present, setPresent] = createSignal(false);
  const mounted = createMemo(() => open() || present());
  const transitionStatus = createMemo<TransitionStatus>(() =>
    open()
      ? present()
        ? undefined
        : "starting"
      : present()
        ? "ending"
        : undefined,
  );
  const [dialog, setDialog] = createSignal<HTMLDialogElement>();
  const [popup, setPopup] = createSignal<HTMLElement>();
  const [backdrop, setBackdrop] = createSignal<HTMLElement>();
  const [viewport, setViewport] = createSignal<HTMLElement>();
  const [titleId, setTitleId] = createSignal<string>();
  const [descriptionId, setDescriptionId] = createSignal<string>();
  const [payload, setPayloadValue] = createSignal<Payload>();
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
  let isOpenNow = false;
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
    if (!next && !full.trigger) full.trigger = activeTrigger();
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
    if (trigger) setPayload(trigger.payload());
    return true;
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

  const show = (element: HTMLDialogElement, kind: Modal) => {
    if (element.open || !element.isConnected) return;
    if (kind === true) element.showModal();
    else element.show();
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
  createEffect(
    () => ({ isOpen: open(), element: dialog(), kind: modal() }),
    ({ isOpen, element, kind }) => {
      isOpenNow = isOpen;
      if (!element) return;
      if (isOpen) {
        if (shown && element.open) return;
        const current = ++token;
        shown = true;
        finishClose = undefined;
        show(element, kind);
        requestAnimationFrame(() => {
          if (current !== token) return;
          focusInitial();
          requestAnimationFrame(() => {
            if (current === token) setPresent(true);
          });
        });
        void settled(element).then(() => {
          if (current === token) props.onOpenChangeComplete?.(true);
        });
        return;
      }
      if (!shown) return;
      const current = ++token;
      finishClose = () => {
        if (current !== token) return;
        finishClose = undefined;
        shown = false;
        const active = document.activeElement;
        const owned =
          !active || active === document.body || element.contains(active);
        const target = owned
          ? resolveFocus(focus.final, interaction.close)
          : null;
        if (owned && target === null && active instanceof HTMLElement)
          active.blur();
        if (element.open) element.close();
        setPresent(false);
        if (target === "default") activeTrigger()?.focus();
        else target?.focus();
        props.onOpenChangeComplete?.(false);
      };
      if (!keepOnClose) void settled(element).then(() => finishClose?.());
    },
  );

  // Native events of the Portal dialog: Esc, invoker commands, a close we did not start.
  createEffect(dialog, (element) => {
    if (!element) return;
    if (element.open && !isOpenNow && !setOpen(true, eventDetails("none")))
      element.close();
    const onCancel = (event: Event) => {
      if (event.target !== element) return;
      if (event.cancelable) event.preventDefault();
      interaction.close = "keyboard";
      setOpen(false, eventDetails("escape-key", event));
    };
    const onClose = (event: Event) => {
      if (event.target !== element || !isOpenNow) return;
      if (!setOpen(false, eventDetails("escape-key", event)))
        show(element, modal());
    };
    const onCommand = (event: Event) => {
      if (event.target !== element || !(event instanceof CommandEvent)) return;
      event.preventDefault();
      const source =
        event.source instanceof HTMLElement ? event.source : undefined;
      if (event.command === "show-modal" && !isOpenNow)
        openBy(
          source?.id || null,
          eventDetails("trigger-press", event, source),
        );
      else if (event.command === "show-modal")
        setOpen(false, eventDetails("trigger-press", event, source));
      else setOpen(false, eventDetails("close-press", event, source));
    };
    element.addEventListener("cancel", onCancel);
    element.addEventListener("close", onClose);
    element.addEventListener("command", onCommand);
    return () => {
      element.removeEventListener("cancel", onCancel);
      element.removeEventListener("close", onClose);
      element.removeEventListener("command", onCommand);
    };
  });

  // Our own light dismiss: a native one closes at once and skips exit animations.
  createEffect(
    () => open() && pointerDismissal(),
    (active) => {
      if (!active) return;
      let pressedOutside = false;
      const outside = (target: EventTarget | null) => {
        const content = popup();
        return (
          target instanceof Node &&
          !!content &&
          !content.contains(target) &&
          !activeTrigger()?.contains(target)
        );
      };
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

  const addChild = (child: DialogStore) => {
    setChildren((list) => [...list, child]);
    return () => setChildren((list) => list.filter((other) => other !== child));
  };

  if (parent)
    createEffect(parent.open, (parentOpen) => {
      if (!parentOpen) setOpen(false, eventDetails("none"));
    });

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

  if (parent) onCleanup(parent.addChild(store));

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

/** Handled by the dialog's `command` listener when the browser runs the invoker command itself. */
const invokes = (event: Event) =>
  event.currentTarget instanceof HTMLButtonElement &&
  event.currentTarget.commandForElement !== null;

export function renderTrigger<Payload>(
  props: TriggerProps<Payload>,
  rest: { children?: JSX.Element },
  part: string,
) {
  const context = useContext(DialogContext);
  const store = () => props.handle?.store() ?? context;
  if (!context && !props.handle)
    throw new Error(
      `Base UI: <${part}> must be used within its Root or provided with a handle.`,
    );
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
  return renderElement("button", keepChildren(rest), {
    state,
    attributes: {
      "data-disabled": (s) => s.disabled,
      "data-popup-open": (s) => s.open,
    },
    props: merge(button, {
      ref: setElement,
      get id() {
        return triggerId();
      },
      get commandfor() {
        return native() ? store()?.id : undefined;
      },
      get command() {
        return native() ? "show-modal" : undefined;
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
        if (disabled() || event.defaultPrevented || !target || invokes(event))
          return;
        if (event.detail === 0) target.interaction.open = "keyboard";
        if (target.open())
          target.setOpen(
            false,
            eventDetails("trigger-press", event, element()),
          );
        else
          target.openBy(
            triggerId(),
            eventDetails("trigger-press", event, element()),
          );
      },
    }),
  });
}

export type CloseState = { disabled: boolean };
export type CloseProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<CloseState> & { disabled?: boolean; nativeButton?: boolean };

export function renderClose(
  props: CloseProps,
  rest: { children?: JSX.Element },
  part: string,
) {
  const store = useDialogStore(part);
  const disabled = () => props.disabled ?? false;
  const native = () => props.nativeButton ?? true;
  const button = buttonProps({ disabled, native, props });
  return renderElement("button", keepChildren(rest), {
    state: {
      get disabled() {
        return disabled();
      },
    },
    attributes: { "data-disabled": (s: CloseState) => s.disabled },
    props: merge(button, {
      get commandfor() {
        return native() ? store.id : undefined;
      },
      get command() {
        return native() ? "close" : undefined;
      },
      onPointerDown: (event: PointerEvent) => {
        button.onPointerDown(event);
        store.interaction.close = pointerType(event.pointerType);
      },
      onClick: (event: MouseEvent) => {
        button.onClick(event);
        if (disabled() || event.defaultPrevented) return;
        if (event.detail === 0) store.interaction.close = "keyboard";
        if (!invokes(event) && store.open())
          store.setOpen(false, eventDetails("close-press", event));
      },
    }),
  });
}

export type PortalProps = Omit<
  JSX.HTMLAttributes<HTMLDialogElement>,
  "class" | "style"
> &
  BaseProps<Record<string, never>> & {
    /** Accepted for API parity, the dialog's content always stays in the DOM. */
    keepMounted?: boolean;
  };

export function renderPortal(
  props: PortalProps,
  rest: { children?: JSX.Element },
  part: string,
) {
  const store = useDialogStore(part);
  addSheet();
  return renderElement("dialog", keepChildren(rest), {
    state: {},
    props: {
      id: store.id,
      ref: store.setDialog,
      "data-base-ui-portal": "",
      closedby: "closerequest",
      style: {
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
      },
    },
  });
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

/**
 * Workaround for renderElement: its merged props re-read `children` whenever state attributes
 * change, which re-creates the user's children. A memo keeps the same nodes.
 */
export function keepChildren<T extends { children?: JSX.Element }>(props: T) {
  const children = createMemo(() => props.children);
  return merge(props, {
    get children() {
      return children();
    },
  });
}
