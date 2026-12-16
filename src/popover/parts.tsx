import type { JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  onSettled,
  Show,
  useContext,
} from "solid-js";
import {
  PopupHandle,
  createAnchoredPopup,
  hideOthers,
  interactionType,
  useTriggerRegistration,
  arrowState,
  renderArrow,
  renderBackdrop,
  type BackdropState,
  renderPopup,
  renderPositioner,
  renderViewport,
  useHandleTarget,
  withPayload,
  type Actions as PopupActions,
  type AnchoredPopup,
  type AnchoredPopupState,
  type AnchoredPositionerProps,
  type AnchoredPositionerState,
  type AnchoredRootProps,
  type ArrowState,
  type ChangeEventDetails as AnchoredChangeEventDetails,
  type Div,
  type InteractionType,
  type ViewportState,
} from "../internals/anchored-popup";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { lockScroll } from "../internals/composite";
import { createHoverIntent, tabbables } from "../internals/hover-intent";
import {
  Portal as PopupPortal,
  type OpenChangeReason,
  type PortalProps,
  type PortalState,
} from "../internals/popup";
import { renderElement, type BaseProps } from "../internals/render";
import { eventDetails, useId } from "../internals/state";

const OPEN_DELAY = 300;
const PATIENT_CLICK = 500;

type FocusTarget =
  | boolean
  | HTMLElement
  | null
  | ((type: InteractionType) => void | boolean | HTMLElement | null);

type PopoverContext = {
  popup: AnchoredPopup;
  modal: () => boolean | "trap-focus";
  openOnHover: () => boolean;
  setOpenOnHover: (value: boolean) => void;
  hover: { current: ReturnType<typeof createHoverIntent> | null };
  openType: { current: InteractionType };
  hoverOpenedAt: { current: number };
  finalFocus: { current: FocusTarget | undefined };
  closeParts: () => number;
  setCloseParts: (update: (count: number) => number) => void;
  titleId: () => string | undefined;
  setTitleId: (id: string | undefined) => void;
  descriptionId: () => string | undefined;
  setDescriptionId: (id: string | undefined) => void;
};

const PopoverContext = createContext<PopoverContext | null>(null);

function usePopover(part: string): PopoverContext {
  const popover = useContext(PopoverContext);
  if (!popover)
    throw new Error(
      `Base UI: <Popover.${part}> must be placed within <Popover.Root>.`,
    );
  return popover;
}

/** Whether `target` sits in a popup opened from a trigger inside `positioner`, like a nested Select. */
function nestedIn(positioner: Element, target: Element) {
  const owner = target.closest("[popover]");
  if (!owner || owner === positioner) return false;
  return [...positioner.querySelectorAll("[commandfor], [aria-controls]")].some(
    (trigger) =>
      trigger.getAttribute("commandfor") === owner.id ||
      (trigger.getAttribute("aria-controls") ?? "")
        .split(" ")
        .some((id) => id !== "" && owner.contains(document.getElementById(id))),
  );
}

const resolveFocus = (
  target: FocusTarget | undefined,
  type: InteractionType,
): HTMLElement | boolean => {
  const value = typeof target === "function" ? target(type) : target;
  if (value === undefined || value === null || value === true) return true;
  return value;
};

// Handle

/** Connects detached `Popover.Trigger` parts with a `Popover.Root` and controls it imperatively. */
export class Handle<Payload = unknown> extends PopupHandle<
  PopoverContext,
  Payload
> {}

export function createHandle<Payload = unknown>(): Handle<Payload> {
  return new Handle<Payload>();
}

// Root

export type RootProps<Payload = unknown> = AnchoredRootProps<Payload> & {
  modal?: boolean | "trap-focus";
  handle?: Handle<Payload>;
};

