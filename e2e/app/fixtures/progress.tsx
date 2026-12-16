import { createSignal } from "solid-js";
import { Meter } from "../../../src/meter";
import { Progress } from "../../../src/progress";

const track = {
  height: "6px",
  width: "200px",
  background: "#ddd",
  overflow: "hidden",
};
const indicator = { background: "#333" };

export default function ProgressFixture() {
  const [value, setValue] = createSignal<number | null>(40);
  return (
    <>
      <button id="null" type="button" onClick={() => setValue(null)}>
        Indeterminate
      </button>
      <button id="full" type="button" onClick={() => setValue(100)}>
        Complete
      </button>
      <button id="half" type="button" onClick={() => setValue(50)}>
        Half
      </button>
      <Progress.Root id="progress" value={value()}>
        <Progress.Label id="progress-label">Upload</Progress.Label>
        <Progress.Value id="progress-value" />
        <Progress.Value id="progress-custom">
          {(formatted, raw) => `${formatted} of ${raw}`}
        </Progress.Value>
        <Progress.Track id="progress-track" style={track}>
          <Progress.Indicator id="progress-indicator" style={indicator} />
        </Progress.Track>
      </Progress.Root>
      <Progress.Root
        id="progress-range"
        value={15}
        min={10}
        max={20}
        format={{ style: "currency", currency: "EUR" }}
        locale="de-DE"
        getAriaValueText={(formatted) => `${formatted} paid`}
      >
        <Progress.Value id="progress-range-value" />
      </Progress.Root>
      <Meter.Root id="meter" value={24}>
        <Meter.Label id="meter-label">Storage</Meter.Label>
        <Meter.Value id="meter-value" />
        <Meter.Track id="meter-track" style={track}>
          <Meter.Indicator id="meter-indicator" style={indicator} />
        </Meter.Track>
      </Meter.Root>
      <Meter.Root
        id="meter-over"
        value={140}
        max={120}
        format={{ style: "unit", unit: "kilobyte" }}
      >
        <Meter.Value id="meter-over-value">
          {(formatted, raw) => `${formatted} (${raw})`}
        </Meter.Value>
        <Meter.Indicator id="meter-over-indicator" />
      </Meter.Root>
    </>
  );
}
