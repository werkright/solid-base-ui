import { Portal as DomPortal, type JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createEffect,
  createSignal,
  omit,
  useContext,
} from "solid-js";
import {
  anchoredStyle,
  animationsFinished,
  createTransition,
} from "../internals/anchored-popup";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { createListNavigation } from "../internals/composite";
import {
  createDismiss,
  createHoverIntent,
  tabbables,
} from "../internals/hover-intent";
import {
  Portal as PopupPortal,
  createPopupStore,
  type PortalProps,
  type PortalState,
  type Align,
  type OpenChangeReason,
  type PopupStore,
  type PositionerOptions,
  type Side,
} from "../internals/popup";
import {
  dataAttributes,
  openAttributes,
  renderElement,
  transitionAttributes,
  type BaseProps,
  type TransitionStatus,
} from "../internals/render";
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails as BaseDetails,
} from "../internals/state";

const OPEN_DELAY = 50;
const CLOSE_DELAY = 50;
const PATIENT_CLICK = 500;
const TRIGGER_ATTRIBUTE = "data-base-ui-navigation-menu-trigger";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Direction = "left" | "right" | "up" | "down";
type Orientation = "horizontal" | "vertical";
type HoverIntent = ReturnType<typeof createHoverIntent>;

export type RootChangeEventReason = OpenChangeReason | "link-press";
export type RootChangeEventDetails = BaseDetails<RootChangeEventReason> & {
  /** Base UI keeps the popup mounted until `actions.unmount()`. Here it always stays mounted, so this does nothing. */
  preventUnmountOnClose: () => void;
};
export type RootActions = { close: () => void; unmount: () => void };

// Focus stays where it is when the menu closes for these reasons.
const KEEP_FOCUS = new Set<RootChangeEventReason>([
  "trigger-hover",
  "outside-press",
  "focus-out",
]);

type NavContext = {
  store: PopupStore;
  parent: NavContext | null;
  nested: boolean;
  value: () => unknown;
  current: () => unknown;
  open: () => boolean;
  setValue: (
    next: unknown,
    details: BaseDetails<RootChangeEventReason>,
  ) => void;
  orientation: () => Orientation;
  delay: () => number;
  closeDelay: () => number;
  activeTrigger: () => HTMLElement | undefined;
  anchorName: string;
  direction: () => Direction | null;
  root: () => HTMLElement | undefined;
  viewport: () => HTMLElement | undefined;
  setViewport: (element: HTMLElement) => void;
  viewportId: string;
  setActiveContent: (element: HTMLElement) => void;
  openedBy: { current: "hover" | "click" | "keyboard" };
  hoverOpenedAt: { current: number };
  intents: Map<unknown, HoverIntent>;
  /** The element the menu opens from for `value`, set by its trigger. */
  triggers: Map<unknown, HTMLElement>;
  instant: () => boolean;
};

const NavContext = createContext<NavContext | null>(null);
const ItemContext = createContext<{ value: unknown } | null>(null);

function useNav(part: string): NavContext {
  const nav = useContext(NavContext);
  if (!nav)
    throw new Error(
      `Base UI: <NavigationMenu.${part}> must be placed within <NavigationMenu.Root>.`,
    );
  return nav;
}

function useItem(part: string) {
  const item = useContext(ItemContext);
  if (!item)
    throw new Error(
      `Base UI: <NavigationMenu.${part}> must be placed within <NavigationMenu.Item>.`,
    );
  return item;
}

const setSize = (element: HTMLElement, prefix: string, size?: Size) => {
  for (const [axis, value] of [
    ["width", size?.width],
    ["height", size?.height],
  ] as const)
    if (value === undefined)
      element.style.removeProperty(`--${prefix}-${axis}`);
    else element.style.setProperty(`--${prefix}-${axis}`, `${value}px`);
};

type Size = { width: number; height: number };

// The first entry of a comma separated list whose entries may contain commas, like cubic-bezier().
const firstValue = (list: string) =>
  /^[^,(]*(?:\([^)]*\))?/.exec(list)?.[0] ?? "ease";
const sizeOf = (element: HTMLElement): Size => ({
  width: element.offsetWidth,
  height: element.offsetHeight,
});

// Root

