import {
  DialogContext,
  DialogHandle,
  createDialogStore,
  rootChildren,
  type DialogActions,
  type DialogChangeDetails,
  type PayloadChildren,
  type RefObject,
} from "../internals/dialog";

export {
  Backdrop,
  Close,
  Description,
  Popup,
  Portal,
  Title,
  Trigger,
  Viewport,
} from "../dialog/parts";

export type RootProps<Payload = unknown> = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (
    open: boolean,
    details: DialogChangeDetails<Root.ChangeEventReason>,
  ) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  actionsRef?: RefObject<DialogActions>;
  handle?: AlertDialogHandle<Payload>;
  triggerId?: string | null;
  defaultTriggerId?: string | null;
  children?: PayloadChildren<Payload>;
};

/** Always modal, and only Esc or a Close part dismisses it. */
export function Root<Payload = unknown>(props: RootProps<Payload>) {
  const store = createDialogStore<Payload>("alert-dialog", props);
  return (
    <DialogContext value={store}>
      {rootChildren(store, props.children)}
    </DialogContext>
  );
}

export namespace Root {
  export type Props<Payload = unknown> = RootProps<Payload>;
  export type State = Record<string, never>;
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

export class AlertDialogHandle<
  Payload = unknown,
> extends DialogHandle<Payload> {
  declare private readonly alertDialogBrand: never;
}

export { AlertDialogHandle as Handle };

export function createHandle<Payload = unknown>() {
  return new AlertDialogHandle<Payload>();
}