export function Root<Payload = unknown>(props: RootProps<Payload>) {
  const [openOnHover, setOpenOnHover] = createSignal(false);
  const [closeParts, setCloseParts] = createSignal(0);
  const [titleId, setTitleId] = createSignal<string>();
  const [descriptionId, setDescriptionId] = createSignal<string>();
  const finalFocus: PopoverContext["finalFocus"] = { current: undefined };
  const openType: PopoverContext["openType"] = { current: "" };
  let restoreTo: HTMLElement | undefined;
  const popup: AnchoredPopup = createAnchoredPopup(props, {
    returnsFocus: (reason) => {
      if (reason === "trigger-hover" || reason === "focus-out") return false;
      const target = resolveFocus(finalFocus.current, openType.current);
      restoreTo = target instanceof HTMLElement ? target : undefined;
      return target === true;
    },
    instant: (open, reason) => {
      if (open)
        return reason === "trigger-press" && openType.current === "keyboard"
          ? "click"
          : undefined;
      if (reason === "trigger-press" || reason === "escape-key")
        return "dismiss";
      return reason === "focus-out" ? "focus" : undefined;
    },
    onComplete: (open) => {
      const target = restoreTo;
      restoreTo = undefined;
      const active = document.activeElement;
      if (!open && target && (!active || active === document.body))
        target.focus({ preventScroll: true });
    },
  });
  const popover: PopoverContext = {
    popup,
    modal: () => props.modal ?? false,
    openOnHover,
    setOpenOnHover,
    hover: { current: null },
    openType,
    hoverOpenedAt: { current: -Infinity },
    finalFocus,
    closeParts,
    setCloseParts,
    titleId,
    setTitleId,
    descriptionId,
    setDescriptionId,
  };
  createEffect(
    () => props.handle,
    (handle) =>
      handle?.attach(popover, {
        open: (id) => {
          openType.current = "";
          popup.openTrigger(id);
        },
        close: () => popup.close(eventDetails("imperative-action")),
        isOpen: () => popup.store.open(),
      }),
  );
  const hoverOpened = () => popup.reason() === "trigger-hover";
  const trueModal = () =>
    popup.store.open() && popover.modal() === true && !hoverOpened();
  // A modal popover blocks outside clicks, the core's pointerdown listener already closes it.
  const swallow = (event: MouseEvent) => {
    const target = event.target;
    const positioner = popup.store.positioner();
    if (
      target instanceof Element &&
      positioner &&
      !positioner.contains(target) &&
      !popup.triggers.contains(target) &&
      !nestedIn(positioner, target)
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  createEffect(trueModal, (locked) => {
    if (!locked) return;
    const unlock = lockScroll();
    document.addEventListener("click", swallow, true);
    return () => {
      unlock();
      // The click that closed the popover arrives after the close, so keep swallowing it.
      setTimeout(() => document.removeEventListener("click", swallow, true));
    };
  });
  // Base UI hides the page from assistive tech while focus is trapped.
  createEffect(
    () =>
      popup.store.open() &&
      popover.modal() !== false &&
      closeParts() > 0 &&
      !hoverOpened()
        ? popup.store.positioner()
        : undefined,
    (positioner) => (positioner ? hideOthers([positioner]) : undefined),
  );

  return (
    <PopoverContext value={popover}>
      {withPayload(props.children, popup.payload)}
    </PopoverContext>
  );
}

export namespace Root {
  export type Props<Payload = unknown> = RootProps<Payload>;
  export type State = Record<string, never>;
  export type ChangeEventDetails = AnchoredChangeEventDetails;
  export type ChangeEventReason = OpenChangeReason;
  export type Actions = PopupActions;
}

// Trigger

export type TriggerState = { disabled: boolean; open: boolean };
export type TriggerProps<Payload = unknown> = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & {
    disabled?: boolean;
    nativeButton?: boolean;
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
    handle?: Handle<Payload>;
    payload?: Payload;
  };

export function Trigger<Payload = unknown>(props: TriggerProps<Payload>) {
  const context = useContext(PopoverContext);
  if (!context && !("handle" in props))
    throw new Error(
      "Base UI: <Popover.Trigger> must be placed within <Popover.Root> or get a handle.",
    );
  const target = useHandleTarget(() => props.handle, context);
  const rest = omit(
    props,
    "disabled",
    "nativeButton",
    "openOnHover",
    "delay",
    "closeDelay",
    "handle",
    "payload",
    "id",
    ...BUTTON_HANDLERS,
  );
  const fallbackId = useId("popover-trigger");
  const id = () => props.id || fallbackId;
  const [element, setElement] = createSignal<HTMLElement>();
  // Props read the plain node, so writing the signal from the ref never feeds back into them.
  let node: HTMLElement | undefined;
  useTriggerRegistration(
    () => target()?.popup.triggers,
    id,
    element,
    () => props.payload,
  );
  const disabled = () => props.disabled ?? false;
  const openedHere = () => target()?.popup.openedBy(node) ?? false;
  const open = (reason: OpenChangeReason, event: Event) => {
    const popover = target();
    if (!popover || !node) return;
    popover.setOpenOnHover(Boolean(props.openOnHover));
    popover.hover.current = hover;
    popover.openType.current = interactionType(event);
    if (reason === "trigger-hover")
      popover.hoverOpenedAt.current = performance.now();
    popover.popup.open(id(), node, eventDetails(reason, event, node));
  };
  const hover = createHoverIntent({
    enabled: () => Boolean(props.openOnHover) && !disabled(),
    delay: () => props.delay ?? OPEN_DELAY,
    closeDelay: () => props.closeDelay ?? 0,
    isOpen: openedHere,
    closable: () => target()?.popup.reason() === "trigger-hover",
    reference: () => node,
    floating: () => target()?.popup.store.positioner(),
    onOpen: (event) => open("trigger-hover", event),
    onClose: (event) => {
      if (openedHere())
        target()?.popup.close(eventDetails("trigger-hover", event));
    },
  });
  const button = buttonProps({
    disabled,
    native: () => props.nativeButton ?? true,
    props,
  });
  const state: TriggerState = {
    get disabled() {
      return disabled();
    },
    get open() {
      return openedHere();
    },
  };
  const own = merge(button, hover.reference, {
    get id() {
      return id();
    },
    ref: (el: HTMLElement) => {
      node = el;
      setElement(el);
    },
    "aria-haspopup": "dialog",
    get "aria-expanded"() {
      return openedHere() ? "true" : "false";
    },
    get "aria-controls"() {
      return openedHere() ? target()?.popup.store.popup()?.id : undefined;
    },
    onClick: (event: MouseEvent) => {
      event.preventDefault();
      button.onClick(event);
      const popover = target();
      if (disabled() || !popover) return;
      hover.cancel();
      if (openedHere()) {
        const patient =
          performance.now() - popover.hoverOpenedAt.current > PATIENT_CLICK;
        if (popover.popup.reason() !== "trigger-hover" || patient)
          popover.popup.close(eventDetails("trigger-press", event, node));
        return;
      }
      open("trigger-press", event);
    },
  });
  return renderElement("button", rest, {
    state,
    attributes: {
      "data-popup-open": (s) => s.open,
      "data-pressed": (s) =>
        s.open && target()?.popup.reason() === "trigger-press",
      "data-disabled": (s) => s.disabled,
    },
    props: own,
  });
}

export namespace Trigger {
  export type Props<Payload = unknown> = TriggerProps<Payload>;
  export type State = TriggerState;
}

// Portal, Backdrop, Positioner

export function Portal(props: Portal.Props) {
  return <PopupPortal {...props} />;
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = PortalState;
}

export type BackdropProps = Div & BaseProps<BackdropState>;

export function Backdrop(props: BackdropProps) {
  return renderBackdrop(usePopover("Backdrop").popup, props);
}

export namespace Backdrop {
  export type Props = BackdropProps;
  export type State = BackdropState;
}

export type PositionerProps = AnchoredPositionerProps;

export function Positioner(props: PositionerProps) {
  const popover = usePopover("Positioner");
  const popup = popover.popup;
  // Like Base UI's internal backdrop, outside elements get no hover or press while a modal popover is open.
  const blocking = () =>
    popup.store.open() &&
    popover.modal() === true &&
    popup.reason() !== "trigger-hover";
  const cutout = () => {
    const trigger = popup.store.trigger();
    if (!trigger) return undefined;
    const r = trigger.getBoundingClientRect();
    return `polygon(0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${r.left}px ${r.top}px,${r.left}px ${r.bottom}px,${r.right}px ${r.bottom}px,${r.right}px ${r.top}px,${r.left}px ${r.top}px)`;
  };
  return (
    <>
      <Show when={blocking()}>
        <div
          role="presentation"
          style={{
            position: "fixed",
            inset: "0",
            "user-select": "none",
            "-webkit-user-select": "none",
            "clip-path": cutout(),
          }}
        />
      </Show>
      {renderPositioner(popup, props, "bottom", {
        onPointerEnter: (event: PointerEvent) => {
          if (popover.openOnHover())
            popover.hover.current?.floating.onPointerEnter(event);
        },
        onPointerLeave: (event: PointerEvent) => {
          if (popover.openOnHover())
            popover.hover.current?.floating.onPointerLeave(event);
        },
      })}
    </>
  );
}

export namespace Positioner {
  export type Props = PositionerProps;
  export type State = AnchoredPositionerState;
}

// Popup

export type PopupProps = Div &
  BaseProps<AnchoredPopupState> & {
    initialFocus?: FocusTarget;
    finalFocus?: FocusTarget;
  };

export function Popup(props: PopupProps) {
  const popover = usePopover("Popup");
  const popup = popover.popup;
  const store = popup.store;
  const rest = omit(props, "initialFocus", "finalFocus");
  createEffect(
    () => props.finalFocus,
    (target) => {
      popover.finalFocus.current = target;
    },
  );
  createEffect(
    () => ({
      opened:
        store.transitionStatus() === "starting" &&
        popup.reason() !== "trigger-hover",
      initial: props.initialFocus,
    }),
    ({ opened, initial }) => {
      if (!opened) return;
      requestAnimationFrame(() => {
        // A close before this frame must win, or focus would land in a closed popup.
        if (!store.open()) return;
        const element = store.popup();
        if (!element) return;
        const type = popover.openType.current;
        const target =
          initial === undefined && type === "touch"
            ? element
            : resolveFocus(initial, type);
        if (target === false) return;
        const focusable =
          target === true ? (tabbables(element)[0] ?? element) : target;
        focusable.focus({ preventScroll: true });
      });
    },
  );
  const trapsFocus = () =>
    popover.modal() !== false && popover.closeParts() > 0;
  return renderPopup(popup, rest, {
    role: "dialog",
    get "aria-labelledby"() {
      return popover.titleId();
    },
    get "aria-describedby"() {
      return popover.descriptionId();
    },
    onKeyDown: (event: KeyboardEvent) => {
      const element = store.popup();
      if (event.key !== "Tab" || !element || !trapsFocus()) return;
      const list = tabbables(element);
      const first = list[0] ?? element;
      const last = list[list.length - 1] ?? element;
      const edge = event.shiftKey ? first : last;
      if (document.activeElement !== edge && list.length) return;
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    },
    onFocusOut: (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (!(next instanceof Node) || trapsFocus()) return;
      if (store.positioner()?.contains(next) || popup.triggers.contains(next))
        return;
      const positioner = store.positioner();
      if (positioner && next instanceof Element && nestedIn(positioner, next))
        return;
      popup.close(eventDetails("focus-out", event));
    },
  });
}

export namespace Popup {
  export type Props = PopupProps;
  export type State = AnchoredPopupState;
}

export function Arrow(props: Div & BaseProps<ArrowState>) {
  const store = usePopover("Arrow").popup.store;
  return renderArrow(store, props, arrowState(store));
}

export namespace Arrow {
  export type Props = Div & BaseProps<ArrowState>;
  export type State = ArrowState;
}

export function Viewport(props: Div & BaseProps<ViewportState>) {
  return renderViewport(usePopover("Viewport").popup, props);
}

export namespace Viewport {
  export type Props = Div & BaseProps<ViewportState>;
  export type State = ViewportState;
}

// Title, Description, Close

type Labelled<Tag extends keyof JSX.IntrinsicElements> = Omit<
  JSX.IntrinsicElements[Tag],
  "class" | "style"
> &
  BaseProps<Record<string, never>>;

function createLabel(
  props: { id?: unknown },
  register: (id: string | undefined) => void,
  prefix: string,
) {
  const fallback = useId(prefix);
  const id = () => (typeof props.id === "string" ? props.id : fallback);
  createEffect(id, (current) => {
    register(current);
    return () => register(undefined);
  });
  return id;
}

export type TitleProps = Labelled<"h2">;

export function Title(props: TitleProps) {
  const popover = usePopover("Title");
  const id = createLabel(props, popover.setTitleId, "popover-title");
  return renderElement("h2", props, {
    state: {},
    props: {
      get id() {
        return id();
      },
    },
  });
}

export namespace Title {
  export type Props = TitleProps;
  export type State = Record<string, never>;
}

export type DescriptionProps = Labelled<"p">;

export function Description(props: DescriptionProps) {
  const popover = usePopover("Description");
  const id = createLabel(
    props,
    popover.setDescriptionId,
    "popover-description",
  );
  return renderElement("p", props, {
    state: {},
    props: {
      get id() {
        return id();
      },
    },
  });
}

export namespace Description {
  export type Props = DescriptionProps;
  export type State = Record<string, never>;
}

export type CloseProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<Record<string, never>> & {
    disabled?: boolean;
    nativeButton?: boolean;
  };

export function Close(props: CloseProps) {
  const popover = usePopover("Close");
  const rest = omit(props, "disabled", "nativeButton", ...BUTTON_HANDLERS);
  const disabled = () => props.disabled ?? false;
  onSettled(() => {
    popover.setCloseParts((count) => count + 1);
    return () => popover.setCloseParts((count) => count - 1);
  });
  const button = buttonProps({
    disabled,
    native: () => props.nativeButton ?? true,
    props,
  });
  const own = merge(button, {
    onClick: (event: MouseEvent) => {
      button.onClick(event);
      if (!disabled()) popover.popup.close(eventDetails("close-press", event));
    },
  });
  return renderElement("button", rest, { state: {}, props: own });
}

export namespace Close {
  export type Props = CloseProps;
  export type State = Record<string, never>;
}