export type RootState = { open: boolean; nested: boolean };
export type RootProps = Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "class" | "style"
> &
  BaseProps<RootState> & {
    value?: unknown;
    defaultValue?: unknown;
    onValueChange?: (value: unknown, details: RootChangeEventDetails) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    actionsRef?: { current: RootActions | null };
    delay?: number;
    closeDelay?: number;
    orientation?: Orientation;
  };

export function Root(props: RootProps) {
  const parent = useContext(NavContext);
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "onOpenChangeComplete",
    "actionsRef",
    "delay",
    "closeDelay",
    "orientation",
  );
  const [value, setValueRaw] = createControllable<
    unknown,
    RootChangeEventReason
  >({
    value: () => props.value,
    defaultValue: () => props.defaultValue ?? null,
    onChange: (next, details) =>
      props.onValueChange?.(
        next,
        Object.assign(details, { preventUnmountOnClose: () => {} }),
      ),
  });
  const [activeTrigger, setActiveTrigger] = createSignal<HTMLElement>();
  const [direction, setDirection] = createSignal<Direction | null>(null);
  const [root, setRoot] = createSignal<HTMLElement>();
  const [viewport, setViewport] = createSignal<HTMLElement>();
  const [activeContent, setActiveContent] = createSignal<HTMLElement>();
  let current: unknown = null;
  let anchorNow: HTMLElement | undefined;
  const anchorTo = (trigger: HTMLElement) => {
    anchorNow = trigger;
    setActiveTrigger(trigger);
    store.setTrigger(trigger);
  };
  // Size and position of the popup before a switch, so the change can animate.
  let switchFrom: { size: Size; rect: DOMRect } | null = null;

  const store = createPopupStore(
    {
      get open() {
        return value() != null;
      },
      onOpenChange: (next, details) => {
        if (!next) nav.setValue(null, details);
      },
      onOpenChangeComplete: (open) => props.onOpenChangeComplete?.(open),
    },
    { dismissible: () => false },
  );

  const nav: NavContext = {
    store,
    parent,
    nested: parent !== null,
    value,
    current: () => current,
    open: () => value() != null,
    orientation: () => props.orientation ?? "horizontal",
    delay: () => props.delay ?? OPEN_DELAY,
    closeDelay: () => props.closeDelay ?? CLOSE_DELAY,
    activeTrigger,
    anchorName: `--${useId("nav-anchor")}`,
    direction,
    root,
    viewport,
    setViewport,
    viewportId: useId("nav-viewport"),
    setActiveContent,
    openedBy: { current: "hover" },
    hoverOpenedAt: { current: -Infinity },
    intents: new Map(),
    triggers: new Map(),
    instant: () => instant(),
    setValue: (next, details) => {
      const from = current;
      if (next === from) return;
      const popup = store.popup();
      const positioner = store.positioner();
      const trigger = next == null ? undefined : nav.triggers.get(next);
      if (popup && positioner) {
        if (from == null && next != null) {
          setSize(popup, "popup");
          setSize(positioner, "positioner");
        } else if (from != null && next == null) {
          const size = sizeOf(popup);
          setSize(popup, "popup", size);
          setSize(positioner, "positioner", size);
        } else if (store.mounted())
          switchFrom = {
            size: sizeOf(popup),
            rect: positioner.getBoundingClientRect(),
          };
      }
      if (!setValueRaw(next, details)) {
        switchFrom = null;
        return;
      }
      current = next;
      if (next == null) {
        setDirection(null);
        if (KEEP_FOCUS.has(details.reason)) store.setTrigger(undefined);
        if (nav.nested && details.reason === "link-press")
          parent?.setValue(null, details);
        return;
      }
      const previous = anchorNow;
      if (from != null && previous && trigger) {
        const a = previous.getBoundingClientRect();
        const b = trigger.getBoundingClientRect();
        if (nav.orientation() === "horizontal" && a.left !== b.left)
          setDirection(b.left > a.left ? "right" : "left");
        else if (nav.orientation() === "vertical" && a.top !== b.top)
          setDirection(b.top > a.top ? "down" : "up");
      }
      if (trigger) anchorTo(trigger);
    },
  };

  // Controlled and default values open without a trigger event, so anchor them here.
  createEffect(value, (next) => {
    current = next;
    const trigger = next == null ? undefined : nav.triggers.get(next);
    if (trigger && trigger !== anchorNow) anchorTo(trigger);
  });

  // Grows or shrinks the popup from `from` to the content's own size, then lets it follow content.
  let resizing = 0;
  const resizeFrom = (
    popup: HTMLElement,
    positioner: HTMLElement,
    from: Size,
  ) => {
    const mine = ++resizing;
    setSize(popup, "popup");
    setSize(positioner, "positioner");
    const to = sizeOf(popup);
    if (to.width === from.width && to.height === from.height) return to;
    setSize(popup, "popup", from);
    setSize(positioner, "positioner", to);
    requestAnimationFrame(() => {
      if (mine !== resizing) return;
      setSize(popup, "popup", to);
      void animationsFinished(popup).then(() => {
        if (mine !== resizing) return;
        popup.style.setProperty("--popup-width", "auto");
        popup.style.setProperty("--popup-height", "auto");
        setSize(positioner, "positioner");
      });
    });
    return to;
  };

  // Animate the popup from the old content's size and place to the new one.
  createEffect(
    () => ({
      content: activeContent(),
      popup: store.popup(),
      positioner: store.positioner(),
    }),
    ({ popup, positioner }) => {
      const from = switchFrom;
      switchFrom = null;
      if (!from || !popup || !positioner) return;
      resizeFrom(popup, positioner, from.size);
      const rect = positioner.getBoundingClientRect();
      const dx = from.rect.left - rect.left;
      const dy = from.rect.top - rect.top;
      const timing = getComputedStyle(positioner);
      const duration = parseFloat(timing.transitionDuration) * 1000;
      if (duration > 0 && (dx || dy))
        positioner.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
          { duration, easing: firstValue(timing.transitionTimingFunction) },
        );
    },
  );

  // Content that changes while open resizes the popup the same way, a window resize snaps it.
  createEffect(
    () => {
      const content = activeContent();
      const popup = store.popup();
      const positioner = store.positioner();
      return nav.open() && content && popup && positioner
        ? { content, popup, positioner }
        : undefined;
    },
    (targets) => {
      if (!targets) return;
      const { content, popup, positioner } = targets;
      let size = sizeOf(popup);
      const sizes = new ResizeObserver(() => {
        size = sizeOf(popup);
      });
      sizes.observe(popup);
      const mutations = new MutationObserver(() => {
        size = resizeFrom(popup, positioner, size);
      });
      mutations.observe(content, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["hidden"],
      });
      const resize = () => {
        resizing++;
        setSize(popup, "popup");
        setSize(positioner, "positioner");
      };
      addEventListener("resize", resize);
      return () => {
        sizes.disconnect();
        mutations.disconnect();
        removeEventListener("resize", resize);
      };
    },
  );

  createEffect(
    () => props.actionsRef,
    (ref) => {
      if (ref)
        ref.current = {
          close: () => nav.setValue(null, eventDetails("imperative-action")),
          unmount: () => {},
        };
    },
  );

  // No transition while it first appears open or while the window resizes.
  const [instant, setInstant] = createSignal(false);
  createEffect(
    () => value() != null,
    (open) => {
      if (!open) return;
      let timer = 0;
      const resize = () => {
        setInstant(true);
        clearTimeout(timer);
        timer = window.setTimeout(() => setInstant(false), 100);
      };
      addEventListener("resize", resize);
      return () => {
        clearTimeout(timer);
        removeEventListener("resize", resize);
      };
    },
  );
  createDismiss({
    active: () => !nav.nested && nav.open(),
    inside: (target) =>
      Boolean(
        store.positioner()?.contains(target) ||
        (target instanceof Element && target.closest(`[${TRIGGER_ATTRIBUTE}]`)),
      ),
    onDismiss: (reason, event) =>
      nav.setValue(null, eventDetails(reason, event)),
  });

  // Tab order as if the popup sat right after its trigger, where Base UI's focus guards put it.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || nav.nested || !nav.open()) return;
    const popup = store.positioner();
    const trigger = activeTrigger();
    const order = tabbables().filter((element) => !popup?.contains(element));
    const at = trigger ? order.indexOf(trigger) : -1;
    if (popup && at >= 0) order.splice(at + 1, 0, ...tabbables(popup));
    const index = order.findIndex(
      (element) => element === document.activeElement,
    );
    const next =
      index < 0 ? undefined : order[index + (event.shiftKey ? -1 : 1)];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  const onFocusOut = (event: FocusEvent) => {
    const next = event.relatedTarget;
    if (nav.nested || !(next instanceof Node)) return;
    if (root()?.contains(next) || store.positioner()?.contains(next)) return;
    nav.setValue(null, eventDetails("focus-out", event));
  };

  const state: RootState = {
    get open() {
      return nav.open();
    },
    nested: nav.nested,
  };
  return (
    <NavContext value={nav}>
      {renderElement(nav.nested ? "div" : "nav", rest, {
        state,
        attributes: dataAttributes<RootState>(["open", "nested"]),
        props: { ref: setRoot, onKeyDown, onFocusOut },
      })}
    </NavContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = RootState;
  export type Value<T = unknown> = T | null;
  export type ChangeEventReason = RootChangeEventReason;
  export type ChangeEventDetails = RootChangeEventDetails;
  export type Actions = RootActions;
}

