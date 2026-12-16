import { createSignal } from "solid-js";
import { PreviewCard } from "../../../src/preview-card";

export default function PreviewCardFixture() {
  const [log, setLog] = createSignal("none");
  return (
    <>
      <p id="log">{log()}</p>
      <button id="before">Before</button>
      <div style={{ "margin-top": "3rem" }}>
        Read about{" "}
        <PreviewCard.Root
          onOpenChange={(open, details) => setLog(`${open}:${details.reason}`)}
        >
          <PreviewCard.Trigger
            id="trigger"
            href="#solid"
            delay={200}
            closeDelay={200}
          >
            Solid
          </PreviewCard.Trigger>
          <PreviewCard.Portal>
            <PreviewCard.Positioner sideOffset={8}>
              <PreviewCard.Popup id="card" class="popup">
                A reactive UI library. <a href="#more">More</a>
                <PreviewCard.Arrow style={{ width: "8px", height: "8px" }} />
              </PreviewCard.Popup>
            </PreviewCard.Positioner>
          </PreviewCard.Portal>
        </PreviewCard.Root>{" "}
        today.
      </div>
    </>
  );
}
