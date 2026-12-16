import {
  createContext,
  createMemo,
  createSignal,
  merge,
  onSettled,
  useContext,
} from "solid-js";

export type RovingOrientation = "horizontal" | "vertical" | "both";

type RovingItem = {
  element: HTMLElement;
  /** Skipped by arrow keys, like Base UI's disabled indices. */
  skip: () => boolean;
};

const byDocumentOrder = (a: RovingItem, b: RovingItem) =>
  a.element.compareDocumentPosition(b.element) &
  Node.DOCUMENT_POSITION_FOLLOWING
    ? -1
    : 1;

const isTextInput = (target: EventTarget | null): target is HTMLInputElement =>
  target instanceof HTMLInputElement &&
  !target.disabled &&
  target.selectionStart !== null;

/**
 * Base UI's composite root: one tab stop for a group of items, arrow keys move focus between them,
 * optionally Home and End. `active` is the item that holds the tab stop until focus moves (the
 * selected tab).
 */
export function createRoving(options: {
  orientation: () => RovingOrientation;
  loop: () => boolean;
  homeEnd: boolean;
  active?: () => HTMLElement | undefined;
}) {
  const [items, setItems] = createSignal<RovingItem[]>([]);
  // Re-derives to the active item whenever it changes, focus moves overwrite it.
  const [highlighted, setHighlighted] = createSignal<HTMLElement | undefined>(
    () => options.active?.(),
  );
  const tabStop = createMemo(() => {
    const list = items();
    const current = highlighted();
    const item = list.find((entry) => entry.element === current);
    if (item && !item.skip()) return item.element;
    return (list.find((entry) => !entry.skip()) ?? list[0])?.element;
  });

  return {
    tabStop,
    register(item: RovingItem) {
      setItems((list) => [...list, item].toSorted(byDocumentOrder));
      return () => setItems((list) => list.filter((entry) => entry !== item));
    },
    /** Props for an item element. */
    itemProps(element: () => HTMLElement | undefined) {
      return {
        get tabindex() {
          const stop = tabStop();
          const current = element();
          return current && stop === current ? 0 : -1;
        },
        onFocus: (event: FocusEvent) => {
          const target = event.currentTarget;
          if (target instanceof HTMLElement) setHighlighted(target);
          if (isTextInput(target))
            target.setSelectionRange(0, target.value.length);
        },
      };
    },
    onKeyDown(event: KeyboardEvent) {
      if (
        event.shiftKey ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        !(event.currentTarget instanceof HTMLElement)
      )
        return;
      const orientation = options.orientation();
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
      const right = rtl ? "ArrowLeft" : "ArrowRight";
      const left = rtl ? "ArrowRight" : "ArrowLeft";
      const forward =
        (orientation !== "vertical" && event.key === right) ||
        (orientation !== "horizontal" && event.key === "ArrowDown");
      const backward =
        (orientation !== "vertical" && event.key === left) ||
        (orientation !== "horizontal" && event.key === "ArrowUp");
      const home = options.homeEnd && event.key === "Home";
      const end = options.homeEnd && event.key === "End";
      if (!forward && !backward && !home && !end) return;
      // Inside a text field, arrows move the caret until it reaches the edge.
      const target = event.target;
      if (isTextInput(target)) {
        const start = target.selectionStart ?? 0;
        if (start !== target.selectionEnd) return;
        if (!backward && start < target.value.length) return;
        if (!forward && start > 0) return;
      }
      const list = items()
        .filter((entry) => !entry.skip() && entry.element.checkVisibility())
        .map((entry) => entry.element);
      if (!list.length) return;
      const index = list.indexOf(tabStop() ?? list[0]!);
      const last = list.length - 1;
      let next = index;
      if (home) next = 0;
      else if (end) next = last;
      else if (forward)
        next = index >= last ? (options.loop() ? 0 : last) : index + 1;
      else if (backward)
        next = index <= 0 ? (options.loop() ? last : 0) : index - 1;
      const element = list[next];
      if (next === index || !element) return;
      event.preventDefault();
      setHighlighted(element);
      element.focus();
    },
  };
}

export type Roving = ReturnType<typeof createRoving>;

export const RovingContext = createContext<Roving | null>(null);

/** Registers an item with the surrounding roving group, if there is one. */
export function useRovingItem(skip: () => boolean) {
  const roving = useContext(RovingContext);
  let element: HTMLElement | undefined;
  // Registered after render, a write from the ref would feed back into the item's own tabindex.
  onSettled(() =>
    roving && element ? roving.register({ element, skip }) : undefined,
  );
  if (!roving) return null;
  const itemProps = merge(
    roving.itemProps(() => element),
    {
      ref: (node: HTMLElement) => {
        element = node;
      },
    },
  );
  return {
    props: itemProps,
  };
}
