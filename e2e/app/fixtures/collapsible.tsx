import { createSignal } from "solid-js";
import { Collapsible } from "../../../src/collapsible";

export default function CollapsibleFixture() {
  const [open, setOpen] = createSignal(false);
  const [log, setLog] = createSignal("none");
  return (
    <>
      <p id="log">{log()}</p>
      <Collapsible.Root id="basic">
        <Collapsible.Trigger
          id="basic-trigger"
          onClick={() => setLog("clicked")}
        >
          Basic
        </Collapsible.Trigger>
        <Collapsible.Panel id="basic-panel" class="collapse">
          <p>Basic content</p>
        </Collapsible.Panel>
      </Collapsible.Root>
      <Collapsible.Root
        open={open()}
        onOpenChange={(next, details) => {
          setLog(`${next} ${details.reason}`);
          setOpen(next);
        }}
      >
        <Collapsible.Trigger id="controlled-trigger">
          Controlled
        </Collapsible.Trigger>
        <Collapsible.Panel id="controlled-panel" keepMounted>
          <p>Controlled content</p>
        </Collapsible.Panel>
      </Collapsible.Root>
      <button id="external" onClick={() => setOpen((value) => !value)}>
        External
      </button>
      <Collapsible.Root onOpenChange={(_, details) => details.cancel()}>
        <Collapsible.Trigger id="canceled-trigger">
          Canceled
        </Collapsible.Trigger>
        <Collapsible.Panel id="canceled-panel">Never</Collapsible.Panel>
      </Collapsible.Root>
      <Collapsible.Root disabled>
        <Collapsible.Trigger
          id="disabled-trigger"
          onClick={() => setLog("disabled clicked")}
        >
          Disabled
        </Collapsible.Trigger>
        <Collapsible.Panel>Never</Collapsible.Panel>
      </Collapsible.Root>
      <Collapsible.Root defaultOpen>
        <Collapsible.Trigger
          id="render-trigger"
          render={(p) => <span {...p} />}
          nativeButton={false}
        >
          Span trigger
        </Collapsible.Trigger>
        <Collapsible.Panel id="found-panel" hiddenUntilFound class="collapse">
          <p>Findable needle text</p>
        </Collapsible.Panel>
      </Collapsible.Root>
    </>
  );
}
