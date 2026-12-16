import { isServer } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createSignal,
  isHydrating,
  onSettled,
} from "solid-js";

export type UseMediaQueryOptions = {
  /** What the server and the hydration pass return without `ssrMatchMedia`. @default false */
  defaultMatches?: boolean;
  /** Your own `matchMedia`, for an iframe's window. */
  matchMedia?: typeof window.matchMedia;
  /** Reads the live value during hydration too, for values used only on the client. @default false */
  noSsr?: boolean;
  /** `matchMedia` used when rendering on the server. */
  ssrMatchMedia?: (query: string) => { matches: boolean };
};

/**
 * Whether a media query matches, as an accessor that follows the query list's `change` events.
 * Like Base UI's useSyncExternalStore version, hydration renders the server value first.
 */
export function useMediaQuery(
  query: string | (() => string),
  options: UseMediaQueryOptions = {},
): () => boolean {
  const resolved = () =>
    (typeof query === "function" ? query() : query).replace(/^@media( ?)/m, "");
  const media = () =>
    options.matchMedia ??
    (isServer || typeof window.matchMedia !== "function"
      ? undefined
      : window.matchMedia.bind(window));
  const serverValue = () => {
    const custom = options.matchMedia;
    if (options.noSsr && custom) return custom(resolved()).matches;
    return options.ssrMatchMedia
      ? options.ssrMatchMedia(resolved()).matches
      : (options.defaultMatches ?? false);
  };
  const [version, setVersion] = createSignal(0);
  const [hydrated, setHydrated] = createSignal(!isHydrating());
  onSettled(() => {
    setHydrated(true);
  });
  const list = createMemo(() => {
    const match = isServer ? undefined : media();
    return match ? match(resolved()) : null;
  });
  const onChange = () => setVersion((value) => value + 1);
  createEffect(list, (current) => {
    if (!current) return;
    current.addEventListener("change", onChange);
    return () => current.removeEventListener("change", onChange);
  });
  return createMemo(() => {
    if (isServer) return serverValue();
    version();
    const current = list();
    if (!current) return options.defaultMatches ?? false;
    if (!hydrated() && !options.noSsr) return serverValue();
    return current.matches;
  });
}

export namespace useMediaQuery {
  export type Options = UseMediaQueryOptions;
  export type State = Record<string, never>;
}
