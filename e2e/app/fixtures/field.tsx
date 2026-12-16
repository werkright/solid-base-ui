import { createSignal } from "solid-js";
import { Field } from "../../../src/field";

export default function FieldFixture() {
  const [validated, setValidated] = createSignal(0);
  return (
    <>
      <Field.Root id="name-field" validationMode="onBlur">
        <Field.Label id="name-label">Name</Field.Label>
        <Field.Control id="name" required minLength={3} />
        <Field.Description id="name-description">
          Your full name
        </Field.Description>
        <Field.Error id="name-error" />
        <Field.Error id="name-missing" match="valueMissing">
          Name is required
        </Field.Error>
        <Field.Validity>
          {(state) => <p id="name-validity">{String(state.validity.valid)}</p>}
        </Field.Validity>
      </Field.Root>
      <Field.Root
        id="user-field"
        validationMode="onChange"
        validationDebounceTime={50}
        validate={(value) => {
          setValidated((count) => count + 1);
          return value === "admin" ? "Name taken" : null;
        }}
      >
        <Field.Label>User</Field.Label>
        <Field.Control id="user" />
        <Field.Error id="user-error" />
      </Field.Root>
      <p id="validated">{validated()}</p>
      <Field.Root
        id="async-field"
        validationMode="onBlur"
        validate={async (value) => {
          await new Promise((resolve) => setTimeout(resolve, 50));
          return value === "bad" ? ["Bad value", "Try again"] : null;
        }}
      >
        <Field.Label>Async</Field.Label>
        <Field.Control id="async" />
        <Field.Error id="async-error" />
      </Field.Root>
      <Field.Root id="disabled-field" disabled invalid>
        <Field.Label id="disabled-label">Disabled</Field.Label>
        <Field.Control id="disabled" />
      </Field.Root>
      <Field.Root id="external" invalid>
        <Field.Label>External</Field.Label>
        <Field.Control id="external-control" />
        <Field.Error id="external-error" match>
          Always shown
        </Field.Error>
      </Field.Root>
    </>
  );
}
