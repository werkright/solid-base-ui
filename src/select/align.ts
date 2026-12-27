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
  // WebKit lets a running animation override the important inline values, so delay it out of effect.
  const timings = element
    .getAnimations()
    .flatMap((animation) =>
      animation.effect
        ? [[animation.effect, animation.effect.getTiming()] as const]
        : [],
    );
  for (const [effect] of timings)
    effect.updateTiming({ delay: 1e9, fill: "none" });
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
    for (const [effect, timing] of timings)
      effect.updateTiming({ delay: timing.delay, fill: timing.fill });
  };
}

/**
 * Places the positioner over the trigger so the selected item's text lines up with the value text,
 * which anchor positioning cannot express. Returns false when the trigger is too close to an edge,
 * the popup would get too short or it would be cut although it fits whole above the trigger, then
 * the caller falls back to anchored placement.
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
    // WebKit only scrolls to whole pixels, so the scroll is rounded and the top takes the fraction.
    const scroll = Math.max(0, Math.ceil(MARGIN - idealTop));
    const top = idealTop + scroll;
    const height = Math.min(viewportHeight - MARGIN - top, box.height - scroll);
    if (height + 1 < Math.min(MIN_HEIGHT, box.height)) return false;
    // Cut off at the bottom although it fits whole above the trigger, then it goes there.
    if (
      scroll === 0 &&
      height + 1 < box.height &&
      box.height <= anchor.top - 2 * MARGIN
    )
      return false;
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

const maxHeightOf = (element: HTMLElement) => {
  const value = getComputedStyle(element).maxHeight;
  return value.endsWith("px")
    ? Number.parseFloat(value) || Number.POSITIVE_INFINITY
    : Number.POSITIVE_INFINITY;
};

/**
 * Turns scrolling of an aligned popup into growth, like Base UI: a popup pinned to the top margin
 * grows down while scrolled up, one reaching the bottom margin grows up while scrolled down.
 * Returns true once it cannot grow any further.
 */
export function growAligned(
  positioner: HTMLElement,
  popup: HTMLElement,
  scroller: HTMLElement,
): boolean {
  const viewportHeight = document.documentElement.clientHeight;
  const box = positioner.getBoundingClientRect();
  const limit = Math.min(maxHeightOf(popup), viewportHeight - 2 * MARGIN);
  const room = limit - box.height;
  if (room <= 1) return true;
  const max = scroller.scrollHeight - scroller.clientHeight;
  const style = positioner.style;
  let grow = 0;
  if (box.top <= MARGIN + 1 && box.bottom < viewportHeight - MARGIN - 1) {
    grow = Math.min(max - scroller.scrollTop, room);
    if (grow <= 0) return false;
    style.height = `${box.height + grow}px`;
    scroller.scrollTop = scroller.scrollHeight - scroller.clientHeight;
  } else if (
    box.bottom >= viewportHeight - MARGIN - 1 &&
    box.top > MARGIN + 1
  ) {
    const scrolled = scroller.scrollTop;
    grow = Math.min(scrolled, box.top - MARGIN, room);
    if (grow <= 0) return false;
    style.top = `${box.top - grow}px`;
    style.height = `${box.height + grow}px`;
    scroller.scrollTop = scrolled - grow;
  } else return true;
  return room - grow <= 1;
}