// List, Item

export type ListState = { open: boolean };
export type ListProps = Omit<
  JSX.HTMLAttributes<HTMLUListElement>,
  "class" | "style"
> &
  BaseProps<ListState>;

export function List(props: ListProps) {
  const nav = useNav("List");
  let element: HTMLElement | undefined;
  const items = () =>
    element
      ? [
          ...element.querySelectorAll<HTMLElement>(
            `[${TRIGGER_ATTRIBUTE}], a[href]`,
          ),
        ].filter(
          (item) =>
            item.parentElement?.closest(element?.tagName ?? "ul") === element,
        )
      : [];
  const navigation = createListNavigation({
    items,
    orientation: nav.orientation,
    loop: () => false,
  });
  const keys = () =>
    nav.orientation() === "horizontal"
      ? ["ArrowLeft", "ArrowRight", "Home", "End"]
      : ["ArrowUp", "ArrowDown", "Home", "End"];
  const state: ListState = {
    get open() {
      return nav.open();
    },
  };
  return renderElement("ul", props, {
    state,
    attributes: dataAttributes<ListState>(["open"]),
    props: {
      ref: (el: HTMLElement) => (element = el),
      onKeyDown: (event: KeyboardEvent) => {
        if (!keys().includes(event.key)) return;
        navigation.onKeyDown(event);
        event.stopPropagation();
      },
    },
  });
}

