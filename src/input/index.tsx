import type { JSX } from "@solidjs/web";
import { useField } from "../field";
import { dataAttr } from "../utils/data";

/** A native input wired to its Field: id, description, invalid and disabled states. */
export function Input(props: JSX.IntrinsicElements["input"]) {
  const field = useField();
  return (
    <input
      id={field?.controlId}
      aria-describedby={
        field ? `${field.descriptionId} ${field.errorId}` : undefined
      }
      aria-invalid={field?.invalid() ? "true" : undefined}
      disabled={field?.disabled()}
      data-invalid={dataAttr(field?.invalid())}
      data-disabled={dataAttr(field?.disabled() || props.disabled === true)}
      {...props}
    />
  );
}
