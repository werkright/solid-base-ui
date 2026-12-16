import { createSignal } from "solid-js";
import { Field } from "../../../src/field";
import { NumberField } from "../../../src/number-field";

const group = { display: "inline-flex", border: "1px solid #ccc" };

export default function NumberFieldFixture() {
  const [log, setLog] = createSignal("");
  const [committed, setCommitted] = createSignal("");
  const [controlled, setControlled] = createSignal<number | null>(5);
  const [submitted, setSubmitted] = createSignal("");
  return (
    <>
      <p id="log">{log()}</p>
      <p id="committed">{committed()}</p>
      <NumberField.Root
        id="amount-input"
        class="amount"
        defaultValue={10}
        min={0}
        max={20}
        onValueChange={(value, details) =>
          setLog(
            `${value} ${details.reason}${details.direction ? ` ${details.direction}` : ""}`,
          )
        }
        onValueCommitted={(value, details) =>
          setCommitted(`${value} ${details.reason}`)
        }
      >
        <NumberField.ScrubArea id="scrub" style={{ cursor: "ew-resize" }}>
          <label for="amount-input">Amount</label>
          <NumberField.ScrubAreaCursor id="scrub-cursor">
            ↔
          </NumberField.ScrubAreaCursor>
        </NumberField.ScrubArea>
        <NumberField.Group id="amount-group" style={group}>
          <NumberField.Decrement id="dec">-</NumberField.Decrement>
          <NumberField.Input />
          <NumberField.Increment id="inc">+</NumberField.Increment>
        </NumberField.Group>
      </NumberField.Root>
      <NumberField.Root
        id="wheel-input"
        defaultValue={1}
        allowWheelScrub
        step={0.5}
        largeStep={5}
      >
        <NumberField.Input aria-label="Wheel" />
      </NumberField.Root>
      <NumberField.Root
        id="price-input"
        defaultValue={1234.5}
        locale="de-DE"
        format={{ style: "currency", currency: "EUR" }}
      >
        <NumberField.Input aria-label="Price" />
      </NumberField.Root>
      <p id="controlled-value">{String(controlled())}</p>
      <NumberField.Root
        id="controlled-input"
        value={controlled()}
        onValueChange={(value, details) => {
          if (value !== null && value > 7) details.cancel();
          else setControlled(value);
        }}
      >
        <NumberField.Input aria-label="Controlled" />
        <NumberField.Increment id="controlled-inc">+</NumberField.Increment>
      </NumberField.Root>
      <NumberField.Root
        id="disabled-input"
        class="disabled"
        disabled
        defaultValue={3}
      >
        <NumberField.Input aria-label="Disabled" />
        <NumberField.Increment id="disabled-inc">+</NumberField.Increment>
      </NumberField.Root>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(
            String(new FormData(event.currentTarget).get("quantity")),
          );
        }}
      >
        <Field.Root name="quantity">
          <Field.Label id="quantity-label">Quantity</Field.Label>
          <NumberField.Root class="quantity" defaultValue={2} required>
            <NumberField.Input id="quantity-input" />
          </NumberField.Root>
        </Field.Root>
        <button id="submit" type="submit">
          Submit
        </button>
      </form>
      <p id="submitted">{submitted()}</p>
    </>
  );
}
