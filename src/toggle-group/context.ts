import { createContext, useContext } from "solid-js";

export type ToggleGroupContext = {
  isPressed: (value: string) => boolean;
  toggle: (value: string) => void;
  disabled: () => boolean;
};

export const ToggleGroupContext = createContext<ToggleGroupContext | null>(
  null,
);
export const useToggleGroup = () => useContext(ToggleGroupContext);
