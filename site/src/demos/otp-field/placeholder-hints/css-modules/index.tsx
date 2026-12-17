import { Repeat, createUniqueId } from "solid-js";
import { OTPField } from "@werkright/solid-base-ui/otp-field";
import styles from "./index.module.css";

const CODE_LENGTH = 6;

export default function OTPFieldFocusedPlaceholderDemo() {
  const id = createUniqueId();
  const descriptionId = `${id}-description`;

  return (
    <div class={styles.Field}>
      <label for={id} class={styles.Label}>
        Verification code
      </label>
      <OTPField.Root
        id={id}
        length={CODE_LENGTH}
        aria-describedby={descriptionId}
        class={styles.Root}
      >
        <Repeat count={CODE_LENGTH}>
          {(index) => (
            <OTPField.Input
              class={styles.Input}
              placeholder="•"
              aria-label={
                index === 0
                  ? undefined
                  : `Character ${index + 1} of ${CODE_LENGTH}`
              }
            />
          )}
        </Repeat>
      </OTPField.Root>
      <p id={descriptionId} class={styles.Description}>
        Placeholder hints can stay visible until the active slot is focused.
      </p>
    </div>
  );
}
