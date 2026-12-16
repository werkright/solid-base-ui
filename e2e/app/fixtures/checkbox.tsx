import { createSignal } from "solid-js";
import { Checkbox } from "../../../src/checkbox";

const box = {
  display: "inline-flex",
  width: "18px",
  height: "18px",
  border: "1px solid #888",
  "align-items": "center",
  "justify-content": "center",
};

export default function CheckboxFixture() {
  const [checked, setChecked] = createSignal(false);
  const [log, setLog] = createSignal("");
  return (
    <form
      id="form"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setLog(`submitted terms=${data.getAll("terms").join(",")}`);
      }}
    >
      <p>
        <Checkbox.Root id="terms" name="terms" value="yes" style={box}>
          <Checkbox.Indicator id="terms-indicator">✓</Checkbox.Indicator>
        </Checkbox.Root>
        <label for="terms">Accept terms</label>
      </p>
      <p>
        <Checkbox.Root
          id="controlled"
          aria-label="Controlled"
          checked={checked()}
          onCheckedChange={(next) => setChecked(next)}
          style={box}
        />
        <span id="controlled-state">{String(checked())}</span>
      </p>
      <Checkbox.Root
        id="canceled"
        aria-label="Canceled"
        onCheckedChange={(_, details) => details.cancel()}
        style={box}
      />
      <Checkbox.Root id="mixed" aria-label="Mixed" indeterminate style={box}>
        <Checkbox.Indicator id="mixed-indicator">-</Checkbox.Indicator>
      </Checkbox.Root>
      <Checkbox.Root
        id="disabled"
        aria-label="Disabled"
        disabled
        onClick={() => setLog("disabled clicked")}
        style={box}
      />
      <Checkbox.Root
        id="readonly"
        aria-label="Read only"
        readOnly
        defaultChecked
        style={box}
      />
      <button id="submit" type="submit">
        Submit
      </button>
      <p id="log">{log()}</p>
    </form>
  );
}
