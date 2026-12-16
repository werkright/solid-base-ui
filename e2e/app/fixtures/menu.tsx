import { createSignal } from "solid-js";
import { Menu } from "../../../src/menu";

export default function MenuFixture() {
  const [picked, setPicked] = createSignal("none");
  const [bold, setBold] = createSignal(false);
  const [align, setAlign] = createSignal<unknown>("left");
  return (
    <>
      <p id="picked">{picked()}</p>
      <Menu.Root>
        <Menu.Trigger id="trigger">Open menu</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={4} align="start">
            <Menu.Popup class="popup" id="menu">
              <Menu.Item class="item" onClick={() => setPicked("profile")}>
                Profile
              </Menu.Item>
              <Menu.Item class="item" onClick={() => setPicked("billing")}>
                Billing
              </Menu.Item>
              <Menu.Item class="item" disabled>
                Disabled
              </Menu.Item>
              <Menu.Item class="item" onClick={() => setPicked("settings")}>
                Settings
              </Menu.Item>
              <Menu.Separator />
              <Menu.CheckboxItem
                id="bold"
                class="item"
                checked={bold()}
                onCheckedChange={setBold}
              >
                <Menu.CheckboxItemIndicator id="bold-indicator">
                  ✓
                </Menu.CheckboxItemIndicator>
                Bold
              </Menu.CheckboxItem>
              <Menu.RadioGroup value={align()} onValueChange={setAlign}>
                <Menu.RadioItem id="left" class="item" value="left">
                  Left
                </Menu.RadioItem>
                <Menu.RadioItem id="right" class="item" value="right">
                  Right
                </Menu.RadioItem>
              </Menu.RadioGroup>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger id="sub-trigger" class="item">
                  More
                </Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup class="popup" id="submenu">
                      <Menu.Item
                        class="item"
                        onClick={() => setPicked("email")}
                      >
                        Email
                      </Menu.Item>
                      <Menu.Item
                        class="item"
                        onClick={() => setPicked("message")}
                      >
                        Message
                      </Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.SubmenuRoot>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <button id="outside">Outside</button>
    </>
  );
}
