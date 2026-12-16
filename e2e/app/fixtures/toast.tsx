import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import { Toast } from "../../../src/toast";

const manager = Toast.createToastManager();

const viewport: JSX.CSSProperties = {
  position: "fixed",
  right: "16px",
  bottom: "16px",
  width: "300px",
};
const toastStyle: JSX.CSSProperties = {
  position: "absolute",
  right: "0",
  bottom: "0",
  width: "100%",
  background: "white",
  border: "1px solid #ccc",
  transition: "transform 100ms, opacity 100ms",
  transform: "translateY(calc(var(--toast-index) * -10px))",
};

function List() {
  const toasts = Toast.useToastManager();
  return (
    <For each={toasts.toasts} keyed={(item) => item.id}>
      {(item) => (
        <Toast.Root toast={item()} class="toast" style={toastStyle}>
          <Toast.Content class="content">
            <Toast.Title class="title" />
            <Toast.Description class="description" />
            <Toast.Action class="action" />
            <Toast.Close class="close" aria-label="Close">
              x
            </Toast.Close>
          </Toast.Content>
        </Toast.Root>
      )}
    </For>
  );
}

function Anchored() {
  const toasts = Toast.useToastManager();
  return (
    <For each={toasts.toasts} keyed={(item) => item.id}>
      {(item) => (
        <Toast.Positioner toast={item()} class="positioner" sideOffset={4}>
          <Toast.Root toast={item()} class="anchored">
            <Toast.Arrow
              class="arrow"
              style={{ width: "10px", height: "6px", background: "black" }}
            />
            <Toast.Title />
          </Toast.Root>
        </Toast.Positioner>
      )}
    </For>
  );
}

const anchoredManager = Toast.createToastManager();

export default function ToastFixture() {
  let anchor: HTMLButtonElement | undefined;
  return (
    <>
      <Toast.Provider toastManager={manager} timeout={1500} limit={2}>
        <button
          id="add"
          type="button"
          onClick={() =>
            manager.add({
              title: "Saved",
              description: "Your file was saved",
              actionProps: {
                children: "Undo",
                onClick: () => manager.close("undo-me"),
              },
              id: "undo-me",
            })
          }
        >
          Add
        </button>
        <button
          id="add-plain"
          type="button"
          onClick={() =>
            manager.add({ title: "Plain", type: "info", timeout: 0 })
          }
        >
          Add plain
        </button>
        <button
          id="add-high"
          type="button"
          onClick={() =>
            manager.add({ title: "Urgent", priority: "high", timeout: 0 })
          }
        >
          Add high
        </button>
        <button
          id="promise"
          type="button"
          onClick={() =>
            void manager.promise(
              new Promise((resolve) => setTimeout(() => resolve("ok"), 300)),
              {
                loading: "Loading",
                success: (value) => ({ title: `Done ${value}` }),
                error: "Failed",
              },
            )
          }
        >
          Promise
        </button>
        <button id="close-all" type="button" onClick={() => manager.close()}>
          Close all
        </button>
        <Toast.Portal>
          <Toast.Viewport id="viewport" style={viewport}>
            <List />
          </Toast.Viewport>
        </Toast.Portal>
      </Toast.Provider>
      <Toast.Provider toastManager={anchoredManager}>
        <button
          id="anchor"
          type="button"
          ref={(element) => (anchor = element)}
          style={{ "margin-top": "120px" }}
          onClick={() =>
            anchoredManager.add({
              title: "Copied",
              positionerProps: { anchor, side: "top" },
            })
          }
        >
          Copy
        </button>
        <button
          id="anchor-edge"
          type="button"
          style={{
            position: "fixed",
            top: "100px",
            left: "0",
            width: "12px",
            padding: "0",
          }}
          onClick={(event) =>
            anchoredManager.add({
              title: "Edge toast with a long title",
              positionerProps: {
                anchor: event.currentTarget,
                side: "top",
                collisionPadding: 90,
                arrowPadding: 8,
              },
            })
          }
        >
          E
        </button>
        <Anchored />
      </Toast.Provider>
    </>
  );
}