export namespace List {
  export type Props = ListProps;
  export type State = ListState;
}

export type ItemProps = Omit<
  JSX.LiHTMLAttributes<HTMLLIElement>,
  "class" | "style" | "value"
> &
  BaseProps<Record<string, never>> & { value?: unknown };

export function Item(props: ItemProps) {
  const fallback = useId("nav-item");
  const rest = omit(props, "value");
  const item = {
    get value() {
      return props.value ?? fallback;
    },
  };
  return (
    <ItemContext value={item}>
      {renderElement("li", rest, { state: {} })}
    </ItemContext>
  );
}

export namespace Item {
  export type Props = ItemProps;
  export type State = Record<string, never>;
}

// Trigger

export type TriggerState = { open: boolean; disabled: boolean };
export type TriggerProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & {
    disabled?: boolean;
    nativeButton?: boolean;
  };

export function Trigger(props: TriggerProps) {
  const nav = useNav("Trigger");
  const item = useItem("Trigger");
  const store = nav.store;
  const rest = omit(props, "disabled", "nativeButton", ...BUTTON_HANDLERS);
  let element: HTMLElement | undefined;
  const disabled = () => props.disabled ?? false;
  const active = () => nav.value() === item.value;
  const isActiveNow = () => nav.current() === item.value;
  const inline = () => nav.nested && !store.positioner();
  const open = (
    reason: "trigger-hover" | "trigger-press" | "list-navigation",
    event: Event,
  ) => {
    if (disabled()) return;
    nav.openedBy.current =
      reason === "trigger-hover"
        ? "hover"
        : reason === "list-navigation" ||
            (event instanceof MouseEvent && event.detail === 0)
          ? "keyboard"
          : "click";
    if (reason === "trigger-hover")
      nav.hoverOpenedAt.current = performance.now();
    nav.setValue(item.value, eventDetails(reason, event, element));
  };
  const hover = createHoverIntent({
    enabled: () => !disabled(),
    delay: () => (nav.current() != null ? 0 : nav.delay()),
    closeDelay: nav.closeDelay,
    isOpen: isActiveNow,
    // An inline nested menu keeps its content when the pointer moves on, like Base UI.
    closable: () => nav.openedBy.current === "hover" && !inline(),
    reference: () => element,
    floating: () => store.positioner() ?? nav.viewport(),
    blockScope: () => {
      if (!nav.open() || !element) return undefined;
      if (nav.nested && !inline()) return document.body;
      return element.closest("ul") ?? undefined;
    },
    onOpen: (event) => open("trigger-hover", event),
    onClose: (event) => {
      if (isActiveNow())
        nav.setValue(null, eventDetails("trigger-hover", event));
    },
  });
  createEffect(
    () => item.value,
    (value) => {
      nav.intents.set(value, hover);
      if (element) nav.triggers.set(value, element);
      return () => {
        nav.intents.delete(value);
        nav.triggers.delete(value);
      };
    },
  );
  const button = buttonProps({
    disabled,
    focusableWhenDisabled: () => true,
    native: () => props.nativeButton ?? true,
    props,
  });
  const state: TriggerState = {
    get open() {
      return active();
    },
    get disabled() {
      return disabled();
    },
  };
  const trigger = renderElement("button", rest, {
    state,
    attributes: {
      "data-popup-open": (s) => s.open,
      "data-pressed": (s) => s.open,
      "data-disabled": (s) => s.disabled,
    },
    props: {
      ...button,
      tabindex: 0,
      [TRIGGER_ATTRIBUTE]: "",
      ref: (el: HTMLElement) => {
        element = el;
        nav.triggers.set(item.value, el);
      },
      get "aria-expanded"() {
        return active() ? "true" : "false";
      },
      get "aria-controls"() {
        return active() ? store.popup()?.id : undefined;
      },
      get style() {
        return element && nav.activeTrigger() === element
          ? { "anchor-name": nav.anchorName }
          : undefined;
      },
      ...hover.reference,
      onClick: (event: MouseEvent) => {
        button.onClick(event);
        if (disabled()) return;
        hover.cancel();
        if (!isActiveNow()) return open("trigger-press", event);
        const patient =
          performance.now() - nav.hoverOpenedAt.current > PATIENT_CLICK;
        if (nav.openedBy.current === "hover" && !patient)
          nav.openedBy.current = "click";
        else nav.setValue(null, eventDetails("trigger-press", event, element));
      },
      onKeyDown: (event: KeyboardEvent) => {
        button.onKeyDown(event);
        if (disabled() || nav.nested) return;
        const key =
          nav.orientation() === "horizontal" ? "ArrowDown" : "ArrowRight";
        if (event.key !== key) return;
        event.preventDefault();
        event.stopPropagation();
        open("list-navigation", event);
      },
    },
  });
  return (
    <>
      {trigger}
      <Show when={active()}>
        <span
          aria-owns={nav.viewportId}
          style={{
            position: "fixed",
            width: "1px",
            height: "1px",
            overflow: "hidden",
            "clip-path": "inset(50%)",
          }}
        />
      </Show>
    </>
  );
}

