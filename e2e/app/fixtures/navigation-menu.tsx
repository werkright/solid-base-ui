import { createSignal } from "solid-js";
import { NavigationMenu } from "../../../src/navigation-menu";

export default function NavigationMenuFixture() {
  const [value, setValue] = createSignal<unknown>(null);
  const [log, setLog] = createSignal("none");
  return (
    <>
      <p id="log">{log()}</p>
      <button id="first">First</button>
      <button id="close-external" onClick={() => setValue(null)}>
        Close externally
      </button>
      <NavigationMenu.Root
        id="root"
        value={value()}
        onValueChange={(next, details) => {
          setLog(`${String(next)}:${details.reason}`);
          setValue(next);
        }}
      >
        <NavigationMenu.List
          id="list"
          style={{
            display: "flex",
            gap: "8px",
            "list-style": "none",
            padding: "0",
          }}
        >
          <NavigationMenu.Item value="one">
            <NavigationMenu.Trigger id="trigger-1">
              Item 1 <NavigationMenu.Icon id="icon-1" />
            </NavigationMenu.Trigger>
            <NavigationMenu.Content id="content-1" class="content">
              <NavigationMenu.Link href="#link-1">Link 1</NavigationMenu.Link>
              <NavigationMenu.Link href="#link-2" closeOnClick>
                Link 2
              </NavigationMenu.Link>
            </NavigationMenu.Content>
          </NavigationMenu.Item>
          <NavigationMenu.Item value="two">
            <NavigationMenu.Trigger id="trigger-2">
              Item 2
            </NavigationMenu.Trigger>
            <NavigationMenu.Content id="content-2" class="content">
              <div style={{ width: "320px", height: "120px" }}>
                <NavigationMenu.Link href="#link-3">Link 3</NavigationMenu.Link>
                <NavigationMenu.Link href="#link-4" active>
                  Link 4
                </NavigationMenu.Link>
              </div>
            </NavigationMenu.Content>
          </NavigationMenu.Item>
          <NavigationMenu.Item>
            <NavigationMenu.Link id="top-link" href="#top">
              Top link
            </NavigationMenu.Link>
          </NavigationMenu.Item>
        </NavigationMenu.List>
        <NavigationMenu.Portal>
          <NavigationMenu.Positioner
            id="positioner"
            sideOffset={6}
            align="start"
          >
            <NavigationMenu.Popup id="popup" class="popup nav-popup">
              <NavigationMenu.Viewport
                id="viewport"
                style={{ position: "relative" }}
              />
            </NavigationMenu.Popup>
          </NavigationMenu.Positioner>
        </NavigationMenu.Portal>
      </NavigationMenu.Root>
      <button id="last">Last</button>
    </>
  );
}
