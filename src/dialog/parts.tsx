import type { JSX } from "@solidjs/web";
import { Show, merge, omit } from "solid-js";
import {
  DialogContext,
  DialogHandle,
  backdropAttributes,
  backdropState,
  createDialogStore,
  keepChildren,
  popupAttributes,
  popupProps,
  popupState,
  renderClose,
  renderPortal,
  renderTrigger,
  rootChildren,
  useDialogStore,
  useLabelId,
  type BackdropState,
  type CloseProps,
  type CloseState,
  type DialogActions,
  type DialogChangeDetails,
  type FocusOptions,
  type Modal,
  type PayloadChildren,
  type PopupState,
  type PortalProps,
  type RefObject,
  type TriggerProps,
  type TriggerState,
} from "../internals/dialog";
import { BUTTON_HANDLERS } from "../internals/button";
import { renderElement, type BaseProps } from "../internals/render";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Empty = Record<string, never>;

export type RootProps<Payload = unknown> = {
  open?: boolean;
  defaultOpen?: boolean;
  modal?: Modal;
  onOpenChange?: (
    open: boolean,
    details: DialogChangeDetails<Root.ChangeEventReason>,
  ) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  disablePointerDismissal?: boolean;
  actionsRef?: RefObject<DialogActions>;
  handle?: DialogHandle<Payload>;
  triggerId?: string | null;
  defaultTriggerId?: string | null;
  children?: PayloadChildren<Payload>;
};

export function Root<Payload = unknown>(props: RootProps<Payload>) {
  const store = createDialogStore<Payload>("dialog", props);
  return (
    <DialogContext value={store}>
      {rootChildren(store, props.children)}
    </DialogContext>
  );
}

export namespace Root {
  export type Props<Payload = unknown> = RootProps<Payload>;
  export type State = Empty;
  export type Actions = DialogActions;
  export type ChangeEventReason =
    | "trigger-press"
    | "outside-press"
    | "escape-key"
    | "close-press"
    | "focus-out"
    | "imperative-action"
    | "none";
  export type ChangeEventDetails = DialogChangeDetails<ChangeEventReason>;
}

export function Trigger<Payload = unknown>(props: TriggerProps<Payload>) {
  const rest = omit(
    props,
    "disabled",
    "nativeButton",
    "handle",
    "payload",
    "id",
    ...BUTTON_HANDLERS,
  );
  return renderTrigger(props, rest, "Dialog.Trigger");
}

export namespace Trigger {
  export type Props<Payload = unknown> = TriggerProps<Payload>;
  export type State = TriggerState;
}

export function Portal(props: PortalProps) {
  return renderPortal(props, omit(props, "keepMounted"), "Dialog.Portal");
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = Empty;
}

export type BackdropProps = Div &
  BaseProps<BackdropState> & { forceRender?: boolean };

export function Backdrop(props: BackdropProps) {
  const store = useDialogStore("Dialog.Backdrop");
  const rest = omit(props, "forceRender");
  return (
    <Show when={props.forceRender || !store.nested}>
      {renderElement("div", keepChildren(rest), {
        state: backdropState(store),
        attributes: backdropAttributes,
        props: {
          role: "presentation",
          ref: store.setBackdrop,
          style: { "user-select": "none", "-webkit-user-select": "none" },
        },
      })}
    </Show>
  );
}

export namespace Backdrop {
  export type Props = BackdropProps;
  export type State = BackdropState;
}

export type ViewportProps = Div & BaseProps<PopupState>;

export function Viewport(props: ViewportProps) {
  const store = useDialogStore("Dialog.Viewport");
  return renderElement("div", keepChildren(props), {
    state: popupState(store),
    attributes: popupAttributes,
    props: {
      role: "presentation",
      ref: store.setViewport,
      get style() {
        return { "pointer-events": store.open() ? undefined : "none" };
      },
    },
  });
}

export namespace Viewport {
  export type Props = ViewportProps;
  export type State = PopupState;
}

export type PopupProps = Div & BaseProps<PopupState> & FocusOptions;

export function Popup(props: PopupProps) {
  const store = useDialogStore("Dialog.Popup");
  const rest = omit(props, "initialFocus", "finalFocus");
  return renderElement("div", keepChildren(rest), {
    state: popupState(store),
    attributes: popupAttributes,
    props: merge(popupProps(store, props), {
      get style() {
        return { "--nested-dialogs": String(store.nestedDialogCount()) };
      },
    }),
  });
}

export namespace Popup {
  export type Props = PopupProps;
  export type State = PopupState;
}

export type TitleProps = Omit<
  JSX.HTMLAttributes<HTMLHeadingElement>,
  "class" | "style"
> &
  BaseProps<Empty>;

export function Title(props: TitleProps) {
  const store = useDialogStore("Dialog.Title");
  const id = useLabelId(props, store.setTitleId, "dialog-title");
  return renderElement("h2", keepChildren(omit(props, "id")), {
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
  export type State = Empty;
}

export type DescriptionProps = Omit<
  JSX.HTMLAttributes<HTMLParagraphElement>,
  "class" | "style"
> &
  BaseProps<Empty>;

export function Description(props: DescriptionProps) {
  const store = useDialogStore("Dialog.Description");
  const id = useLabelId(props, store.setDescriptionId, "dialog-description");
  return renderElement("p", keepChildren(omit(props, "id")), {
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
  export type State = Empty;
}

export function Close(props: CloseProps) {
  return renderClose(
    props,
    omit(props, "disabled", "nativeButton", ...BUTTON_HANDLERS),
    "Dialog.Close",
  );
}

export namespace Close {
  export type Props = CloseProps;
  export type State = CloseState;
}

export { DialogHandle as Handle };

export function createHandle<Payload = unknown>() {
  return new DialogHandle<Payload>();
}