export namespace Trigger {
  export type Props = TriggerProps;
  export type State = TriggerState;
}

// Content

export type ContentState = {
  open: boolean;
  transitionStatus: TransitionStatus;
  activationDirection: Direction | null;
};
export type ContentProps = Div &
  BaseProps<ContentState> & { keepMounted?: boolean };

export function Content(props: ContentProps) {
  const nav = useNav("Content");
  const item = useItem("Content");
  const rest = omit(props, "keepMounted");
  const [element, setElement] = createSignal<HTMLElement>();
  const [focusInside, setFocusInside] = createSignal(false);
  const open = () => nav.value() === item.value;
  const transition = createTransition(open, element);
  const mounted = transition.mounted;
  createEffect(
    () => open() && element(),
    (el) => {
      if (el) nav.setActiveContent(el);
    },
  );
  const state: ContentState = {
    get open() {
      return open();
    },
    get transitionStatus() {
      return transition.status();
    },
    get activationDirection() {
      return nav.direction();
    },
  };
  const content = (hidden: () => boolean) =>
    renderElement("div", rest, {
      state,
      attributes: {
        ...openAttributes<ContentState>(),
        ...transitionAttributes<ContentState>(),
        "data-activation-direction": (s) => s.activationDirection ?? undefined,
      },
      props: {
        ref: setElement,
        get hidden() {
          return hidden() || undefined;
        },
        get style() {
          return !open() && mounted()
            ? { position: "absolute", top: "0", left: "0" }
            : undefined;
        },
        get inert() {
          return !open() && mounted() && !focusInside() ? true : undefined;
        },
        onFocusIn: () => setFocusInside(true),
        onFocusOut: (event: FocusEvent) => {
          const next = event.relatedTarget;
          if (!(next instanceof Node) || !element()?.contains(next))
            setFocusInside(false);
        },
      },
    });
  const target = () =>
    mounted() || props.keepMounted ? nav.viewport() : undefined;
  return (
    <Show
      when={target()}
      fallback={<Show when={props.keepMounted}>{content(() => true)}</Show>}
    >
      {(viewport) => (
        <DomPortal mount={viewport()}>
          {content(() => Boolean(props.keepMounted) && !mounted())}
        </DomPortal>
      )}
    </Show>
  );
}

