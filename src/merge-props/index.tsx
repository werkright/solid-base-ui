import { mergeProps as mergeTwo, type BaseUIEvent } from "../internals/render";

type PropsInput<T> = T | ((merged: T) => T) | undefined;

/**
 * Base UI's mergeProps: later props win, event handlers chain (the later one runs first and may call
 * `event.preventBaseUIHandler()`), refs compose, `class` and `style` combine. A function receives the
 * props merged so far and returns the next ones.
 */
export function mergeProps<T extends object = Record<string, unknown>>(
  ...inputs: PropsInput<T>[]
): T {
  let merged: T = Object.create(null);
  for (const input of inputs) {
    if (!input) continue;
    merged =
      typeof input === "function" ? input(merged) : mergeTwo(merged, input);
  }
  return merged;
}

export const mergePropsN = <T extends object = Record<string, unknown>>(
  inputs: PropsInput<T>[],
) => mergeProps<T>(...inputs);

/** Adds `preventBaseUIHandler()` to an event, for handlers called outside `mergeProps`. */
export function makeEventPreventable<E extends Event>(
  event: E,
): BaseUIEvent<E> {
  const preventable = Object.assign(event, {
    baseUIHandlerPrevented: false,
    preventBaseUIHandler: () => {
      preventable.baseUIHandlerPrevented = true;
    },
  });
  return preventable;
}

/** Joins two class strings, the user's (`theirClassName`) first like Base UI. */
export function mergeClassNames(
  ourClassName: string | undefined,
  theirClassName: string | undefined,
) {
  if (!theirClassName) return ourClassName;
  return ourClassName ? `${theirClassName} ${ourClassName}` : theirClassName;
}
