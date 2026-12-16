import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, onCleanup } from "solid-js";
import type { BaseProps, TransitionStatus } from "./render";
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails,
} from "./state";

export type CollapsibleChangeReason = "trigger-press" | "none";
export type CollapsibleChangeDetails =
  ChangeEventDetails<CollapsibleChangeReason>;

type Size = { height: number; width: number };

const measure = (element: HTMLElement): Size => ({
  height: element.scrollHeight,
  width: element.scrollWidth,
});

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

async function animationsFinished(element: Element) {
  await nextFrame();
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished.catch(() => {})),
  );
}

/**
 * Open state of a collapsible panel, shared by Collapsible and every Accordion item. The panel
 * stays mounted while it closes, `size` is the measured pixel size while a size animation runs,
 * and `auto` otherwise so content can reflow.
 */
export function createCollapsible(options: {
  open: () => boolean | undefined;
  defaultOpen: () => boolean;
  onOpenChange: (open: boolean, details: CollapsibleChangeDetails) => void;
  disabled: () => boolean;
}) {
  const [open, setOpenValue] = createControllable<
    boolean,
    CollapsibleChangeReason
  >({
    value: options.open,
    defaultValue: options.defaultOpen,
    onChange: options.onOpenChange,
  });
  let panel: HTMLElement | undefined;
  let skipNextOpen = false;
  let token = 0;
  // The first derivation is the initial state, later ones are open changes.
  let statusDerived = false;
  let sizeDerived = false;
  // Derived in the same flush as `open`, so no frame shows the new open state with stale status.
  // Re-derives to true on open, stays true after a close until the exit animation ends.
  const [mounted, setMounted] = createSignal<boolean>(
    (previous) => open() || ((previous ?? false) && panel !== undefined),
  );
  const [transitionStatus, setTransitionStatus] =
    createSignal<TransitionStatus>(() => {
      const isOpen = open();
      if (!statusDerived) return void (statusDerived = true);
      return isOpen && !skipNextOpen ? "starting" : undefined;
    });
  // Measured while the panel still has its open layout, the close animation starts from it.
  const [size, setSize] = createSignal<Size | undefined>((previous) => {
    const isOpen = open();
    if (!sizeDerived) return void (sizeDerived = true);
    if (isOpen) return skipNextOpen ? undefined : previous;
    return panel ? measure(panel) : undefined;
  });
  // An initially open panel skips its keyframe open animation until it closed once.
  const preventOpenAnimation = createMemo<boolean>(
    (previous) => (previous ?? true) && open(),
  );
  const defaultPanelId = useId("collapsible-panel");
  const [panelIdSource, setPanelIdSource] = createSignal<
    () => string | undefined
  >(() => () => undefined);
  const panelId = () => panelIdSource()() ?? defaultPanelId;

  createEffect(
    () => open(),
    (isOpen, wasOpen) => {
      if (wasOpen === undefined) return;
      const current = ++token;
      if (isOpen && skipNextOpen) {
        skipNextOpen = false;
        return;
      }
      requestAnimationFrame(() => {
        if (current !== token) return;
        const element = panel;
        if (!element) {
          setSize(undefined);
          setTransitionStatus(undefined);
          if (!isOpen) setMounted(false);
          return;
        }
        if (isOpen) {
          setSize(measure(element));
          setTransitionStatus(undefined);
        } else {
          // Commits the pixel size, so the close transition starts from it and not from `auto`.
          void element.offsetHeight;
          setTransitionStatus("ending");
        }
        void animationsFinished(element).then(() => {
          if (current !== token) return;
          setSize(undefined);
          if (isOpen) return;
          setMounted(false);
          setTransitionStatus(undefined);
        });
      });
    },
  );

  const setOpen = (next: boolean, details: CollapsibleChangeDetails) =>
    setOpenValue(next, details);

  return {
    open,
    mounted,
    transitionStatus,
    size,
    preventOpenAnimation,
    disabled: options.disabled,
    panelId,
    defaultPanelId,
    setPanelIdSource,
    setOpen,
    toggle: (event: Event) =>
      setOpen(!open(), eventDetails("trigger-press", event)),
    setPanel: (element: HTMLElement | undefined) => (panel = element),
    /** `beforematch` from find in page: opens at once without motion, or hides again when refused. */
    reveal: (event: Event, element: HTMLElement) => {
      skipNextOpen = true;
      const opened = setOpen(true, eventDetails("none", event));
      if (!opened) skipNextOpen = false;
      // A refused or ignored open must hide the panel again after the browser measured the match.
      setTimeout(() =>
        requestAnimationFrame(() => {
          if (open()) return;
          skipNextOpen = false;
          element.setAttribute("hidden", "until-found");
        }),
      );
    },
  };
}

export type Collapsible = ReturnType<typeof createCollapsible>;

/** Panel wiring shared by Collapsible.Panel and Accordion.Panel. */
export function collapsiblePanelProps(
  collapsible: Collapsible,
  options: {
    id: () => string | undefined;
    hiddenUntilFound: () => boolean;
    cssVar: "collapsible" | "accordion";
  },
) {
  const hidden = () => !collapsible.open() && !collapsible.mounted();
  onCleanup(() => collapsible.setPanel(undefined));
  const onBeforeMatch = (event: Event) => {
    if (event.currentTarget instanceof HTMLElement)
      collapsible.reveal(event, event.currentTarget);
  };
  return {
    hidden,
    props: {
      get id() {
        return options.id() ?? collapsible.defaultPanelId;
      },
      get hidden() {
        if (!hidden()) return undefined;
        return options.hiddenUntilFound() ? "until-found" : true;
      },
      ref: (element: HTMLElement) => {
        collapsible.setPanel(element);
        collapsible.setPanelIdSource(() => options.id);
        element.addEventListener("beforematch", onBeforeMatch);
      },
      get style(): JSX.CSSProperties {
        const size = collapsible.size();
        return {
          [`--${options.cssVar}-panel-height`]: size
            ? `${size.height}px`
            : "auto",
          [`--${options.cssVar}-panel-width`]: size
            ? `${size.width}px`
            : "auto",
        };
      },
    },
  };
}

/** Base UI resolves the user's style first, so suppressing the mount animation still wins. */
export function withAnimationSuppressed<State>(
  style: BaseProps<State>["style"],
  suppress: () => boolean,
) {
  return (state: State) => {
    const user = typeof style === "function" ? style(state) : style;
    if (!suppress()) return user;
    if (typeof user === "string") return `${user};animation-name:none`;
    return { ...user, "animation-name": "none" };
  };
}
