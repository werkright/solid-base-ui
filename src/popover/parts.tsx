import type { JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createSignal,
  omit,
  onSettled,
  useContext,
} from "solid-js";
import {
  Portal as AnchoredPortal,
  createAnchoredPopup,
  interactionType,
  renderArrow,
  renderBackdrop,
  renderPopup,
  renderPositioner,
  renderViewport,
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
  type PortalProps,
  type ViewportState,
  renderPart,
} from "../internals/anchored-popup";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { lockScroll } from "../internals/composite";
import { createHoverIntent, tabbables } from "../internals/hover-intent";
import { type OpenChangeReason, type PopupState } from "../internals/popup";
import { type BaseProps } from "../internals/render";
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

const resolveFocus = (
  target: FocusTarget | undefined,
  type: InteractionType,
): HTMLElement | boolean => {
  const value = typeof target === "function" ? target(type) : target;
  if (value === undefined || value === null || value === true) return true;
  return value;
};

// Root

export type RootProps = AnchoredRootProps & {
  modal?: boolean | "trap-focus";
  handle?: unknown;
};

export function Root(props: RootProps) {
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
  const trueModal = () =>
    popup.store.open() &&
    popover.modal() === true &&
    popup.reason() !== "trigger-hover";
  // A modal popover blocks outside clicks, the core's pointerdown listener already closes it.
  const swallow = (event: MouseEvent) => {
    const target = event.target;
    if (
      target instanceof Node &&
      !popup.store.positioner()?.contains(target) &&
      !popup.active()?.contains(target)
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

  return <PopoverContext value={popover}>{props.children}</PopoverContext>;
}

export namespace Root {
  export type Props = RootProps;
  export type State = Record<string, never>;
  export type ChangeEventDetails = AnchoredChangeEventDetails;
  export type ChangeEventReason = OpenChangeReason;
  export type Actions = PopupActions;
}

// Trigger

export type TriggerState = { disabled: boolean; open: boolean };
export type TriggerProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & {
    disabled?: boolean;
    nativeButton?: boolean;
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
    handle?: unknown;
    payload?: unknown;
  };

export function Trigger(props: TriggerProps) {
  const popover = usePopover("Trigger");
  const popup = popover.popup;
  const store = popup.store;
  const rest = omit(
    props,
    "disabled",
    "nativeButton",
    "openOnHover",
    "delay",
    "closeDelay",
    "handle",
    "payload",
    ...BUTTON_HANDLERS,
  );
  let element: HTMLElement | undefined;
  const disabled = () => props.disabled ?? false;
  const hover = createHoverIntent({
    enabled: () => Boolean(props.openOnHover) && !disabled(),
    delay: () => props.delay ?? OPEN_DELAY,
    closeDelay: () => props.closeDelay ?? 0,
    isOpen: popup.isOpen,
    closable: () => popup.reason() === "trigger-hover",
    reference: () => element,
    floating: () => store.positioner(),
    onOpen: (event) => {
      activate();
      popover.openType.current = interactionType(event);
      popover.hoverOpenedAt.current = performance.now();
      popup.open(element, eventDetails("trigger-hover", event, element));
    },
    onClose: (event) => popup.close(eventDetails("trigger-hover", event)),
  });
  const activate = () => {
    popover.setOpenOnHover(Boolean(props.openOnHover));
    popover.hover.current = hover;
  };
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
      return popup.openedBy(element);
    },
  };
  return renderPart("button", rest, {
    state,
    attributes: {
      "data-popup-open": (s) => s.open,
      "data-pressed": (s) => s.open && popup.reason() === "trigger-press",
      "data-disabled": (s) => s.disabled,
    },
    props: {
      ...button,
      ref: (el: HTMLElement) => {
        element = el;
        popup.register(el);
      },
      // Works before hydration: the browser toggles the popover itself.
      commandfor: store.id,
      command: "toggle-popover",
      "aria-haspopup": "dialog",
      get "aria-expanded"() {
        return popup.openedBy(element) ? "true" : "false";
      },
      get "aria-controls"() {
        return popup.openedBy(element) ? store.popup()?.id : undefined;
      },
      ...hover.reference,
      onClick: (event: MouseEvent) => {
        event.preventDefault();
        button.onClick(event);
        if (disabled()) return;
        hover.cancel();
        if (popup.openedBy(element)) {
          const patient =
            performance.now() - popover.hoverOpenedAt.current > PATIENT_CLICK;
          if (popup.reason() !== "trigger-hover" || patient)
            popup.close(eventDetails("trigger-press", event, element));
          return;
        }
        activate();
        popover.openType.current = interactionType(event);
        popup.open(element, eventDetails("trigger-press", event, element));
      },
    },
  });
}

export namespace Trigger {
  export type Props = TriggerProps;
  export type State = TriggerState;
}

// Portal, Backdrop, Positioner

export function Portal(props: PortalProps) {
  return <AnchoredPortal {...props} />;
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = Record<string, never>;
}

export type BackdropProps = Div & BaseProps<PopupState>;

export function Backdrop(props: BackdropProps) {
  return renderBackdrop(usePopover("Backdrop").popup, props);
}

export namespace Backdrop {
  export type Props = BackdropProps;
  export type State = PopupState;
}

export type PositionerProps = AnchoredPositionerProps;

export function Positioner(props: PositionerProps) {
  const popover = usePopover("Positioner");
  return renderPositioner(popover.popup, props, "bottom", {
    onPointerEnter: (event: PointerEvent) => {
      if (popover.openOnHover())
        popover.hover.current?.floating.onPointerEnter(event);
    },
    onPointerLeave: (event: PointerEvent) => {
      if (popover.openOnHover())
        popover.hover.current?.floating.onPointerLeave(event);
    },
  });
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
    () =>
      popup.transition.status() === "starting" &&
      popup.reason() !== "trigger-hover",
    (opened) => {
      if (!opened) return;
      requestAnimationFrame(() => {
        const element = store.popup();
        if (!element) return;
        const type = popover.openType.current;
        const target =
          props.initialFocus === undefined && type === "touch"
            ? element
            : resolveFocus(props.initialFocus, type);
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
      if (store.positioner()?.contains(next) || popup.active()?.contains(next))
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
  return renderArrow(usePopover("Arrow").popup, props);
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
  return renderPart("h2", props, {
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
  return renderPart("p", props, {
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
  return renderPart("button", rest, {
    state: {},
    props: {
      ...button,
      onClick: (event: MouseEvent) => {
        button.onClick(event);
        if (!disabled())
          popover.popup.close(eventDetails("close-press", event));
      },
    },
  });
}

export namespace Close {
  export type Props = CloseProps;
  export type State = Record<string, never>;
}
