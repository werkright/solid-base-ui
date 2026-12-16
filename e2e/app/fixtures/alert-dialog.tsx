import { createSignal } from "solid-js";
import { AlertDialog } from "../../../src/alert-dialog";

export default function AlertDialogFixture() {
  const [reason, setReason] = createSignal("none");
  return (
    <>
      <p id="reason">{reason()}</p>
      <AlertDialog.Root
        onOpenChange={(_, details) => setReason(details.reason)}
      >
        <AlertDialog.Trigger id="trigger">Delete</AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop id="backdrop" class="dialog-backdrop" />
          <AlertDialog.Popup id="popup" class="dialog-popup">
            <AlertDialog.Title>Are you sure?</AlertDialog.Title>
            <AlertDialog.Description>
              This cannot be undone.
            </AlertDialog.Description>
            <AlertDialog.Close id="cancel">Cancel</AlertDialog.Close>
            <AlertDialog.Close id="confirm">Delete</AlertDialog.Close>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