export namespace Content {
  export type Props = ContentProps;
  export type State = ContentState;
}

// Link

export type LinkState = { active: boolean };
export type LinkProps = Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  "class" | "style"
> &
  BaseProps<LinkState> & { active?: boolean; closeOnClick?: boolean };

export function Link(props: LinkProps) {
  const nav = useNav("Link");
  const rest = omit(props, "active", "closeOnClick");
  const state: LinkState = {
    get active() {
      return props.active ?? false;
    },
  };
  return renderElement("a", rest, {
    state,
    attributes: { "data-active": (s) => s.active },
    props: {
      get "aria-current"() {
        return props.active ? "page" : undefined;
      },
      onClick: (event: MouseEvent) => {
        if (props.closeOnClick)
          nav.setValue(null, eventDetails("link-press", event));
      },
    },
  });
}

export namespace Link {
  export type Props = LinkProps;
  export type State = LinkState;
}

// Icon

export type IconState = { open: boolean };
export type IconProps = Omit<
  JSX.HTMLAttributes<HTMLSpanElement>,
  "class" | "style"
> &
  BaseProps<IconState>;

export function Icon(props: IconProps) {
  const nav = useNav("Icon");
  const item = useItem("Icon");
  const state: IconState = {
    get open() {
      return nav.value() === item.value;
    },
  };
  return renderElement("span", props, {
    state,
    attributes: { "data-popup-open": (s) => s.open },
    props: { "aria-hidden": "true", children: "▼" },
  });
}

export namespace Icon {
  export type Props = IconProps;
  export type State = IconState;
}

// Portal, Backdrop, Positioner, Popup, Viewport, Arrow

export function Portal(props: Portal.Props) {
  return <PopupPortal {...props} />;
}

export namespace Portal {
  export type Props = PortalProps;
  export type State = PortalState;
}

export type BackdropState = {
  open: boolean;
  transitionStatus: TransitionStatus;
};

export function Backdrop(props: Div & BaseProps<BackdropState>) {
  const nav = useNav("Backdrop");
  const state: BackdropState = {
    get open() {
      return nav.open();
    },
    get transitionStatus() {
      return nav.store.transitionStatus();
    },
  };
  return renderElement("div", props, {
    state,
    attributes: {
      ...openAttributes<BackdropState>(),
      ...transitionAttributes<BackdropState>(),
    },
    props: {
      role: "presentation",
      get hidden() {
        return !nav.store.mounted();
      },
      style: { "user-select": "none", "-webkit-user-select": "none" },
    },
  });
}

export namespace Backdrop {
  export type Props = Div & BaseProps<BackdropState>;
  export type State = BackdropState;
}

export type PositionerState = {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  instant: boolean;
};
export type PositionerProps = Div &
  BaseProps<PositionerState> &
  PositionerOptions & {
    anchor?: unknown;
    collisionBoundary?: unknown;
    collisionPadding?: unknown;
    sticky?: boolean;
    arrowPadding?: number;
    disableAnchorTracking?: boolean;
  };

