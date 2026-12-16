import { Portal } from "@solidjs/web";
import { Show, createSignal, onSettled } from "solid-js";
import { Field } from "../../../src/field";

const validateLater = async (value: unknown) => {
  await new Promise((resolve) => setTimeout(resolve, 50));
  return value === "bad" ? ["Bad value", "Try again"] : null;
};

// Non native labels inside a shadow root, for the control in the same root and in the document.
function ShadowFields() {
  let host: HTMLDivElement | undefined;
  const [shadow, setShadow] = createSignal<ShadowRoot>();
  onSettled(() => {
    if (host) setShadow(host.attachShadow({ mode: "open" }));
  });
  return (
    <>
      <div id="shadow-host" ref={(element) => (host = element)} />
      <Show when={shadow()}>
        {(root) => (
          <>
            <Portal mount={root()}>
              <Field.Root>
                <Field.Label
                  id="shadow-label"
                  nativeLabel={false}
                  render={(props) => <div {...props} />}
                >
                  Inside
                </Field.Label>
                <Field.Control id="shadow-control" />
              </Field.Root>
            </Portal>
            <Field.Root>
              <Portal mount={root()}>
                <Field.Label
                  id="shadow-outer-label"
                  nativeLabel={false}
                  render={(props) => <div {...props} />}
                >
                  Outside
                </Field.Label>
              </Portal>
              <Field.Control id="light-control" />
            </Field.Root>
          </>
        )}
      </Show>
    </>
  );
}

export default function FieldFixture() {
  const [validated, setValidated] = createSignal(0);
  const [bio, setBio] = createSignal("");
  return (
    <>
      <Field.Root id="name-field" validationMode="onBlur">
        <Field.Label id="name-label">Name</Field.Label>
        <Field.Control id="name" required minlength={3} />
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
        validate={validateLater}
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
      <Field.Root id="bio-field" validationMode="onChange">
        <Field.Label>Bio</Field.Label>
        <Field.Control
          id="bio"
          required
          minlength={5}
          render={(props) => <textarea {...props} />}
          onValueChange={(value) => setBio(value)}
        />
        <Field.Error id="bio-error" />
      </Field.Root>
      <p id="bio-value">{bio()}</p>
      <ShadowFields />
    </>
  );
}
