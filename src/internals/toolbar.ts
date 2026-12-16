import { createContext } from "solid-js";

export type ToolbarContext = {
  disabled: () => boolean;
  orientation: () => "horizontal" | "vertical";
};

/** Shared with ToggleGroup, which joins the toolbar's focus group instead of starting its own. */
export const ToolbarContext = createContext<ToolbarContext | null>(null);

export const ToolbarGroupContext = createContext<{
  disabled: () => boolean;
} | null>(null);

/** What a ToggleGroup tells its toggles. */
export type ToggleGroupContext = {
  value: () => readonly string[];
  setGroupValue: (
    value: string,
    pressed: boolean,
    details: import("./state").ChangeEventDetails<"none">,
  ) => void;
  disabled: () => boolean;
};

export const ToggleGroupContext = createContext<ToggleGroupContext | null>(
  null,
);
