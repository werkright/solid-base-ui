import { Repeat, createSignal, createUniqueId, onCleanup } from "solid-js";
import { OTPField } from "@werkright/solid-base-ui/otp-field";
import styles from "./index.module.css";

const CODE_LENGTH = 6;

function normalizeRecoveryCode(value: string) {
  return value.toUpperCase();
}

function getInvalidClassName(
  invalidPulse: number,
  evenClassName: string,
  oddClassName: string,
) {
  if (invalidPulse === 0) {
    return "";
  }

  return invalidPulse % 2 === 0 ? evenClassName : oddClassName;
}

function useInvalidFeedback() {
  const [focusedIndex, setFocusedIndex] = createSignal(0);
  const [invalidPulse, setInvalidPulse] = createSignal(0);
  const [statusMessage, setStatusMessage] = createSignal("");
  let invalidTimeout: ReturnType<typeof setTimeout> | null = null;
  let skipClearOnNextValueChange = false;

  onCleanup(() => {
    if (invalidTimeout != null) {
      clearTimeout(invalidTimeout);
    }
  });

  function clearInvalidFeedback() {
    if (invalidTimeout != null) {
      clearTimeout(invalidTimeout);
      invalidTimeout = null;
    }

    setInvalidPulse(0);
    setStatusMessage("");
  }

  function handleValueChange() {
    if (skipClearOnNextValueChange) {
      skipClearOnNextValueChange = false;
      return;
    }

    clearInvalidFeedback();
  }

  function handleValueInvalid(value: string) {
    skipClearOnNextValueChange = true;
    setInvalidPulse((current) => current + 1);
    setStatusMessage(`Unsupported characters were ignored from ${value}.`);

    if (invalidTimeout != null) {
      clearTimeout(invalidTimeout);
    }

    invalidTimeout = setTimeout(() => {
      invalidTimeout = null;
      setInvalidPulse(0);
    }, 400);
  }

  return {
    activeInvalidIndex: () => (invalidPulse() > 0 ? focusedIndex() : -1),
    invalidPulse,
    statusMessage,
    setFocusedIndex,
    handleValueChange,
    handleValueInvalid,
  };
}

export default function OTPFieldCustomNormalizeDemo() {
  const id = createUniqueId();
  const descriptionId = `${id}-description`;
  const feedback = useInvalidFeedback();

  const invalidClassName = () =>
    getInvalidClassName(
      feedback.invalidPulse(),
      styles.InputInvalidB,
      styles.InputInvalidA,
    );

  return (
    <div class={styles.Field}>
      <label for={id} class={styles.Label}>
        Recovery code
      </label>
      <OTPField.Root
        id={id}
        length={CODE_LENGTH}
        validationType="alphanumeric"
        normalizeValue={normalizeRecoveryCode}
        onValueChange={feedback.handleValueChange}
        onValueInvalid={feedback.handleValueInvalid}
        aria-describedby={descriptionId}
        class={styles.Root}
      >
        <Repeat count={CODE_LENGTH}>
          {(index) => (
            <OTPField.Input
              class={`${styles.Input} ${feedback.activeInvalidIndex() === index ? invalidClassName() : ""}`.trim()}
              aria-label={
                index === 0
                  ? undefined
                  : `Character ${index + 1} of ${CODE_LENGTH}`
              }
              onFocus={() => {
                feedback.setFocusedIndex(index);
              }}
            />
          )}
        </Repeat>
      </OTPField.Root>
      <p id={descriptionId} class={styles.Description}>
        Letters and digits only. Letters are converted to uppercase.
      </p>
      <span aria-live="polite" class={styles.ScreenReaderOnly}>
        {feedback.statusMessage()}
      </span>
    </div>
  );
}
