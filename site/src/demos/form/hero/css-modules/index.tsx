import { createSignal } from "solid-js";
import { Field } from "@werkright/solid-base-ui/field";
import { Form } from "@werkright/solid-base-ui/form";
import { Button } from "@werkright/solid-base-ui/button";
import styles from "./index.module.css";

export default function ExampleForm() {
  const [errors, setErrors] = createSignal({});
  const [loading, setLoading] = createSignal(false);

  return (
    <Form
      class={styles.Form}
      errors={errors()}
      onSubmit={(event) => {
        event.preventDefault();
        if (!(event.currentTarget instanceof HTMLFormElement)) return;
        const formData = new FormData(event.currentTarget);
        const value = String(formData.get("url") ?? "");

        setLoading(true);
        submitForm(value).then((response) => {
          const serverErrors = {
            url: response.error,
          };

          setErrors(serverErrors);
          setLoading(false);
        });
      }}
    >
      <Field.Root name="url" class={styles.Field}>
        <Field.Label class={styles.Label}>Homepage</Field.Label>
        <Field.Control
          type="url"
          required
          defaultValue="https://example.com"
          placeholder="https://example.com"
          pattern="https?://.*"
          class={styles.Input}
        />
        <Field.Error class={styles.Error} />
      </Field.Root>
      <Button
        type="submit"
        disabled={loading()}
        focusableWhenDisabled
        class={styles.Button}
      >
        Submit
      </Button>
    </Form>
  );
}

async function submitForm(value: string) {
  await new Promise((resolve) => {
    setTimeout(resolve, 1000);
  });

  try {
    const url = new URL(value);

    if (url.hostname.endsWith("example.com")) {
      return { error: "The example domain is not allowed" };
    }
  } catch {
    return { error: "This is not a valid URL" };
  }

  return { success: true };
}
