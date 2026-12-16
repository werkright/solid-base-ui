const MARGIN = 10;
const EDGE = 20;
const PADDING = 5;
const MIN_HEIGHT = 100;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

const ALIGNED_KEYS = ["top", "left", "height", "max-height"];

export function clearAlignment(positioner: HTMLElement, popup: HTMLElement) {
  for (const key of ALIGNED_KEYS) positioner.style.removeProperty(key);
  popup.style.removeProperty("--transform-origin");
}

function unsetTransforms(element: HTMLElement) {
  const saved = ["transform", "scale", "translate"].map(
    (key) => [key, element.style.getPropertyValue(key)] as const,
  );
  element.style.setProperty("transform", "none", "important");
  element.style.setProperty("scale", "1", "important");
  element.style.setProperty("translate", "0 0", "important");
  return () => {
    for (const [key, value] of saved)
      if (value) element.style.setProperty(key, value);
      else element.style.removeProperty(key);
  };
}

/**
 * Places the positioner over the trigger so the selected item's text lines up with the value text,
 * which anchor positioning cannot express. Returns false when the trigger is too close to an edge
 * or the popup would get too short, then the caller falls back to anchored placement.
 */
export function alignWithTrigger(options: {
  trigger: HTMLElement;
  positioner: HTMLElement;
  popup: HTMLElement;
  scroller: HTMLElement;
  value: HTMLElement | undefined;
  text: HTMLElement | undefined;
}): boolean {
  const { trigger, positioner, popup, scroller } = options;
  const viewportHeight = document.documentElement.clientHeight;
  const viewportWidth = document.documentElement.clientWidth;
  const anchor = trigger.getBoundingClientRect();
  if (anchor.top < EDGE || anchor.bottom > viewportHeight - EDGE) return false;
  const style = positioner.style;
  style.setProperty("--anchor-width", `${anchor.width}px`);
  style.setProperty("--anchor-height", `${anchor.height}px`);
  style.setProperty("--available-height", `${viewportHeight - 2 * MARGIN}px`);
  style.setProperty("--available-width", `${viewportWidth}px`);
  style.top = "0px";
  style.left = "0px";
  scroller.scrollTop = 0;
  const restore = unsetTransforms(popup);
  try {
    const box = positioner.getBoundingClientRect();
    let left = anchor.left;
    let idealTop = anchor.top;
    let textCenter: number | undefined;
    if (options.text && options.value) {
      const value = options.value.getBoundingClientRect();
      const text = options.text.getBoundingClientRect();
      left = value.left - (text.left - box.left);
      textCenter = text.top - box.top + text.height / 2;
      idealTop = value.top + value.height / 2 - textCenter;
    }
    const top = Math.max(idealTop, MARGIN);
    const scroll = top - idealTop;
    const height = Math.min(viewportHeight - MARGIN - top, box.height - scroll);
    if (height + 1 < Math.min(MIN_HEIGHT, box.height)) return false;
    style.left = `${clamp(left, PADDING, viewportWidth - PADDING - box.width)}px`;
    style.top = `${top}px`;
    style.height = `${height}px`;
    style.maxHeight = "none";
    // Popup padding or borders leave the scroller less room than the positioner, give it back.
    const missing = scroll - (scroller.scrollHeight - scroller.clientHeight);
    if (missing > 0.5) style.height = `${height - missing}px`;
    scroller.scrollTop = scroll;
    if (textCenter !== undefined && height > 0)
      popup.style.setProperty(
        "--transform-origin",
        `50% ${clamp(((textCenter - scroll) / height) * 100, 0, 100)}%`,
      );
    return true;
  } finally {
    restore();
  }
}
