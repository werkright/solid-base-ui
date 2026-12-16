import { createContext } from "solid-js";
import type { LabelScope } from "../internals/form";
import type { ChangeEventDetails } from "../internals/state";

export type CheckboxGroupChangeEventDetails = ChangeEventDetails<"none">;

export type CheckboxGroupContext = {
  value: () => string[];
  setValue: (value: string[], details: CheckboxGroupChangeEventDetails) => void;
  allValues: () => string[] | undefined;
  disabled: () => boolean;
  /** The label scope the group claimed, checkboxes in it leave the control id alone. */
  scope: LabelScope | undefined;
  parent: {
    checked: () => boolean;
    indeterminate: () => boolean;
    ariaControls: () => string | undefined;
    toggle: (details: CheckboxGroupChangeEventDetails) => void;
    childChange: (
      value: string,
      checked: boolean,
      details: CheckboxGroupChangeEventDetails,
    ) => void;
    registerChild: (
      value: string,
      id: () => string,
      disabled: () => boolean,
    ) => () => void;
  };
};

export const CheckboxGroupContext = createContext<CheckboxGroupContext | null>(
  null,
);
