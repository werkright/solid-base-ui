import { createSignal } from "solid-js";
import { Drawer } from "../../../src/drawer";

export default function DrawerFixture() {
  const [reason, setReason] = createSignal("none");
  const [snap, setSnap] = createSignal<Drawer.Root.SnapPoint | null>("150px");
  return (
    <>
      <p id="reason">{reason()}</p>
      <p id="snap">{String(snap())}</p>
      <Drawer.Provider>
        <Drawer.Indent id="indent">
          <Drawer.Root onOpenChange={(_, details) => setReason(details.reason)}>
            <Drawer.Trigger id="trigger">Open drawer</Drawer.Trigger>
            <Drawer.Portal>
              <Drawer.Backdrop id="backdrop" class="dialog-backdrop" />
              <Drawer.Viewport id="viewport">
                <Drawer.Popup id="popup" class="drawer-popup">
                  <div id="handle" class="drawer-handle" />
                  <Drawer.Content id="content">
                    <Drawer.Title>Drawer</Drawer.Title>
                    <Drawer.Description>
                      Swipe down to close.
                    </Drawer.Description>
                    <Drawer.Root>
                      <Drawer.Trigger id="nested-trigger">
                        Nested
                      </Drawer.Trigger>
                      <Drawer.Portal>
                        <Drawer.Viewport>
                          <Drawer.Popup id="nested-popup" class="drawer-popup">
                            <Drawer.Title>Nested drawer</Drawer.Title>
                          </Drawer.Popup>
                        </Drawer.Viewport>
                      </Drawer.Portal>
                    </Drawer.Root>
                    <Drawer.Close id="close">Close</Drawer.Close>
                  </Drawer.Content>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>

          <Drawer.Root
            snapPoints={["150px", 1]}
            snapPoint={snap()}
            onSnapPointChange={(point) => setSnap(point)}
          >
            <Drawer.Trigger id="snap-trigger">Snap drawer</Drawer.Trigger>
            <Drawer.Portal>
              <Drawer.Backdrop id="snap-backdrop" class="dialog-backdrop" />
              <Drawer.Viewport>
                <Drawer.Popup id="snap-popup" class="drawer-popup">
                  <div id="snap-handle" class="drawer-handle" />
                  <Drawer.Title>Snap</Drawer.Title>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
          <Drawer.Root onOpenChange={(_, details) => setReason(details.reason)}>
            <Drawer.SwipeArea id="swipe-area" class="swipe-area" />
            <Drawer.VirtualKeyboardProvider>
              <Drawer.Portal>
                <Drawer.Backdrop id="sa-backdrop" class="dialog-backdrop" />
                <Drawer.Viewport id="sa-viewport">
                  <Drawer.Popup id="sa-popup" class="drawer-popup">
                    <Drawer.Title>Swiped</Drawer.Title>
                    <input id="sa-input" />
                  </Drawer.Popup>
                </Drawer.Viewport>
              </Drawer.Portal>
            </Drawer.VirtualKeyboardProvider>
          </Drawer.Root>
        </Drawer.Indent>
      </Drawer.Provider>
    </>
  );
}
