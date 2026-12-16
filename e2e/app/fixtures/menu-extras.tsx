import { createSignal } from "solid-js";
import { Menu } from "../../../src/menu";

const handle = Menu.createHandle<{ label: string }>();

export default function MenuExtrasFixture() {
  const [picked, setPicked] = createSignal("none");
  return (
    <>
      <p id="picked">{picked()}</p>
      <div style={{ display: "flex", gap: "200px" }}>
        <Menu.Trigger id="t-a" handle={handle} payload={{ label: "Alpha" }}>
          A
        </Menu.Trigger>
        <Menu.Trigger id="t-b" handle={handle} payload={{ label: "Beta" }}>
          B
        </Menu.Trigger>
      </div>
      <button id="imperative-open" onClick={() => handle.open("t-b")}>
        open B
      </button>
      {/* A modal menu's backdrop covers the other triggers, like Base UI. */}
      <Menu.Root handle={handle} modal={false}>
        {(arg) => (
          <Menu.Portal>
            <Menu.Positioner align="start">
              <Menu.Popup class="popup" id="detached">
                <Menu.Viewport id="viewport">
                  <p id="payload">{arg.payload?.label ?? "none"}</p>
                  <Menu.Item class="item">Inside</Menu.Item>
                </Menu.Viewport>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        )}
      </Menu.Root>

      <Menu.Root>
        <Menu.Trigger id="hover-trigger" openOnHover delay={50}>
          Hover me
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={4} align="start">
            <Menu.Popup class="popup" id="hover-menu">
              <Menu.Item class="item">One</Menu.Item>
              <Menu.Item class="item">Two</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Menu.FilterProvider>
        <Menu.Root>
          <Menu.Trigger id="filter-trigger">Filter</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={4} align="start">
              <Menu.Popup class="popup" id="filter-menu">
                <Menu.Input id="filter-input" placeholder="Search" />
                <Menu.Clear id="filter-clear">x</Menu.Clear>
                <Menu.List id="filter-list">
                  <Menu.Group id="group-account">
                    <Menu.GroupLabel>Account</Menu.GroupLabel>
                    <Menu.Item
                      class="item"
                      onClick={() => setPicked("profile")}
                    >
                      Profile
                    </Menu.Item>
                    <Menu.Item
                      class="item"
                      onClick={() => setPicked("billing")}
                    >
                      Billing
                    </Menu.Item>
                  </Menu.Group>
                  <Menu.Item class="item" onClick={() => setPicked("settings")}>
                    Settings
                  </Menu.Item>
                </Menu.List>
                <Menu.Empty id="filter-empty">No results</Menu.Empty>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </Menu.FilterProvider>

      <Menu.Root>
        <Menu.Trigger id="arrow-trigger">Arrow</Menu.Trigger>
        <Menu.Portal>
          <Menu.Backdrop id="backdrop" />
          <Menu.Positioner sideOffset={8}>
            <Menu.Popup class="popup" id="arrow-menu">
              <Menu.Arrow
                id="arrow"
                style={{ width: "10px", height: "10px", background: "red" }}
              />
              <Menu.Item class="item">Item</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </>
  );
}
