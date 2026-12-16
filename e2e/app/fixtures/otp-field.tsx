import type { JSX } from "@solidjs/web";
import { For, createSignal } from "solid-js";
import { OTPField } from "../../../src/otp-field";

const slot: JSX.CSSProperties = { width: "28px", "text-align": "center" };

export default function OTPFieldFixture() {
  const [log, setLog] = createSignal("");
  const [completed, setCompleted] = createSignal("");
  const [invalid, setInvalid] = createSignal("");
  const [controlled, setControlled] = createSignal("12");
  const [submitted, setSubmitted] = createSignal("");
  return (
    <>
      <p id="log">{log()}</p>
      <p id="completed">{completed()}</p>
      <p id="invalid">{invalid()}</p>
      <label for="code">Code</label>
      <OTPField.Root
        id="code"
        class="code"
        length={4}
        onValueChange={(value, details) => setLog(`${value} ${details.reason}`)}
        onValueComplete={(value, details) =>
          setCompleted(`${value} ${details.reason}`)
        }
        onValueInvalid={(value) => setInvalid(value)}
      >
        <For each={[0, 1, 2, 3]}>
          {(index) => (
            <>
              <OTPField.Input
                class="slot"
                aria-label={`Digit ${index + 1}`}
                style={slot}
              />
              {index === 1 ? <OTPField.Separator id="separator" /> : null}
            </>
          )}
        </For>
      </OTPField.Root>
      <p id="controlled-value">{controlled()}</p>
      <OTPField.Root
        class="controlled"
        aria-label="Controlled"
        length={3}
        validationType="alpha"
        value={controlled()}
        onValueChange={(value, details) => {
          if (value.includes("x")) details.cancel();
          else setControlled(value);
        }}
      >
        <OTPField.Input class="controlled-slot" style={slot} />
        <OTPField.Input class="controlled-slot" style={slot} />
        <OTPField.Input class="controlled-slot" style={slot} />
      </OTPField.Root>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(String(new FormData(event.currentTarget).get("pin")));
        }}
      >
        <OTPField.Root
          class="pin"
          aria-label="PIN"
          name="pin"
          length={2}
          mask
          autoSubmit
        >
          <OTPField.Input class="pin-slot" style={slot} />
          <OTPField.Input class="pin-slot" style={slot} />
        </OTPField.Root>
      </form>
      <p id="submitted">{submitted()}</p>
    </>
  );
}
