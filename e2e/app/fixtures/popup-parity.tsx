import { Autocomplete } from "../../../src/autocomplete";
import { Combobox } from "../../../src/combobox";
import { Menu } from "../../../src/menu";
import { Popover } from "../../../src/popover";
import { Select } from "../../../src/select";
import { Tooltip } from "../../../src/tooltip";

export default function PopupParityFixture() {
  return (
    <>
      <Popover.Root>
        <Popover.Trigger id="portal-trigger">Portal</Popover.Trigger>
        <Popover.Portal
          id="portal-class"
          class={(state) => `portal-element ${typeof state}`}
          style={{ "--portal-mark": "1" }}
        >
          <Popover.Positioner>
            <Popover.Popup id="portal-popup" class="popup">
              In a portal
              <Tooltip.Root>
                <Tooltip.Trigger id="nested-trigger" delay={0}>
                  Nested
                </Tooltip.Trigger>
                <Tooltip.Portal id="nested-portal">
                  <Tooltip.Positioner>
                    <Tooltip.Popup id="nested-popup" class="popup">
                      Nested tip
                    </Tooltip.Popup>
                  </Tooltip.Positioner>
                </Tooltip.Portal>
              </Tooltip.Root>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      <Menu.Root>
        <Menu.Trigger id="render-trigger">Render</Menu.Trigger>
        <Menu.Portal
          render={(props) => <section {...props} />}
          id="portal-render"
        >
          <Menu.Positioner>
            <Menu.Popup id="render-popup" class="popup">
              <Menu.Item>Item</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <div style={{ display: "flex", gap: "24px", "margin-top": "80px" }}>
        <Popover.Root>
          <Popover.Trigger id="wide-trigger" style={{ width: "400px" }}>
            Wide
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={8} align="start">
              <Popover.Popup id="wide-popup" style={{ width: "120px" }}>
                <Popover.Arrow id="wide-arrow" style={{ width: "10px" }} />
                Narrow
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
        <Popover.Root>
          <Popover.Trigger id="centered-trigger">Centered</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={8}>
              <Popover.Popup id="centered-popup" class="popup">
                <Popover.Arrow id="centered-arrow" style={{ width: "10px" }} />
                Centered popup
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>

      <div
        id="scroller"
        style={{ height: "80px", overflow: "auto", "margin-top": "24px" }}
      >
        <Popover.Root>
          <Popover.Trigger id="scroll-trigger">In a scroller</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner id="scroll-positioner">
              <Popover.Popup id="scroll-popup" class="popup">
                Anchored in a scroller
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
        <div style={{ height: "400px" }} />
      </div>

      <Select.Root required>
        <Select.Trigger id="select-required">
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
      </Select.Root>
      <Select.Root>
        <Select.Trigger id="select-optional">
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
      </Select.Root>
      <Combobox.Root required items={["One", "Two"]}>
        <Combobox.Input id="combobox-required" />
        <Combobox.Trigger id="combobox-trigger-required">Open</Combobox.Trigger>
      </Combobox.Root>
      <Autocomplete.Root required items={["One", "Two"]}>
        <Autocomplete.Input id="autocomplete-required" />
        <Autocomplete.Trigger id="autocomplete-trigger-required">
          Open
        </Autocomplete.Trigger>
      </Autocomplete.Root>
    </>
  );
}
