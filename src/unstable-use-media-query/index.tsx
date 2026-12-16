import { createEffect, createMemo, createSignal } from "solid-js";

export type UseMediaQueryOptions = {
  /** What the server returns without `ssrMatchMedia`. @default false */
  defaultMatches?: boolean;
  /** Your own `matchMedia`, for an iframe's window. */
  matchMedia?: typeof window.matchMedia;
  /** Kept for API parity, the client always reads the live value. @default false */
  noSsr?: boolean;
  /** `matchMedia` used when rendering on the server. */
  ssrMatchMedia?: (query: string) => { matches: boolean };
};

/** Whether a media query matches, as an accessor that follows the query list's `change` events. */
export function useMediaQuery(
  query: string | (() => string),
  options: UseMediaQueryOptions = {},
): () => boolean {
  const resolved = () =>
    (typeof query === "function" ? query() : query).replace(/^@media( ?)/m, "");
  const [version, setVersion] = createSignal(0);
  const list = createMemo(() => {
    const media =
      options.matchMedia ??
      (typeof window === "undefined"
        ? undefined
        : window.matchMedia.bind(window));
    return media ? media(resolved()) : null;
  });
  const onChange = () => setVersion((value) => value + 1);
  createEffect(list, (current) => {
    if (!current) return;
    current.addEventListener("change", onChange);
    return () => current.removeEventListener("change", onChange);
  });
  return createMemo(() => {
    version();
    const current = list();
    if (current) return current.matches;
    return options.ssrMatchMedia
      ? options.ssrMatchMedia(resolved()).matches
      : (options.defaultMatches ?? false);
  });
}

export namespace useMediaQuery {
  export type Options = UseMediaQueryOptions;
  export type State = Record<string, never>;
}
