import { createSignal } from "solid-js";
import { Toggle } from "../../../src/toggle";

export default function ToggleFixture() {
  const [pressed, setPressed] = createSignal(false);
  const [log, setLog] = createSignal("none");
  return (
    <>
      <p id="log">{log()}</p>
      <Toggle id="plain" aria-label="Bold">
        B
      </Toggle>
      <Toggle
        id="controlled"
        pressed={pressed()}
        onPressedChange={(next, details) => {
          setLog(`${next} ${details.reason}`);
          setPressed(next);
        }}
      >
        Italic
      </Toggle>
      <Toggle id="canceled" onPressedChange={(_, details) => details.cancel()}>
        Never
      </Toggle>
      <Toggle id="disabled" disabled onClick={() => setLog("disabled clicked")}>
        Off
      </Toggle>
      <Toggle id="default" defaultPressed>
        On
      </Toggle>
    </>
  );
}
