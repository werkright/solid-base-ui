import { createSignal } from "solid-js";
import { ContextMenu } from "../../../src/context-menu";

export default function ContextMenuFixture() {
  const [picked, setPicked] = createSignal("none");
  return (
    <>
      <p id="picked">{picked()}</p>
      <ContextMenu.Root>
        <ContextMenu.Trigger
          id="area"
          style={{ width: "300px", height: "200px", border: "1px dashed" }}
        >
          Right click here
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner>
            <ContextMenu.Popup class="popup" id="cm">
              <ContextMenu.Item class="item" onClick={() => setPicked("back")}>
                Back
              </ContextMenu.Item>
              <ContextMenu.Item class="item" onClick={() => setPicked("reload")}>
                Reload
              </ContextMenu.Item>
              <ContextMenu.SubmenuRoot>
                <ContextMenu.SubmenuTrigger class="item" id="cm-sub">
                  More
                </ContextMenu.SubmenuTrigger>
                <ContextMenu.Portal>
                  <ContextMenu.Positioner>
                    <ContextMenu.Popup class="popup" id="cm-submenu">
                      <ContextMenu.Item class="item">Save</ContextMenu.Item>
                    </ContextMenu.Popup>
                  </ContextMenu.Positioner>
                </ContextMenu.Portal>
              </ContextMenu.SubmenuRoot>
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
    </>
  );
}
