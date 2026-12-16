import { createSignal } from "solid-js";
import { Input } from "../../../src/input";
import { Field } from "../../../src/field";

export default function InputFixture() {
  const [value, setValue] = createSignal("");
  const [reason, setReason] = createSignal("");
  return (
    <>
      <Input id="plain" aria-label="Plain" defaultValue="hello" />
      <Input
        id="upper"
        aria-label="Upper"
        value={value()}
        onValueChange={(next, details) => {
          setReason(details.reason);
          setValue(next.toUpperCase());
        }}
      />
      <p id="upper-state">{value()}</p>
      <p id="reason">{reason()}</p>
      <Field.Root id="field">
        <Field.Label>Email</Field.Label>
        <Input id="email" type="email" />
      </Field.Root>
    </>
  );
}
