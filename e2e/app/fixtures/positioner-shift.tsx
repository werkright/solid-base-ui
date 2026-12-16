import { createSignal } from "solid-js";
import { Menu } from "../../../src/menu";
import { Popover } from "../../../src/popover";

const wide = { width: "240px" };

export default function PositionerShiftFixture() {
  const [boundary, setBoundary] = createSignal<HTMLElement>();
  return (
    <>
      <Popover.Root>
        <Popover.Trigger
          id="edge"
          style={{
            position: "fixed",
            top: "40px",
            right: "30px",
            width: "40px",
          }}
        >
          E
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner
            id="edge-positioner"
            sideOffset={8}
            collisionPadding={20}
          >
            <Popover.Popup id="edge-popup" class="popup" style={wide}>
              <Popover.Arrow
                id="edge-arrow"
                style={{ width: "12px", height: "6px", background: "black" }}
              />
              Near the right edge
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      <Menu.Root modal={false}>
        <Menu.Trigger
          id="menu-edge"
          style={{ position: "fixed", top: "40px", left: "4px", width: "40px" }}
        >
          M
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner
            id="menu-positioner"
            align="center"
            collisionPadding={12}
          >
            <Menu.Popup class="popup" style={{ width: "200px" }}>
              <Menu.Item class="item">Near the left edge</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <div
        id="boundary"
        ref={(element) => setBoundary(() => element)}
        style={{
          position: "relative",
          width: "400px",
          height: "160px",
          "margin-top": "120px",
          outline: "1px solid #ccc",
        }}
      >
        <Popover.Root>
          <Popover.Trigger
            id="bounded"
            style={{ position: "absolute", top: "0", right: "0" }}
          >
            B
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner
              id="bounded-positioner"
              collisionBoundary={boundary()}
              collisionPadding={0}
            >
              <Popover.Popup class="popup" style={wide}>
                Inside the boundary
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>

      <div style={{ display: "flex", gap: "40px", "margin-top": "40px" }}>
        <Popover.Root>
          <Popover.Trigger id="sticky">Sticky</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner id="sticky-positioner" sticky>
              <Popover.Popup class="popup">Stays in view</Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
        <Popover.Root>
          <Popover.Trigger id="loose">Loose</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner id="loose-positioner">
              <Popover.Popup class="popup">
                Leaves with the anchor
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
      <div style={{ height: "3000px" }} />
    </>
  );
}