export function Positioner(props: PositionerProps) {
  const nav = useNav("Positioner");
  const store = nav.store;
  const rest = omit(
    props,
    "side",
    "sideOffset",
    "align",
    "alignOffset",
    "collisionAvoidance",
    "positionMethod",
    "anchor",
    "collisionBoundary",
    "collisionPadding",
    "sticky",
    "arrowPadding",
    "disableAnchorTracking",
  );
  createEffect(
    () => props.arrowPadding ?? 5,
    (padding) => {
      store.arrowPadding.current = padding;
    },
  );

  const floating = () => nav.intents.get(nav.current())?.floating;
  const state: PositionerState = {
    get open() {
      return nav.open();
    },
    get side() {
      return store.side();
    },
    get align() {
      return store.align();
    },
    get anchorHidden() {
      return store.anchorHidden();
    },
    get instant() {
      return nav.instant();
    },
  };
  return renderElement("div", rest, {
    state,
    attributes: {
      "data-anchor-hidden": (s) => s.anchorHidden,
      ...openAttributes<PositionerState>(),
      "data-side": (s) => s.side,
      "data-align": (s) => s.align,
      "data-instant": (s) => s.instant,
    },
    props: {
      id: store.id,
      popover: "manual",
      role: "presentation",
      ref: store.setPositioner,
      get style() {
        return {
          ...anchoredStyle(
            {
              side: props.side,
              align: props.align,
              sideOffset: props.sideOffset,
              alignOffset: props.alignOffset,
              collisionAvoidance: props.collisionAvoidance,
              positionMethod: props.positionMethod ?? "absolute",
            },
            "bottom",
          ),
          "position-anchor": nav.anchorName,
        };
      },
      onPointerEnter: (event: PointerEvent) =>
        floating()?.onPointerEnter(event),
      onPointerLeave: (event: PointerEvent) =>
        floating()?.onPointerLeave(event),
    },
  });
}

export namespace Positioner {
  export type Props = PositionerProps;
  export type State = PositionerState;
}

export type PopupState = {
  open: boolean;
  transitionStatus: TransitionStatus;
  side: Side;
  align: Align;
  anchorHidden: boolean;
};

export function Popup(
  props: Omit<JSX.HTMLAttributes<HTMLElement>, "class" | "style"> &
    BaseProps<PopupState>,
) {
  const nav = useNav("Popup");
  const store = nav.store;
  const state: PopupState = {
    get open() {
      return nav.open();
    },
    get transitionStatus() {
      return nav.store.transitionStatus();
    },
    get side() {
      return store.side();
    },
    get align() {
      return store.align();
    },
    get anchorHidden() {
      return store.anchorHidden();
    },
  };
  return renderElement("nav", props, {
    state,
    attributes: {
      "data-anchor-hidden": (s) => s.anchorHidden,
      ...openAttributes<PopupState>(),
      ...transitionAttributes<PopupState>(),
      "data-side": (s) => s.side,
      "data-align": (s) => s.align,
    },
    props: {
      id: `${store.id}-popup`,
      tabindex: -1,
      ref: store.setPopup,
      // Grows from the edge that touches the trigger when the popup sits above or left of it.
      get style() {
        const side = store.side();
        if (side !== "top" && side !== "left") return undefined;
        return side === "top"
          ? { position: "absolute", bottom: "0", left: "0" }
          : { position: "absolute", top: "0", right: "0" };
      },
    },
  });
}

export namespace Popup {
  export type Props = Omit<JSX.HTMLAttributes<HTMLElement>, "class" | "style"> &
    BaseProps<PopupState>;
  export type State = PopupState;
}

export function Viewport(props: Div & BaseProps<Record<string, never>>) {
  const nav = useNav("Viewport");
  return renderElement("div", props, {
    state: {},
    props: { id: nav.viewportId, ref: nav.setViewport },
  });
}

export namespace Viewport {
  export type Props = Div & BaseProps<Record<string, never>>;
  export type State = Record<string, never>;
}

export type ArrowState = {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
};

export function Arrow(props: Div & BaseProps<ArrowState>) {
  const store = useNav("Arrow").store;
  const state: ArrowState = {
    get open() {
      return store.open();
    },
    get side() {
      return store.side();
    },
    get align() {
      return store.align();
    },
    get uncentered() {
      return store.arrowUncentered();
    },
  };
  return renderElement("div", props, {
    state,
    attributes: {
      "data-uncentered": (s) => s.uncentered,
      ...openAttributes<ArrowState>(),
      "data-side": (s) => s.side,
      "data-align": (s) => s.align,
    },
    props: {
      "aria-hidden": "true",
      ref: store.setArrow,
      get style() {
        return store.arrowStyle();
      },
    },
  });
}

export namespace Arrow {
  export type Props = Div & BaseProps<ArrowState>;
  export type State = ArrowState;
}
