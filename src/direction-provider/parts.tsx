import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";

export type TextDirection = "ltr" | "rtl";

const DirectionContext = createContext<{
  direction: () => TextDirection;
} | null>(null);

export type DirectionProviderProps = {
  children?: JSX.Element;
  /** @default 'ltr' */
  direction?: TextDirection;
};

/** Enables RTL behavior for Base UI components. */
export function Provider(props: DirectionProviderProps) {
  return (
    <DirectionContext value={{ direction: () => props.direction ?? "ltr" }}>
      {props.children}
    </DirectionContext>
  );
}

export namespace Provider {
  export type Props = DirectionProviderProps;
  export type State = Record<string, never>;
}

/** An accessor of the current text direction, `ltr` outside a provider. */
export function useDirection(): () => TextDirection {
  const context = useContext(DirectionContext);
  return () => context?.direction() ?? "ltr";
}
