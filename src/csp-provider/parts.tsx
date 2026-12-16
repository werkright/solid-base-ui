import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";

export type CSPContextValue = {
  readonly nonce?: string;
  readonly disableStyleElements?: boolean;
};

const CSPContext = createContext<CSPContextValue | null>(null);

export type CSPProviderProps = {
  children?: JSX.Element;
  /** The nonce value to apply to inline `<style>` and `<script>` tags. */
  nonce?: string;
  /** Whether inline `<style>` elements created by Base UI components should not be rendered. */
  disableStyleElements?: boolean;
};

/** Provides a default Content Security Policy configuration for parts that render inline `<style>` or `<script>`. */
export function CSPProvider(props: CSPProviderProps) {
  const value: CSPContextValue = {
    get nonce() {
      return props.nonce;
    },
    get disableStyleElements() {
      return props.disableStyleElements;
    },
  };
  return <CSPContext value={value}>{props.children}</CSPContext>;
}

export namespace CSPProvider {
  export type Props = CSPProviderProps;
  export type State = Record<string, never>;
}

/** Reads the nearest CSPProvider, an empty value outside one. */
export const useCSPContext = (): CSPContextValue =>
  useContext(CSPContext) ?? {};
