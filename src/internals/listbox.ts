import type { JSX } from "@solidjs/web";

export type InteractionType = "mouse" | "touch" | "pen" | "keyboard";

/** Base UI's `initialFocus` and `finalFocus`: a boolean, an element or ref, or a function of the interaction type. */
export type FocusTarget =
  | boolean
  | HTMLElement
  | { current: HTMLElement | null }
  | ((type: InteractionType) => boolean | HTMLElement | null | void)
  | undefined;

/** What a close request leaves for the moment the popup finished closing. */
export type Closing = {
  hold: Animation | undefined;
  type: InteractionType;
  hadFocus: boolean;
};

export function interactionType(event: Event | undefined): InteractionType {
  if (typeof PointerEvent !== "undefined" && event instanceof PointerEvent)
    return event.pointerType === "touch" || event.pointerType === "pen"
      ? event.pointerType
      : "mouse";
  if (event instanceof MouseEvent)
    return event.detail === 0 ? "keyboard" : "mouse";
  return "keyboard";
}

/** The element to focus, `true` for the default, `false` to leave focus alone. */
export function resolveFocusTarget(
  target: FocusTarget,
  type: InteractionType,
): HTMLElement | boolean {
  const resolved = typeof target === "function" ? target(type) : target;
  if (resolved === undefined) return typeof target !== "function";
  if (resolved === null) return false;
  if (typeof resolved === "boolean" || resolved instanceof HTMLElement)
    return resolved;
  return resolved.current ?? false;
}

/**
 * Applies `finalFocus` after the popup store returned focus to the trigger: another element takes
 * it, or `false` hands it back to the body like a popup that never returned focus.
 */
export function applyFinalFocus(
  target: FocusTarget,
  closing: { type: InteractionType; hadFocus: boolean },
  trigger: HTMLElement | undefined,
) {
  if (target === undefined || target === true || !closing.hadFocus) return;
  const resolved = resolveFocusTarget(target, closing.type);
  if (resolved instanceof HTMLElement) resolved.focus({ preventScroll: true });
  else if (!resolved && trigger && document.activeElement === trigger)
    trigger.blur();
}

export const VISUALLY_HIDDEN: JSX.CSSProperties = {
  "clip-path": "inset(50%)",
  overflow: "hidden",
  "white-space": "nowrap",
  border: "0",
  padding: "0",
  width: "1px",
  height: "1px",
  margin: "0",
  position: "fixed",
  top: "0",
  left: "0",
};

export const VISUALLY_HIDDEN_INPUT: JSX.CSSProperties = {
  ...VISUALLY_HIDDEN,
  margin: "-1px",
  position: "absolute",
  top: undefined,
  left: undefined,
};

/** Clip path of a full screen layer with the trigger cut out of it. */
export function cutoutClipPath(cutout: Element | undefined) {
  if (!cutout) return undefined;
  const rect = cutout.getBoundingClientRect();
  return `polygon(0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${rect.left}px ${rect.top}px,${rect.left}px ${rect.bottom}px,${rect.right}px ${rect.bottom}px,${rect.right}px ${rect.top}px,${rect.left}px ${rect.top}px)`;
}
