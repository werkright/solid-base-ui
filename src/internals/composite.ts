export type Orientation = "horizontal" | "vertical";

const PREVIOUS: Record<Orientation, string> = {
  vertical: "ArrowUp",
  horizontal: "ArrowLeft",
};
const NEXT: Record<Orientation, string> = {
  vertical: "ArrowDown",
  horizontal: "ArrowRight",
};

const label = (item: HTMLElement) =>
  (item.dataset.label ?? item.textContent ?? "").trim().toLowerCase();

/** Moves focus between `items` like Base UI's composite list: arrows, Home and End, typeahead. */
export function createListNavigation(options: {
  items: () => HTMLElement[];
  orientation: () => Orientation;
  loop: () => boolean;
}) {
  let typed = "";
  let typedAt = 0;
  const focusAt = (index: number) => {
    const list = options.items();
    if (!list.length) return;
    const bounded = options.loop()
      ? (index + list.length) % list.length
      : Math.min(Math.max(index, 0), list.length - 1);
    list[bounded]?.focus({ preventScroll: false });
  };
  const current = () =>
    options.items().findIndex((item) => item === document.activeElement);
  return {
    first: () => focusAt(0),
    last: () => focusAt(options.items().length - 1),
    /** Returns true when the key was handled. */
    onKeyDown(event: KeyboardEvent) {
      const orientation = options.orientation();
      const index = current();
      if (event.key === NEXT[orientation])
        focusAt(index === -1 ? 0 : index + 1);
      else if (event.key === PREVIOUS[orientation])
        focusAt(index === -1 ? -1 : index - 1);
      else if (event.key === "Home") focusAt(0);
      else if (event.key === "End") focusAt(options.items().length - 1);
      else if (
        event.key.length === 1 &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        const now = event.timeStamp;
        typed =
          now - typedAt > 500
            ? event.key.toLowerCase()
            : typed + event.key.toLowerCase();
        typedAt = now;
        if (typed.trim() === "" && event.key === " ") return false;
        const list = options.items();
        const start = index + (typed.length === 1 ? 1 : 0);
        const match = [...list.slice(start), ...list.slice(0, start)].find(
          (item) => label(item).startsWith(typed),
        );
        match?.focus();
        return Boolean(match);
      } else return false;
      event.preventDefault();
      return true;
    },
  };
}

let locks = 0;
let previous = { overflow: "", gutter: "", padding: "" };

/**
 * Locks page scroll without a layout shift, counted so nested modals share one lock. The scrollbar's place becomes
 * padding, a kept gutter would leave a strip beside every overlay.
 */
export function lockScroll() {
  const root = document.documentElement;
  if (locks++ === 0) {
    const gutter = window.innerWidth - root.getBoundingClientRect().width;
    previous = {
      overflow: root.style.overflow,
      gutter: root.style.scrollbarGutter,
      padding: root.style.paddingRight,
    };
    root.style.scrollbarGutter = "auto";
    root.style.overflow = "hidden";
    if (gutter > 0) root.style.paddingRight = `${gutter}px`;
  }
  return () => {
    if (--locks > 0) return;
    root.style.overflow = previous.overflow;
    root.style.scrollbarGutter = previous.gutter;
    root.style.paddingRight = previous.padding;
  };
}
