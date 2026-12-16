import { createSignal } from "solid-js";
import { Field } from "../../../src/field";
import { Fieldset } from "../../../src/fieldset";
import { Form } from "../../../src/form";
import { Radio } from "../../../src/radio";
import { RadioGroup } from "../../../src/radio-group";

const dot = {
  display: "inline-flex",
  width: "16px",
  height: "16px",
  "border-radius": "50%",
  border: "1px solid #888",
};

export default function RadioGroupFixture() {
  const [size, setSize] = createSignal<string>("m");
  const [submitted, setSubmitted] = createSignal("");
  return (
    <Form
      id="form"
      onFormSubmit={(values) => setSubmitted(JSON.stringify(values))}
    >
      <Field.Root name="plan">
        <Fieldset.Root
          render={(props) => <RadioGroup {...props} id="plan" required />}
        >
          <Fieldset.Legend id="plan-legend">Plan</Fieldset.Legend>
          <label>
            <Radio.Root id="free" value="free" style={dot} /> Free
          </label>
          <label>
            <Radio.Root id="pro" value="pro" style={dot} disabled /> Pro
          </label>
          <label>
            <Radio.Root id="team" value="team" style={dot} /> Team
          </label>
        </Fieldset.Root>
        <Field.Error id="plan-error" />
      </Field.Root>
      <RadioGroup
        id="size"
        aria-label="Size"
        value={size()}
        onValueChange={(next: string) => setSize(next)}
      >
        <Radio.Root id="s" value="s" aria-label="Small" style={dot} />
        <Radio.Root id="m" value="m" aria-label="Medium" style={dot} />
        <Radio.Root id="l" value="l" aria-label="Large" style={dot} />
      </RadioGroup>
      <p id="size-state">{size()}</p>
      <button id="submit" type="submit">
        Submit
      </button>
      <p id="submitted">{submitted()}</p>
    </Form>
  );
}
