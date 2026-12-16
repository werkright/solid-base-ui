import { createSignal } from "solid-js";
import { ContextMenu } from "../../../src/context-menu";
import { Menu } from "../../../src/menu";

export default function MenuModalFixture() {
  const [clicks, setClicks] = createSignal(0);
  return (
    <>
      <p id="clicks">{clicks()}</p>
      <button
        id="outside"
        type="button"
        style={{ "margin-left": "300px", padding: "20px" }}
        onClick={() => setClicks((count) => count + 1)}
      >
        Outside
      </button>
      <div style={{ display: "flex", gap: "40px" }}>
        <Menu.Root>
          <Menu.Trigger id="modal-trigger">Modal</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner align="start">
              <Menu.Popup id="modal-menu" class="popup">
                <Menu.Item class="item">One</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        <Menu.Root modal={false}>
          <Menu.Trigger id="free-trigger">Not modal</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner align="start">
              <Menu.Popup id="free-menu" class="popup">
                <Menu.Item class="item">Two</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        <Menu.Root>
          <Menu.Trigger id="hover-trigger" openOnHover delay={0}>
            Hover
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner align="start">
              <Menu.Popup id="hover-menu" class="popup">
                <Menu.Item class="item">Three</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>
      <ContextMenu.Root>
        <ContextMenu.Trigger
          id="area"
          style={{ height: "80px", "margin-top": "20px", background: "#eee" }}
        >
          Right click here
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner>
            <ContextMenu.Popup id="context-menu" class="popup">
              <ContextMenu.Item class="item">Four</ContextMenu.Item>
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
      <div style={{ height: "3000px" }} />
    </>
  );
}
