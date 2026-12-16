import { RadioGroup } from "../../../src/radio-group";
import { Radio } from "../../../src/radio";

const dot = {
  display: "inline-flex",
  width: "16px",
  height: "16px",
  "border-radius": "50%",
  border: "1px solid #888",
};

export default function RadioFixture() {
  return (
    <RadioGroup aria-label="Color" defaultValue="red" name="color">
      <label>
        <Radio.Root id="red" value="red" style={dot}>
          <Radio.Indicator id="red-indicator">•</Radio.Indicator>
        </Radio.Root>
        Red
      </label>
      <label>
        <Radio.Root id="blue" value="blue" style={dot}>
          <Radio.Indicator id="blue-indicator">•</Radio.Indicator>
        </Radio.Root>
        Blue
      </label>
      <label>
        <Radio.Root id="green" value="green" readOnly style={dot} />
        Green
      </label>
    </RadioGroup>
  );
}
