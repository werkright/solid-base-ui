import { createSignal } from "solid-js";
import { Popover } from "../../../src/popover";

export default function PopoverFixture() {
  const [log, setLog] = createSignal("none");
  const [open, setOpen] = createSignal(false);
  return (
    <>
      <p id="log">{log()}</p>
      <button id="before">Before</button>
      <Popover.Root
        onOpenChange={(next, details) => setLog(`${next}:${details.reason}`)}
      >
        <Popover.Trigger id="trigger">Open popover</Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner sideOffset={4}>
            <Popover.Popup id="popup" class="popup">
              <Popover.Title id="title">Dimensions</Popover.Title>
              <Popover.Description>Set the size.</Popover.Description>
              <input id="width" value="100%" />
              <input id="height" value="25px" />
              <Popover.Close id="close">Close</Popover.Close>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <Popover.Root modal>
        <Popover.Trigger id="modal-trigger">Modal</Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner>
            <Popover.Popup id="modal" class="popup">
              <button id="modal-first">First</button>
              <Popover.Close id="modal-close">Close</Popover.Close>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <Popover.Root>
        <Popover.Trigger id="hover-trigger" openOnHover delay={100}>
          Hover
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner sideOffset={4}>
            <Popover.Popup id="hover" class="popup">
              Hover card
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <Popover.Root open={open()} onOpenChange={setOpen}>
        <Popover.Trigger id="controlled-trigger">Controlled</Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="right">
            <Popover.Popup id="controlled" class="popup">
              Controlled
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <Popover.Root onOpenChange={(next, details) => next && details.cancel()}>
        <Popover.Trigger id="canceled-trigger">Never opens</Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner>
            <Popover.Popup id="canceled" class="popup">
              Never
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <button id="external" onClick={() => setOpen(!open())}>
        External {open() ? "open" : "closed"}
      </button>
      <button id="after">After</button>
    </>
  );
}
