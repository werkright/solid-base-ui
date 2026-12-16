import { createSignal } from "solid-js";
import { Field } from "../../../src/field";
import { Fieldset } from "../../../src/fieldset";

export default function FieldsetFixture() {
  const [disabled, setDisabled] = createSignal(false);
  return (
    <>
      <button id="toggle" type="button" onClick={() => setDisabled((d) => !d)}>
        Toggle
      </button>
      <Fieldset.Root id="billing" disabled={disabled()}>
        <Fieldset.Legend id="legend">Billing</Fieldset.Legend>
        <Field.Root id="street-field">
          <Field.Label>Street</Field.Label>
          <Field.Control id="street" />
        </Field.Root>
      </Fieldset.Root>
    </>
  );
}
