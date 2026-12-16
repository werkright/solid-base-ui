import { createSignal } from "solid-js";
import { Dialog } from "../../../src/dialog";
import { Menu } from "../../../src/menu";

const handle = Dialog.createHandle<string>();

export default function DialogFixture() {
  const [reason, setReason] = createSignal("none");
  const [controlled, setControlled] = createSignal(false);
  const [veto, setVeto] = createSignal(false);
  const [complete, setComplete] = createSignal("none");
  const [picked, setPicked] = createSignal("none");
  const [submits, setSubmits] = createSignal(0);
  const [box, setBox] = createSignal<HTMLElement>();
  const [quick, setQuick] = createSignal(false);
  const [quickLog, setQuickLog] = createSignal<string[]>([]);
  return (
    <>
      <p id="reason">{reason()}</p>
      <p id="complete">{complete()}</p>
      <button id="outside">Outside</button>
      <label>
        <input
          id="veto"
          type="checkbox"
          checked={veto()}
          onChange={(event) => setVeto(event.currentTarget.checked)}
        />
        Veto closing
      </label>

      <Dialog.Root
        onOpenChange={(_, details) => setReason(details.reason)}
        onOpenChangeComplete={(open) => setComplete(String(open))}
      >
        <Dialog.Trigger id="trigger">Open dialog</Dialog.Trigger>
        <Dialog.Portal id="portal">
          <Dialog.Backdrop id="backdrop" class="dialog-backdrop" />
          <Dialog.Popup id="popup" class="dialog-popup">
            <Dialog.Title id="title">Edit profile</Dialog.Title>
            <Dialog.Description>Change your name.</Dialog.Description>
            <input id="name" value="Ada" />
            <Dialog.Root>
              <Dialog.Trigger id="nested-trigger">Nested</Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Popup id="nested-popup" class="dialog-popup">
                  <Dialog.Title>Nested</Dialog.Title>
                  <Dialog.Close id="nested-close">Close nested</Dialog.Close>
                </Dialog.Popup>
              </Dialog.Portal>
            </Dialog.Root>
            <Dialog.Close id="close">Close</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root
        open={controlled()}
        onOpenChange={(open, details) => {
          setReason(details.reason);
          if (!open && veto()) details.cancel();
          else setControlled(open);
        }}
      >
        <Dialog.Trigger id="controlled-trigger">Controlled</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Popup id="controlled-popup" class="dialog-popup">
            <Dialog.Title>Controlled</Dialog.Title>
            <Dialog.Close id="controlled-close">Close</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root
        modal={false}
        onOpenChange={(_, details) => setReason(details.reason)}
      >
        <Dialog.Trigger id="nm-trigger">Non modal</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Popup id="nm-popup" class="dialog-popup">
            <Dialog.Title>Non modal</Dialog.Title>
            <button id="nm-button">Inside</button>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Trigger id="h1" handle={handle} payload="one">
        Handle one
      </Dialog.Trigger>
      <Dialog.Trigger id="h2" handle={handle} payload="two">
        Handle two
      </Dialog.Trigger>
      <Dialog.Root handle={handle}>
        {(context) => (
          <Dialog.Portal>
            <Dialog.Popup id="handle-popup" class="dialog-popup">
              <Dialog.Title>Payload</Dialog.Title>
              <p id="payload">{context.payload}</p>
              <Dialog.Close>Close</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        )}
      </Dialog.Root>
      <p id="picked">{picked()}</p>
      <p id="submits">{submits()}</p>
      <p id="quick-log">{quickLog().join(",")}</p>

      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmits((count) => count + 1);
        }}
      >
        <Dialog.Root>
          <Dialog.Trigger id="form-trigger">Form dialog</Dialog.Trigger>
          <Dialog.Portal id="form-portal">
            <Dialog.Popup id="form-popup" class="dialog-popup">
              <Dialog.Title>Edit</Dialog.Title>
              <input id="form-name" name="name" value="Ada" />
              <Menu.Root>
                <Menu.Trigger id="menu-trigger">Actions</Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner sideOffset={4} align="start">
                    <Menu.Popup id="menu" class="popup">
                      <Menu.Item
                        id="menu-copy"
                        onClick={() => setPicked("copy")}
                      >
                        Copy
                      </Menu.Item>
                      <Menu.Item onClick={() => setPicked("move")}>
                        Move
                      </Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
              <button id="save" type="submit">
                Save changes
              </button>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </form>

      <div id="container" ref={setBox} />
      <Dialog.Root>
        <Dialog.Trigger id="km-trigger">Kept mounted</Dialog.Trigger>
        <Dialog.Portal id="km-portal" keepMounted container={box()}>
          <Dialog.Popup id="km-popup" class="dialog-popup">
            <Dialog.Title>Kept</Dialog.Title>
            <Dialog.Close id="km-close">Close</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root
        open={quick()}
        onOpenChange={(open) => setQuick(open)}
        onOpenChangeComplete={(open) =>
          setQuickLog((log) => [...log, String(open)])
        }
      >
        <button
          id="quick-toggle"
          type="button"
          onClick={() => {
            setQuick(true);
            requestAnimationFrame(() => setQuick(false));
          }}
        >
          Open and close
        </button>
        <Dialog.Portal id="quick-portal">
          <Dialog.Popup id="quick-popup" class="dialog-popup">
            <Dialog.Title>Quick</Dialog.Title>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <div style={{ height: "200vh" }} />
    </>
  );
}
