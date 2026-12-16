import { createSignal } from "solid-js";
import { Checkbox } from "../../../src/checkbox";
import { CheckboxGroup } from "../../../src/checkbox-group";
import { Field } from "../../../src/field";

const box = {
  display: "inline-flex",
  width: "18px",
  height: "18px",
  border: "1px solid #888",
};

export default function CheckboxGroupFixture() {
  const [value, setValue] = createSignal<string[]>(["apple"]);
  return (
    <Field.Root name="fruits">
      <Field.Label id="fruits-label">Fruits</Field.Label>
      <CheckboxGroup
        id="group"
        value={value()}
        onValueChange={(next) => setValue(next)}
        allValues={["apple", "banana", "cherry"]}
      >
        <Field.Item>
          <Field.Label>
            <Checkbox.Root id="parent" parent style={box} />
            All
          </Field.Label>
        </Field.Item>
        <Field.Item>
          <Field.Label>
            <Checkbox.Root id="apple" value="apple" style={box} />
            Apple
          </Field.Label>
        </Field.Item>
        <Field.Item>
          <Field.Label>
            <Checkbox.Root id="banana" value="banana" style={box} />
            Banana
          </Field.Label>
        </Field.Item>
        <Field.Item disabled>
          <Field.Label>
            <Checkbox.Root id="cherry" value="cherry" style={box} />
            Cherry
          </Field.Label>
        </Field.Item>
      </CheckboxGroup>
      <p id="value">{value().join(",")}</p>
    </Field.Root>
  );
}
