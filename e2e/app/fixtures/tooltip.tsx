import { createSignal } from "solid-js";
import { Popover } from "../../../src/popover";
import { Tooltip } from "../../../src/tooltip";

function Tip(props: {
  id: string;
  label: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  log?: (text: string) => void;
}) {
  return (
    <Tooltip.Root
      open={props.open}
      onOpenChange={(open, details) => {
        props.log?.(`${open}:${details.reason}`);
        props.onOpenChange?.(open);
      }}
    >
      <Tooltip.Trigger id={`${props.id}-trigger`}>
        {props.label}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6}>
          <Tooltip.Popup id={props.id} class="popup">
            Tip for {props.label}
            <Tooltip.Arrow
              id={`${props.id}-arrow`}
              style={{ width: "8px", height: "8px", background: "#ccc" }}
            />
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export default function TooltipFixture() {
  const [log, setLog] = createSignal("none");
  const [controlled, setControlled] = createSignal(false);
  return (
    <>
      <p id="log">{log()}</p>
      <div style={{ display: "flex", gap: "1rem", "margin-top": "4rem" }}>
        <Tooltip.Provider delay={300} closeDelay={0}>
          <Tip id="one" label="One" log={setLog} />
          <Tip id="two" label="Two" />
          <Tip
            id="three"
            label="Three"
            open={controlled()}
            onOpenChange={setControlled}
          />
        </Tooltip.Provider>
        <button id="toggle" onClick={() => setControlled(!controlled())}>
          Toggle three
        </button>
        <Popover.Root>
          <Popover.Trigger id="popover-trigger">Popover</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={4}>
              <Popover.Popup id="popover" class="popup" initialFocus={false}>
                <Tooltip.Root>
                  <Tooltip.Trigger id="inner-trigger" delay={0}>
                    Inner
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Positioner side="right">
                      <Tooltip.Popup id="inner" class="popup">
                        Inner tip
                      </Tooltip.Popup>
                    </Tooltip.Positioner>
                  </Tooltip.Portal>
                </Tooltip.Root>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </>
  );
}
