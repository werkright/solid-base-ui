/**
 * Props for anything acting as a button, like Base UI's useButton: a native `<button>` by default,
 * or role="button" with keyboard activation when `nativeButton` is false. `focusableWhenDisabled`
 * keeps a disabled button in the tab order and swallows its activation.
 */
export function buttonProps(options: {
  disabled: () => boolean;
  focusableWhenDisabled?: () => boolean;
  native?: () => boolean;
  type?: () => string | undefined;
  /**
   * The user's props. When given, their activation handlers are called from here and only while
   * the button is enabled, so callers must omit `BUTTON_HANDLERS` from what they pass through.
   */
  props?: object;
}) {
  const user = (name: string, event: Event) => {
    const handler: unknown = options.props && Reflect.get(options.props, name);
    if (typeof handler === "function") handler(event);
    else if (Array.isArray(handler) && typeof handler[0] === "function")
      handler[0](handler[1], event);
  };
  const native = () => options.native?.() ?? true;
  const soft = () =>
    options.disabled() && (options.focusableWhenDisabled?.() ?? false);
  const block = (event: Event) => {
    if (!options.disabled()) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    return true;
  };
  return {
    get type() {
      return native() ? (options.type?.() ?? "button") : undefined;
    },
    get role() {
      return native() ? undefined : "button";
    },
    get tabindex() {
      if (native()) return soft() ? 0 : undefined;
      return options.disabled() && !soft() ? -1 : 0;
    },
    get disabled() {
      return native() && options.disabled() && !soft() ? true : undefined;
    },
    get "aria-disabled"() {
      return options.disabled() && (soft() || !native()) ? "true" : undefined;
    },
    onClick: (event: MouseEvent) => {
      if (!block(event)) user("onClick", event);
    },
    onMouseDown: (event: MouseEvent) => {
      if (!options.disabled()) user("onMouseDown", event);
    },
    onPointerDown: (event: PointerEvent) => {
      if (soft()) event.preventDefault();
      if (!options.disabled()) user("onPointerDown", event);
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (!options.disabled()) user("onKeyDown", event);
      if (event.target !== event.currentTarget) return;
      if (options.disabled()) {
        if (event.key !== "Tab") event.preventDefault();
        return;
      }
      if (native()) return;
      if (event.key === "Enter") {
        event.preventDefault();
        if (event.currentTarget instanceof HTMLElement)
          event.currentTarget.click();
      }
      if (event.key === " ") event.preventDefault();
    },
    onKeyUp: (event: KeyboardEvent) => {
      if (
        native() ||
        options.disabled() ||
        event.target !== event.currentTarget
      )
        return;
      if (event.key === " " && event.currentTarget instanceof HTMLElement)
        event.currentTarget.click();
    },
  };
}

/** Handlers `buttonProps` calls itself when it receives the user's props. */
export const BUTTON_HANDLERS = [
  "onClick",
  "onMouseDown",
  "onPointerDown",
  "onKeyDown",
  "onKeyUp",
] as const;
