import type { JSX } from "@solidjs/web";
import { createContext, omit, onCleanup, useContext } from "solid-js";
import {
  Portal as AnchoredPortal,
  createAnchoredPopup,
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
  type PortalProps,
  type ViewportState,
  renderPart,
} from "../internals/anchored-popup";
import {
  createDismiss,
  createHoverIntent,
  focusVisible,
} from "../internals/hover-intent";
import { type OpenChangeReason, type PopupState } from "../internals/popup";
import { type BaseProps } from "../internals/render";
import { eventDetails } from "../internals/state";

const OPEN_DELAY = 600;
const CLOSE_DELAY = 300;

type PreviewCardContext = {
  popup: AnchoredPopup;
  hover: { current: ReturnType<typeof createHoverIntent> | null };
};

const PreviewCardContext = createContext<PreviewCardContext | null>(null);

function usePreviewCard(part: string): PreviewCardContext {
  const card = useContext(PreviewCardContext);
  if (!card)
    throw new Error(
      `Base UI: <PreviewCard.${part}> must be placed within <PreviewCard.Root>.`,
    );
  return card;
}

// Root

export type RootProps = AnchoredRootProps & { handle?: unknown };

export function Root(props: RootProps) {
  const popup = createAnchoredPopup(props, {
    // Hover opened, so no CloseWatcher that would share an open menu's Escape.
    dismissible: () => false,
    returnsFocus: () => false,
    instant: (open, reason) => {
      if (open) return reason === "trigger-focus" ? "focus" : undefined;
      return reason === "trigger-press" || reason === "escape-key"
        ? "dismiss"
        : undefined;
    },
  });
  createDismiss({
    active: () => popup.store.open(),
    inside: (target) =>
      Boolean(
        popup.store.positioner()?.contains(target) ||
        popup.active()?.contains(target),
      ),
    onDismiss: (reason, event) => popup.close(eventDetails(reason, event)),
  });
  const card: PreviewCardContext = { popup, hover: { current: null } };
  return <PreviewCardContext value={card}>{props.children}</PreviewCardContext>;
}

export namespace Root {
  export type Props = RootProps;
  export type State = Record<string, never>;
  export type ChangeEventDetails = AnchoredChangeEventDetails;
  export type ChangeEventReason = OpenChangeReason;
  export type Actions = PopupActions;
}

// Trigger

export type TriggerState = { open: boolean };
export type TriggerProps = Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  "class" | "style"
> &
  BaseProps<TriggerState> & {
    delay?: number;
    closeDelay?: number;
    handle?: unknown;
    payload?: unknown;
  };

export function Trigger(props: TriggerProps) {
  const card = usePreviewCard("Trigger");
  const popup = card.popup;
  const rest = omit(props, "delay", "closeDelay", "handle", "payload");
  let element: HTMLElement | undefined;
  let focusTimer = 0;
  onCleanup(() => clearTimeout(focusTimer));
  const delay = () => props.delay ?? OPEN_DELAY;
  const hover = createHoverIntent({
    enabled: () => true,
    delay,
    closeDelay: () => props.closeDelay ?? CLOSE_DELAY,
    isOpen: popup.isOpen,
    reference: () => element,
    floating: () => popup.store.positioner(),
    onOpen: (event) => {
      card.hover.current = hover;
      popup.open(element, eventDetails("trigger-hover", event, element));
    },
    onClose: (event) => popup.close(eventDetails("trigger-hover", event)),
  });
  const state: TriggerState = {
    get open() {
      return popup.openedBy(element);
    },
  };
  return renderPart("a", rest, {
    state,
    attributes: { "data-popup-open": (s) => s.open },
    props: {
      ref: (el: HTMLElement) => {
        element = el;
        popup.register(el);
      },
      ...hover.reference,
      onFocus: (event: FocusEvent) => {
        clearTimeout(focusTimer);
        if (!element || popup.isClosing() || !focusVisible(element)) return;
        focusTimer = window.setTimeout(() => {
          card.hover.current = hover;
          popup.open(element, eventDetails("trigger-focus", event, element));
        }, delay());
      },
      onBlur: (event: FocusEvent) => {
        clearTimeout(focusTimer);
        const next = event.relatedTarget;
        if (next instanceof Node && popup.store.positioner()?.contains(next))
          return;
        if (popup.openedBy(element) && popup.reason() === "trigger-focus")
          popup.close(eventDetails("trigger-focus", event));
      },
    },
  });
}

export namespace Trigger {
  export type Props = TriggerProps;
  export type State = TriggerState;
}

// Portal, Backdrop, Positioner, Popup, Arrow, Viewport

export function Portal(props: PortalProps) {
  return <AnchoredPortal {...props} />;
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = Record<string, never>;
}

export type BackdropProps = Div & BaseProps<PopupState>;

export function Backdrop(props: BackdropProps) {
  return renderBackdrop(usePreviewCard("Backdrop").popup, props);
}

export namespace Backdrop {
  export type Props = BackdropProps;
  export type State = PopupState;
}

export type PositionerProps = AnchoredPositionerProps;

export function Positioner(props: PositionerProps) {
  const card = usePreviewCard("Positioner");
  return renderPositioner(card.popup, props, "bottom", {
    onPointerEnter: (event: PointerEvent) =>
      card.hover.current?.floating.onPointerEnter(event),
    onPointerLeave: (event: PointerEvent) =>
      card.hover.current?.floating.onPointerLeave(event),
  });
}

export namespace Positioner {
  export type Props = PositionerProps;
  export type State = AnchoredPositionerState;
}

export type PopupProps = Div & BaseProps<AnchoredPopupState>;

export function Popup(props: PopupProps) {
  return renderPopup(usePreviewCard("Popup").popup, props);
}

export namespace Popup {
  export type Props = PopupProps;
  export type State = AnchoredPopupState;
}

export function Arrow(props: Div & BaseProps<ArrowState>) {
  return renderArrow(usePreviewCard("Arrow").popup, props);
}

export namespace Arrow {
  export type Props = Div & BaseProps<ArrowState>;
  export type State = ArrowState;
}

export function Viewport(props: Div & BaseProps<ViewportState>) {
  return renderViewport(usePreviewCard("Viewport").popup, props);
}

export namespace Viewport {
  export type Props = Div & BaseProps<ViewportState>;
  export type State = ViewportState;
}
