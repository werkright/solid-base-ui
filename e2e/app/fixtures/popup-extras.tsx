import { createSignal } from "solid-js";
import { ContextMenu } from "../../../src/context-menu";
import { Menu } from "../../../src/menu";
import { Popover } from "../../../src/popover";
import { PreviewCard } from "../../../src/preview-card";
import { Tooltip } from "../../../src/tooltip";

const popoverHandle = Popover.createHandle<{ title: string }>();
const tooltipHandle = Tooltip.createHandle<string>();
const cardHandle = PreviewCard.createHandle<string>();

export default function PopupExtrasFixture() {
  const [log, setLog] = createSignal("none");
  const [highlights, setHighlights] = createSignal<string[]>([]);
  const [picked, setPicked] = createSignal("none");
  const menuActions: { current: Menu.Root.Actions | null } = { current: null };
  return (
    <>
      <p id="log">{log()}</p>
      <p id="highlights">{highlights().join(",")}</p>
      <p id="picked">{picked()}</p>

      <div style={{ display: "flex", gap: "120px" }}>
        <Popover.Trigger
          id="pop-a"
          handle={popoverHandle}
          payload={{ title: "Alpha" }}
        >
          Pop A
        </Popover.Trigger>
        <Popover.Trigger
          id="pop-b"
          handle={popoverHandle}
          payload={{ title: "Beta, a much longer title that widens the popup" }}
        >
          Pop B
        </Popover.Trigger>
      </div>
      <button id="pop-open-b" onClick={() => popoverHandle.open("pop-b")}>
        open B
      </button>
      <button id="pop-close" onClick={() => popoverHandle.close()}>
        close
      </button>
      <Popover.Root
        handle={popoverHandle}
        onOpenChange={(open, details) =>
          setLog(`popover:${open}:${details.reason}`)
        }
      >
        {(arg) => (
          <Popover.Portal>
            <Popover.Positioner sideOffset={4} align="start">
              <Popover.Popup id="pop" class="popup">
                <Popover.Viewport id="pop-viewport">
                  <p id="pop-title">{arg.payload?.title ?? "none"}</p>
                </Popover.Viewport>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        )}
      </Popover.Root>

      <section id="page-content">Page content</section>
      <Popover.Root modal>
        <Popover.Trigger id="modal-trigger">Modal</Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner>
            <Popover.Popup id="modal" class="popup">
              <Tooltip.Root>
                <Tooltip.Trigger id="nested-tip-trigger" delay={0}>
                  Tip
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Positioner>
                    <Tooltip.Popup id="nested-tip" class="popup">
                      Nested tip
                    </Tooltip.Popup>
                  </Tooltip.Positioner>
                </Tooltip.Portal>
              </Tooltip.Root>
              <Menu.Root>
                <Menu.Trigger id="nested-menu-trigger">Menu</Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup id="nested-menu" class="popup">
                      <Menu.Item
                        id="nested-item"
                        class="item"
                        onClick={() => setPicked("nested")}
                      >
                        Nested item
                      </Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
              <Popover.Close id="modal-close">Close</Popover.Close>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      <div style={{ display: "flex", gap: "80px", "margin-top": "40px" }}>
        <Tooltip.Trigger
          id="tip-a"
          handle={tooltipHandle}
          payload="Tip A"
          delay={0}
        >
          Tip A
        </Tooltip.Trigger>
        <Tooltip.Trigger
          id="tip-b"
          handle={tooltipHandle}
          payload="Tip B"
          delay={0}
        >
          Tip B
        </Tooltip.Trigger>
      </div>
      <button id="tip-open-b" onClick={() => tooltipHandle.open("tip-b")}>
        open tip B
      </button>
      <Tooltip.Root handle={tooltipHandle}>
        {(arg) => (
          <Tooltip.Portal>
            <Tooltip.Positioner>
              <Tooltip.Popup id="tip" class="popup">
                {arg.payload ?? "none"}
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        )}
      </Tooltip.Root>

      <Tooltip.Root trackCursorAxis="x">
        <Tooltip.Trigger
          id="track-trigger"
          delay={0}
          style={{ width: "400px", "margin-top": "60px" }}
        >
          Track the cursor
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner id="track-positioner">
            <Tooltip.Popup id="track" class="popup">
              Following
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>

      <div style={{ display: "flex", gap: "80px", "margin-top": "20px" }}>
        <PreviewCard.Trigger
          id="card-a"
          handle={cardHandle}
          payload="Card A"
          href="#a"
          delay={0}
        >
          Card A
        </PreviewCard.Trigger>
        <PreviewCard.Trigger
          id="card-b"
          handle={cardHandle}
          payload="Card B"
          href="#b"
          delay={0}
        >
          Card B
        </PreviewCard.Trigger>
      </div>
      <button id="card-open-a" onClick={() => cardHandle.open("card-a")}>
        open card A
      </button>
      <PreviewCard.Root handle={cardHandle}>
        {(arg) => (
          <PreviewCard.Portal>
            <PreviewCard.Positioner>
              <PreviewCard.Popup id="card" class="popup">
                {arg.payload ?? "none"}
              </PreviewCard.Popup>
            </PreviewCard.Positioner>
          </PreviewCard.Portal>
        )}
      </PreviewCard.Root>

      <Menu.Root
        actionsRef={menuActions}
        onItemHighlighted={(item, details) =>
          setHighlights((list) => [
            ...list,
            `${item?.id ?? "none"}:${details.reason}:${details.label ?? ""}`,
          ])
        }
        onOpenChange={(open, details) => {
          setLog(`menu:${open}:${details.reason}`);
          if (!open) details.preventUnmountOnClose();
        }}
      >
        <Menu.Trigger id="menu-trigger" style={{ "margin-top": "20px" }}>
          Menu
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner id="menu-positioner">
            <Menu.Popup id="menu" class="popup">
              <Menu.Item id="item-1" class="item" label="First">
                One
              </Menu.Item>
              <Menu.Item id="item-2" class="item">
                Two
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <button id="menu-unmount" onClick={() => menuActions.current?.unmount()}>
        unmount
      </button>

      <ContextMenu.Root>
        <ContextMenu.Trigger
          id="area"
          style={{ width: "300px", height: "80px", border: "1px dashed" }}
        >
          Right click here
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner>
            <ContextMenu.Popup class="popup" id="cm">
              <ContextMenu.Item
                id="cm-copy"
                class="item"
                onClick={() => setPicked("copy")}
              >
                Copy
              </ContextMenu.Item>
              <ContextMenu.Item
                id="cm-paste"
                class="item"
                onClick={() => setPicked("paste")}
              >
                Paste
              </ContextMenu.Item>
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
    </>
  );
}
