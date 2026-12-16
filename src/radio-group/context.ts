import { createContext } from "solid-js";
import type { ChangeEventDetails } from "../internals/state";

export type RadioGroupChangeEventDetails = ChangeEventDetails<"none">;

export type RegisteredRadio = {
  element: () => HTMLElement | undefined;
  value: () => unknown;
  disabled: () => boolean;
};

export type RadioGroupContext = {
  value: () => unknown;
  /** Returns false when the change was canceled. */
  setValue: (value: unknown, details: RadioGroupChangeEventDetails) => boolean;
  disabled: () => boolean;
  readOnly: () => boolean;
  required: () => boolean;
  name: () => string | undefined;
  form: () => string | undefined;
  /** The radio in the tab order: the checked one, else the first enabled one. */
  tabStop: () => HTMLElement | undefined;
  register: (radio: RegisteredRadio) => () => void;
};

export const RadioGroupContext = createContext<RadioGroupContext | null>(null);
