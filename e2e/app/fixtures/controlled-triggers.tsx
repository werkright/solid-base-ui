import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { AlertDialog } from "../../../src/alert-dialog";
import { Dialog } from "../../../src/dialog";
import { Popover } from "../../../src/popover";
import { PreviewCard } from "../../../src/preview-card";
import { Tooltip } from "../../../src/tooltip";

const dialogHandle = Dialog.createHandle<number>();
const alertHandle = AlertDialog.createHandle<number>();
const popoverHandle = Popover.createHandle();
const cardHandle = PreviewCard.createHandle();
const tooltipHandle = Tooltip.createHandle<string>();

/** The controlled state of Base UI's "controlled mode with multiple triggers" demos. */
function useControlled(name: string, log: (line: string) => void) {
  const [open, setOpen] = createSignal(false);
  const [triggerId, setTriggerId] = createSignal<string | null>(null);
  return {
    open,
    triggerId,
    onOpenChange: (next: boolean, details: { trigger?: Element }) => {
      log(`${name}:${next}:${details.trigger?.id ?? "none"}`);
      setOpen(next);
      setTriggerId(details.trigger?.id ?? null);
    },
    openProgrammatically: (id: string) => {
      setTriggerId(id);
      setOpen(true);
    },
  };
}

export default function ControlledTriggersFixture() {
  const [log, setLog] = createSignal<string[]>([]);
  const add = (line: string) => setLog((list) => [...list, line]);
  const dialog = useControlled("dialog", add);
  const alert = useControlled("alert", add);
  const popover = useControlled("popover", add);
  const card = useControlled("card", add);
  const tooltip = useControlled("tooltip", add);
  const row: JSX.CSSProperties = {
    display: "flex",
    gap: "40px",
    margin: "8px 0 8px 200px",
  };
  return (
    <>
      <p id="log">{log().join(",")}</p>

      <div style={row}>
        <Dialog.Trigger id="d1" handle={dialogHandle} payload={1}>
          Dialog 1
        </Dialog.Trigger>
        <Dialog.Trigger id="d2" handle={dialogHandle} payload={2}>
          Dialog 2
        </Dialog.Trigger>
        <button id="d-open" onClick={() => dialog.openProgrammatically("d2")}>
          Open dialog 2 programmatically
        </button>
      </div>
      <Dialog.Root
        handle={dialogHandle}
        open={dialog.open()}
        triggerId={dialog.triggerId()}
        onOpenChange={dialog.onOpenChange}
      >
        {(context) => (
          <Dialog.Portal>
            <Dialog.Popup id="d-popup" class="dialog-popup">
              <Dialog.Title id="d-title">Dialog {context.payload}</Dialog.Title>
              <Dialog.Close id="d-close">Close</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        )}
      </Dialog.Root>

      <div style={row}>
        <AlertDialog.Trigger id="a1" handle={alertHandle} payload={1}>
          Alert 1
        </AlertDialog.Trigger>
        <AlertDialog.Trigger id="a2" handle={alertHandle} payload={2}>
          Alert 2
        </AlertDialog.Trigger>
        <button id="a-open" onClick={() => alert.openProgrammatically("a2")}>
          Open alert 2 programmatically
        </button>
      </div>
      <AlertDialog.Root
        handle={alertHandle}
        open={alert.open()}
        triggerId={alert.triggerId()}
        onOpenChange={alert.onOpenChange}
      >
        {(context) => (
          <AlertDialog.Portal>
            <AlertDialog.Popup id="a-popup" class="dialog-popup">
              <AlertDialog.Title id="a-title">
                Alert {context.payload}
              </AlertDialog.Title>
              <AlertDialog.Close id="a-close">Close</AlertDialog.Close>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        )}
      </AlertDialog.Root>

      <div style={row}>
        <Popover.Trigger id="p1" handle={popoverHandle}>
          Popover 1
        </Popover.Trigger>
        <Popover.Trigger id="p2" handle={popoverHandle}>
          Popover 2
        </Popover.Trigger>
        <Popover.Trigger id="p3" handle={popoverHandle}>
          Popover 3
        </Popover.Trigger>
        <button id="p-open" onClick={() => popover.openProgrammatically("p2")}>
          Open popover 2 programmatically
        </button>
      </div>
      <Popover.Root
        handle={popoverHandle}
        open={popover.open()}
        triggerId={popover.triggerId()}
        onOpenChange={popover.onOpenChange}
      >
        <Popover.Portal>
          <Popover.Positioner id="p-positioner" sideOffset={4}>
            <Popover.Popup id="p-popup" class="popup">
              Popover content
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      <div style={row}>
        <PreviewCard.Trigger id="c1" handle={cardHandle} href="#c1" delay={0}>
          Card 1
        </PreviewCard.Trigger>
        <PreviewCard.Trigger id="c2" handle={cardHandle} href="#c2" delay={0}>
          Card 2
        </PreviewCard.Trigger>
      </div>
      <PreviewCard.Root
        handle={cardHandle}
        open={card.open()}
        triggerId={card.triggerId()}
        onOpenChange={card.onOpenChange}
      >
        <PreviewCard.Portal>
          <PreviewCard.Positioner id="c-positioner" sideOffset={4}>
            <PreviewCard.Popup id="c-popup" class="popup">
              Card content
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>

      <Tooltip.Provider>
        <div style={row}>
          <Tooltip.Trigger
            id="t1"
            handle={tooltipHandle}
            payload="Short"
            delay={0}
          >
            Tip 1
          </Tooltip.Trigger>
          <Tooltip.Trigger
            id="t2"
            handle={tooltipHandle}
            payload="A much longer tooltip text than the first one"
            delay={0}
          >
            Tip 2
          </Tooltip.Trigger>
          <button
            id="t-open"
            onClick={() => tooltip.openProgrammatically("t2")}
          >
            Open tip 2 programmatically
          </button>
        </div>
        <Tooltip.Root
          handle={tooltipHandle}
          open={tooltip.open()}
          triggerId={tooltip.triggerId()}
          onOpenChange={tooltip.onOpenChange}
        >
          {(context) => (
            <Tooltip.Portal>
              <Tooltip.Positioner
                id="t-positioner"
                sideOffset={4}
                style={{
                  width: "var(--positioner-width)",
                  height: "var(--positioner-height)",
                }}
              >
                <Tooltip.Popup id="t-popup" class="popup">
                  {context.payload}
                </Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          )}
        </Tooltip.Root>
      </Tooltip.Provider>
    </>
  );
}
