import { createSignal } from "solid-js";
import { Switch } from "../../../src/switch";

const track = {
  display: "inline-flex",
  width: "36px",
  height: "20px",
  "border-radius": "10px",
  background: "#ccc",
};

export default function SwitchFixture() {
  const [on, setOn] = createSignal(true);
  const [log, setLog] = createSignal("");
  return (
    <form
      id="form"
      onSubmit={(event) => {
        event.preventDefault();
        setLog(`wifi=${new FormData(event.currentTarget).get("wifi")}`);
      }}
    >
      <p>
        <Switch.Root id="wifi" name="wifi" uncheckedValue="off" style={track}>
          <Switch.Thumb id="thumb" />
        </Switch.Root>
        <label for="wifi">Wi-Fi</label>
      </p>
      <p>
        <Switch.Root
          id="controlled"
          aria-label="Controlled"
          checked={on()}
          onCheckedChange={(next) => setOn(next)}
          style={track}
        />
        <span id="controlled-state">{String(on())}</span>
      </p>
      <Switch.Root id="disabled" aria-label="Disabled" disabled style={track} />
      <button id="submit" type="submit">
        Submit
      </button>
      <p id="log">{log()}</p>
    </form>
  );
}
