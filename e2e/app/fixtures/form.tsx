import { createSignal } from "solid-js";
import { Checkbox } from "../../../src/checkbox";
import { Field } from "../../../src/field";
import { Form } from "../../../src/form";

const box = {
  display: "inline-flex",
  width: "18px",
  height: "18px",
  border: "1px solid #888",
};

export default function FormFixture() {
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [values, setValues] = createSignal("");
  return (
    <Form
      id="form"
      errors={errors()}
      onFormSubmit={(submitted, details) => {
        setValues(`${details.reason}:${JSON.stringify(submitted)}`);
        if (submitted.username === "taken")
          setErrors({ username: "Username is taken" });
      }}
    >
      <Field.Root name="email">
        <Field.Label>Email</Field.Label>
        <Field.Control id="email" type="email" required />
        <Field.Error id="email-error" />
      </Field.Root>
      <Field.Root name="username">
        <Field.Label>Username</Field.Label>
        <Field.Control id="username" />
        <Field.Error id="username-error" />
      </Field.Root>
      <Field.Root name="terms">
        <Field.Label>
          <Checkbox.Root id="terms" required style={box} />
          Terms
        </Field.Label>
        <Field.Error id="terms-error" />
      </Field.Root>
      <button id="submit" type="submit">
        Submit
      </button>
      <p id="values">{values()}</p>
    </Form>
  );
}
