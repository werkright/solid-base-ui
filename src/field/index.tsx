import type { JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createUniqueId,
  omit,
  useContext,
  type ParentProps,
} from "solid-js";
import { dataAttr } from "../utils/data";

type FieldContext = {
  controlId: string;
  descriptionId: string;
  errorId: string;
  invalid: () => boolean;
  disabled: () => boolean;
};

const FieldContext = createContext<FieldContext | null>(null);

/** The Field around a control, if any. Input and Select read it for ids and states. */
export const useField = () => useContext(FieldContext);

type RootProps = JSX.IntrinsicElements["div"] & {
  invalid?: boolean;
  disabled?: boolean;
};

function Root(props: RootProps) {
  const rest = omit(props, "invalid", "disabled");
  const id = createUniqueId();
  const context: FieldContext = {
    controlId: `${id}-control`,
    descriptionId: `${id}-description`,
    errorId: `${id}-error`,
    invalid: () => props.invalid ?? false,
    disabled: () => props.disabled ?? false,
  };
  return (
    <FieldContext value={context}>
      <div
        {...rest}
        data-invalid={dataAttr(props.invalid)}
        data-disabled={dataAttr(props.disabled)}
      />
    </FieldContext>
  );
}

function Label(props: JSX.IntrinsicElements["label"]) {
  const field = useField();
  return <label for={field?.controlId} {...props} />;
}

function Description(props: JSX.IntrinsicElements["p"]) {
  const field = useField();
  return <p id={field?.descriptionId} {...props} />;
}

/** Shown only while the field is invalid, announced to screen readers. */
function Error(props: ParentProps<JSX.IntrinsicElements["p"]>) {
  const field = useField();
  return (
    <Show when={field?.invalid()}>
      <p id={field?.errorId} role="alert" {...props} />
    </Show>
  );
}

export const Field = { Root, Label, Description, Error };
