import { For } from "solid-js";
import { Menu } from "../../../src/menu";
import { Menubar } from "../../../src/menubar";

const menus = [
  { name: "File", items: ["New", "Open"] },
  { name: "Edit", items: ["Undo", "Redo"] },
  { name: "View", items: ["Zoom", "Reset"] },
];

export default function MenubarFixture() {
  return (
    <Menubar id="bar" style={{ display: "flex", gap: "8px" }}>
      <For each={menus}>
        {(menu) => (
          <Menu.Root>
            <Menu.Trigger id={`mb-${menu.name}`}>{menu.name}</Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup class="popup" id={`mb-${menu.name}-menu`}>
                  <For each={menu.items}>
                    {(item) => <Menu.Item class="item">{item}</Menu.Item>}
                  </For>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        )}
      </For>
    </Menubar>
  );
}
