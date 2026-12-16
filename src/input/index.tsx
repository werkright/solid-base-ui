import { Field } from "../field";

/** A native input that works with Field, Base UI's Input is Field.Control. */
export function Input(props: Input.Props) {
  return <Field.Control {...props} />;
}

export namespace Input {
  export type Props = Field.Control.Props;
  export type State = Field.Control.State;
  export type ChangeEventReason = Field.Control.ChangeEventReason;
  export type ChangeEventDetails = Field.Control.ChangeEventDetails;
}
