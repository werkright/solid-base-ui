import { createContext, useContext } from "solid-js";

/** Base UI's Field state, shared by Field parts and every control placed inside a Field.Root. */
export type FieldState = {
  disabled: boolean;
  touched: boolean;
  dirty: boolean;
  /** `null` until the field has been validated. */
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
};

export type ValidationMode = "onSubmit" | "onBlur" | "onChange";

/**
 * What Field.Root provides. Controls (Input, Checkbox, Radio, Switch, Select, Combobox, NumberField,
 * Slider, OTP field and so on) read it through `useField()`, which is `null` outside a Field.
 */
export type FieldContext = {
  name: () => string | undefined;
  disabled: () => boolean;
  /** The `invalid` prop of Field.Root, or the result of validation. */
  invalid: () => boolean;
  validationMode: () => ValidationMode;
  /** Getters over the current state, so reads stay reactive. */
  state: FieldState;
  /** The id the control element must use, so Field.Label's `for` and aria wiring match. */
  controlId: () => string;
  labelId: () => string | undefined;
  /** Space separated ids of Field.Description and the visible Field.Error. */
  describedBy: () => string | undefined;
  setTouched: (touched: boolean) => void;
  setDirty: (dirty: boolean) => void;
  setFilled: (filled: boolean) => void;
  setFocused: (focused: boolean) => void;
  /**
   * The control registers its focusable element (for native constraint validation and focusing
   * on a failed submit) and an accessor for its value. Returns an unregister function.
   */
  registerControl: (control: {
    element: () => HTMLElement | undefined;
    value: () => unknown;
  }) => () => void;
  /** Runs validation now, controls call it on blur or change depending on `validationMode`. */
  validate: () => void;
};

export const FieldContext = createContext<FieldContext | null>(null);

export const useField = () => useContext(FieldContext);

/** Data attributes every control inside a Field carries, like Base UI's field state mapping. */
export const fieldAttributes = {
  "data-disabled": (state: FieldState) => state.disabled,
  "data-touched": (state: FieldState) => state.touched,
  "data-dirty": (state: FieldState) => state.dirty,
  "data-valid": (state: FieldState) => state.valid === true,
  "data-invalid": (state: FieldState) => state.valid === false,
  "data-filled": (state: FieldState) => state.filled,
  "data-focused": (state: FieldState) => state.focused,
};
