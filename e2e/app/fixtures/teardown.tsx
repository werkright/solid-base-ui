import { Show, createSignal } from "solid-js";
import { AlertDialog } from "../../../src/alert-dialog";
import { Dialog } from "../../../src/dialog";
import { Menu } from "../../../src/menu";
import { Tooltip } from "../../../src/tooltip";

function FilterMenu(props: { prefix: string }) {
  return (
    <Menu.FilterProvider>
      <Menu.Root>
        <Menu.Trigger id={`${props.prefix}-trigger`}>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={4}>
            <Menu.Popup class="popup">
              <Menu.Input id={`${props.prefix}-input`} aria-label="Filter" />
              <Menu.List>
                <Menu.Item class="item">Save</Menu.Item>
                <Menu.Item class="item">Save as</Menu.Item>
                <Menu.Item class="item">Rename</Menu.Item>
              </Menu.List>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menu.FilterProvider>
  );
}

/** Parts that are swapped out, disabled or closed from outside while they are in use. */
export default function TeardownFixture() {
  const [variant, setVariant] = createSignal("a");
  const [tipDisabled, setTipDisabled] = createSignal(false);
  const [tipOpen, setTipOpen] = createSignal(false);
  const [editing, setEditing] = createSignal(false);
  const [confirming, setConfirming] = createSignal(false);
  return (
    <>
      <button
        id="swap"
        onClick={() => setVariant((value) => (value === "a" ? "b" : "a"))}
      >
        Swap
      </button>
      <Show when={variant() === "a"} fallback={<FilterMenu prefix="b" />}>
        <FilterMenu prefix="a" />
      </Show>

      <Tooltip.Root
        disabled={tipDisabled()}
        open={tipOpen()}
        onOpenChange={setTipOpen}
      >
        <Tooltip.Trigger
          id="tip-trigger"
          delay={0}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key === "d") setTipDisabled((value) => !value);
          }}
        >
          Press d to disable
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup id="tip" class="popup">
              Tip
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>

      <Dialog.Root
        open={editing()}
        onOpenChange={(open) => {
          if (!open) setConfirming(true);
          else setEditing(true);
        }}
      >
        <Dialog.Trigger id="edit-trigger">Edit</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Popup id="edit-popup" class="dialog-popup">
            <Dialog.Title>Edit</Dialog.Title>
            <Dialog.Close id="edit-close">Close</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
        <AlertDialog.Root open={confirming()} onOpenChange={setConfirming}>
          <AlertDialog.Portal>
            <AlertDialog.Popup id="confirm-popup" class="dialog-popup">
              <AlertDialog.Title>Discard?</AlertDialog.Title>
              <button
                id="discard"
                onClick={() => {
                  setConfirming(false);
                  setEditing(false);
                }}
              >
                Discard
              </button>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </Dialog.Root>
    </>
  );
}
