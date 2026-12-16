import type { JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  onCleanup,
  useContext,
} from "solid-js";
import {
  PopupHandle,
  createAnchoredPopup,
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
  type ViewportState,
} from "../internals/anchored-popup";
import {
  createDismiss,
  createHoverIntent,
  focusVisible,
} from "../internals/hover-intent";
import {
  Portal as PopupPortal,
  type OpenChangeReason,
  type PortalProps,
  type PortalState,
} from "../internals/popup";
import { renderElement, type BaseProps } from "../internals/render";
import { eventDetails, useId } from "../internals/state";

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

// Handle

/** Connects detached `PreviewCard.Trigger` parts with a `PreviewCard.Root` and controls it imperatively. */
export class Handle<Payload = unknown> extends PopupHandle<
  PreviewCardContext,
  Payload
> {}

export function createHandle<Payload = unknown>(): Handle<Payload> {
  return new Handle<Payload>();
}

// Root

export type RootProps<Payload = unknown> = AnchoredRootProps<Payload> & {
  handle?: Handle<Payload>;
};

export function Root<Payload = unknown>(props: RootProps<Payload>) {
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
        popup.triggers.contains(target),
      ),
    onDismiss: (reason, event) => popup.close(eventDetails(reason, event)),
  });
  const card: PreviewCardContext = { popup, hover: { current: null } };
  createEffect(
    () => props.handle,
    (handle) =>
      handle?.attach(card, {
        open: (id) => popup.openTrigger(id),
        close: () => popup.close(eventDetails("imperative-action")),
        isOpen: () => popup.store.open(),
      }),
  );
  return (
    <PreviewCardContext value={card}>
      {withPayload(props.children, popup.payload)}
    </PreviewCardContext>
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

export type TriggerState = { open: boolean };
export type TriggerProps<Payload = unknown> = Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  "class" | "style"
> &
  BaseProps<TriggerState> & {
    delay?: number;
    closeDelay?: number;
    handle?: Handle<Payload>;
    payload?: Payload;
  };

export function Trigger<Payload = unknown>(props: TriggerProps<Payload>) {
  const context = useContext(PreviewCardContext);
  if (!context && !("handle" in props))
    throw new Error(
      "Base UI: <PreviewCard.Trigger> must be placed within <PreviewCard.Root> or get a handle.",
    );
  const target = useHandleTarget(() => props.handle, context);
  const rest = omit(props, "delay", "closeDelay", "handle", "payload", "id");
  const fallbackId = useId("preview-card-trigger");
  const id = () => props.id || fallbackId;
  const [element, setElement] = createSignal<HTMLElement>();
  let node: HTMLElement | undefined;
  useTriggerRegistration(
    () => target()?.popup.triggers,
    id,
    element,
    () => props.payload,
  );
  let focusTimer = 0;
  onCleanup(() => clearTimeout(focusTimer));
  const delay = () => props.delay ?? OPEN_DELAY;
  const openedHere = () => target()?.popup.openedBy(node) ?? false;
  const open = (reason: OpenChangeReason, event: Event) => {
    const card = target();
    if (!card || !node) return;
    card.hover.current = hover;
    card.popup.open(id(), node, eventDetails(reason, event, node));
  };
  const hover = createHoverIntent({
    enabled: () => true,
    delay,
    closeDelay: () => props.closeDelay ?? CLOSE_DELAY,
    isOpen: openedHere,
    reference: () => node,
    floating: () => target()?.popup.store.positioner(),
    onOpen: (event) => open("trigger-hover", event),
    onClose: (event) => {
      if (openedHere())
        target()?.popup.close(eventDetails("trigger-hover", event));
    },
  });
  const state: TriggerState = {
    get open() {
      return openedHere();
    },
  };
  const own = merge(hover.reference, {
    get id() {
      return id();
    },
    ref: (el: HTMLElement) => {
      node = el;
      setElement(el);
    },
    onFocus: (event: FocusEvent) => {
      clearTimeout(focusTimer);
      const card = target();
      if (!node || !card || card.popup.isClosing() || !focusVisible(node))
        return;
      focusTimer = window.setTimeout(
        () => open("trigger-focus", event),
        delay(),
      );
    },
    onBlur: (event: FocusEvent) => {
      clearTimeout(focusTimer);
      const card = target();
      const next = event.relatedTarget;
      if (
        !card ||
        (next instanceof Node && card.popup.store.positioner()?.contains(next))
      )
        return;
      if (openedHere() && card.popup.reason() === "trigger-focus")
        card.popup.close(eventDetails("trigger-focus", event));
    },
  });
  return renderElement("a", rest, {
    state,
    attributes: { "data-popup-open": (s) => s.open },
    props: own,
  });
}

export namespace Trigger {
  export type Props<Payload = unknown> = TriggerProps<Payload>;
  export type State = TriggerState;
}

// Portal, Backdrop, Positioner, Popup, Arrow, Viewport

export function Portal(props: Portal.Props) {
  return <PopupPortal {...props} />;
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = PortalState;
}

export type BackdropProps = Div & BaseProps<BackdropState>;

export function Backdrop(props: BackdropProps) {
  return renderBackdrop(usePreviewCard("Backdrop").popup, props);
}

export namespace Backdrop {
  export type Props = BackdropProps;
  export type State = BackdropState;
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
  const store = usePreviewCard("Arrow").popup.store;
  return renderArrow(store, props, arrowState(store));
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
