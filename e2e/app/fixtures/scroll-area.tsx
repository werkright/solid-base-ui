import { For, createSignal } from "solid-js";
import { ScrollArea } from "../../../src/scroll-area";

const rows = Array.from({ length: 40 }, (_, index) => `Row ${index + 1}`);

export default function ScrollAreaFixture() {
  const [threshold, setThreshold] = createSignal(0);
  return (
    <>
      <button id="threshold" type="button" onClick={() => setThreshold(5000)}>
        Threshold
      </button>
      <ScrollArea.Root
        id="both"
        class="scroll-root"
        overflowEdgeThreshold={{ yEnd: threshold() }}
      >
        <ScrollArea.Viewport id="viewport" class="scroll-viewport">
          <ScrollArea.Content id="content">
            <div style={{ width: "600px" }}>
              <For each={rows}>{(row) => <p class="scroll-row">{row}</p>}</For>
            </div>
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar id="scrollbar-y" class="scrollbar">
          <ScrollArea.Thumb id="thumb-y" class="thumb" />
        </ScrollArea.Scrollbar>
        <ScrollArea.Scrollbar
          id="scrollbar-x"
          orientation="horizontal"
          class="scrollbar"
        >
          <ScrollArea.Thumb id="thumb-x" class="thumb" />
        </ScrollArea.Scrollbar>
        <ScrollArea.Corner id="corner" />
      </ScrollArea.Root>
      <ScrollArea.Root id="short" class="scroll-root">
        <ScrollArea.Viewport id="short-viewport" class="scroll-viewport">
          <p>Short</p>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar id="short-scrollbar" class="scrollbar">
          <ScrollArea.Thumb class="thumb" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </>
  );
}
