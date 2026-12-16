import { createSignal, createUniqueId } from "solid-js";

export type ChangeEventDetails<Reason extends string = string> = {
  reason: Reason;
  event: Event;
  trigger: Element | undefined;
  cancel: () => void;
  allowPropagation: () => void;
  readonly isCanceled: boolean;
  readonly isPropagationAllowed: boolean;
};

export function eventDetails<Reason extends string>(
  reason: Reason,
  event: Event = new Event("base-ui"),
  trigger?: Element,
): ChangeEventDetails<Reason> {
  let canceled = false;
  let propagate = false;
  return {
    reason,
    event,
    trigger,
    cancel: () => (canceled = true),
    allowPropagation: () => (propagate = true),
    get isCanceled() {
      return canceled;
    },
    get isPropagationAllowed() {
      return propagate;
    },
  };
}

/**
 * Base UI's controlled or uncontrolled value: `value` wins when given, otherwise local state.
 * The change callback runs first and may cancel through `details.cancel()`.
 */
export function createControllable<T, Reason extends string = string>(options: {
  value: () => T | undefined;
  defaultValue: () => T;
  onChange?: (value: T, details: ChangeEventDetails<Reason>) => void;
}) {
  const [local, setLocal] = createSignal<T>(() => options.defaultValue());
  const value = () => {
    const controlled = options.value();
    return controlled === undefined ? local() : controlled;
  };
  const set = (next: T, details: ChangeEventDetails<Reason>) => {
    options.onChange?.(next, details);
    if (details.isCanceled) return false;
    setLocal(() => next);
    return true;
  };
  return [value, set] as const;
}

export const useId = (prefix = "base-ui") =>
  `${prefix}-${createUniqueId().replace(/[^\w-]/g, "")}`;
