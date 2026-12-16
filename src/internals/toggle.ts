import { flush } from "solid-js";
import { fieldAttributes, type FieldContext, type FieldState } from "./field";
import { clickInput, submitOnEnter } from "./form";

/**
 * Props for the visible part of a checkbox, switch or radio, like Base UI's useButton with
 * `native` false by default: the click goes to the hidden input, Space activates on key up and
 * Enter submits the form instead of toggling (radios ignore it).
 */
export function toggleProps(options: {
  field: FieldContext | null;
  disabled: () => boolean;
  readOnly: () => boolean;
  native: () => boolean;
  input: () => HTMLInputElement | undefined;
  enterSubmits: boolean;
  /** Radios in a group leave touched and blur validation to the group. */
  ownBlur: () => boolean;
  /** The user's props, their `BUTTON_HANDLERS` run from here and only while enabled. */
  props: object;
}) {
  const user = (name: string, event: Event) => {
    if (options.disabled()) return;
    const handler: unknown = Reflect.get(options.props, name);
    if (typeof handler === "function") handler(event);
    else if (Array.isArray(handler) && typeof handler[0] === "function")
      handler[0](handler[1], event);
  };
  return {
    get type() {
      return options.native() ? "button" : undefined;
    },
    get tabindex() {
      return options.native() ? undefined : options.disabled() ? -1 : 0;
    },
    get disabled() {
      return options.native() && options.disabled() ? true : undefined;
    },
    get "aria-disabled"() {
      return !options.native() && options.disabled() ? "true" : undefined;
    },
    onMouseDown: (event: MouseEvent) => user("onMouseDown", event),
    onPointerDown: (event: PointerEvent) => user("onPointerDown", event),
    onClick: (event: MouseEvent) => {
      user("onClick", event);
      if (event.defaultPrevented || options.disabled() || options.readOnly())
        return;
      event.preventDefault();
      clickInput(options.input(), event);
    },
    onKeyDown: (event: KeyboardEvent) => {
      user("onKeyDown", event);
      if (event.defaultPrevented || event.target !== event.currentTarget)
        return;
      if (event.key === " " && !options.native()) event.preventDefault();
      if (event.key !== "Enter") return;
      event.preventDefault();
      if (options.enterSubmits) submitOnEnter(options.input()?.form);
    },
    onKeyUp: (event: KeyboardEvent) => {
      user("onKeyUp", event);
      if (
        event.defaultPrevented ||
        event.key !== " " ||
        options.native() ||
        options.disabled() ||
        event.target !== event.currentTarget ||
        !(event.currentTarget instanceof HTMLElement)
      )
        return;
      event.currentTarget.click();
    },
    onFocus: () => {
      if (!options.disabled()) options.field?.setFocused(true);
    },
    onBlur: () => {
      if (!options.ownBlur()) return;
      const field = options.field;
      if (!field || options.disabled()) return;
      field.setTouched(true);
      field.setFocused(false);
      if (field.validationMode() === "onBlur") field.validate();
    },
  };
}

/**
 * Click handler for the hidden input. The browser toggles it, `change` returns false when the
 * change was canceled, which undoes the toggle. Afterwards the input follows the state, like a
 * React controlled input.
 */
export function inputClick(options: {
  blocked: () => boolean;
  change: (checked: boolean, event: MouseEvent) => boolean;
  checked: () => boolean;
}) {
  return (event: MouseEvent) => {
    // A click forwarded by the root must not reach ancestors twice.
    event.stopPropagation();
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    if (options.blocked() || !options.change(input.checked, event)) {
      event.preventDefault();
      return;
    }
    // The bound `checked` owns the input: undo the browser's toggle, then apply the new state.
    input.checked = options.checked();
    flush();
  };
}

/** Data attributes of checkbox, switch and radio parts. */
export const checkedAttributes = (
  state: FieldState & {
    checked: boolean;
    readOnly: boolean;
    required: boolean;
  },
  indeterminate = false,
) => ({
  ...Object.fromEntries(
    Object.entries(fieldAttributes).map(([key, read]) => [key, read(state)]),
  ),
  "data-checked": !indeterminate && state.checked,
  "data-unchecked": !indeterminate && !state.checked,
  "data-indeterminate": indeterminate,
  "data-readonly": state.readOnly,
  "data-required": state.required,
});
