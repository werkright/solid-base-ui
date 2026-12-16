import type { JSX } from "@solidjs/web";
import {
  children as resolveChildren,
  createContext,
  createEffect,
  createSignal,
  merge,
  onCleanup,
  useContext,
  type Accessor,
} from "solid-js";
import { lockScroll, type Orientation } from "../internals/composite";
import {
  createPopupStore,
  type OpenChangeDetails,
  type OpenChangeReason,
  type PopupStore,
} from "../internals/popup";
import { renderElement, type BaseProps } from "../internals/render";
import { createControllable, eventDetails } from "../internals/state";
import {
  createFilterState,
  type FilterOptions,
  type FilterState,
} from "./filter";

export type OpenFocus = "first" | "last" | "popup" | "none";

export type MenubarContext = {
  orientation: () => Orientation;
  modal: () => boolean;
  disabled: () => boolean;
  loopFocus: () => boolean;
  menus: Accessor<MenuContext[]>;
  register: (menu: MenuContext) => () => void;
  hasSubmenuOpen: Accessor<boolean>;
  tabStop: Accessor<HTMLElement | undefined>;
  setTabStop: (element: HTMLElement) => void;
};

export const MenubarContext = createContext<MenubarContext | null>(null);

type TriggerEntry = { element: HTMLElement; payload: () => unknown };

export type MenuRootProps<Payload = unknown> = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: OpenChangeDetails) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  modal?: boolean;
  loopFocus?: boolean;
  highlightItemOnHover?: boolean;
  orientation?: Orientation;
  disabled?: boolean;
  closeParentOnEsc?: boolean;
  actionsRef?: { current: { close: () => void; unmount: () => void } | null };
  triggerId?: string | null;
  defaultTriggerId?: string | null;
  handle?: { attach: (menu: MenuContext) => () => void; "~payload"?: Payload };
  children?: JSX.Element | PayloadChildren<Payload>;
};

// Method syntax keeps the parameter bivariant, so typed children accept the untyped payload store.
export type PayloadChildren<Payload> = {
  bivarianceHack(arg: { payload: Payload | undefined }): JSX.Element;
}["bivarianceHack"];

export type MenuContext = {
  store: PopupStore;
  parent: MenuContext | null;
  nested: boolean;
  menubar: MenubarContext | null;
  contextMenu: boolean;
  filter: FilterState | null;
  modal: () => boolean;
  loopFocus: () => boolean;
  orientation: () => Orientation;
  highlightItemOnHover: () => boolean;
  disabled: () => boolean;
  closeParentOnEsc: () => boolean;
  /** Where focus goes when the popup opens. */
  openFocus: { current: OpenFocus };
  setOpen: (open: boolean, details: OpenChangeDetails) => boolean;
  openedBy: Accessor<OpenChangeReason>;
  openedAt: { current: number };
  closeAll: (details: OpenChangeDetails) => void;
  submenus: Set<PopupStore>;
  triggers: Map<string, TriggerEntry>;
  registerTrigger: (id: string, entry: TriggerEntry) => () => void;
  activeTriggerId: Accessor<string | null>;
  /** Makes the trigger the anchor before the open state flushes. */
  activate: (id: string, element: HTMLElement) => void;
  payload: Accessor<unknown>;
  list: Accessor<HTMLElement | undefined>;
  setList: (element: HTMLElement | undefined) => void;
  beforeSwitch: { current: (() => void) | undefined };
  /** How far a context menu moves its point anchor, set by its positioner. */
  pointerShift: { current: () => [number, number] };
  hover: {
    closeDelay: number;
    cancel: () => void;
    leave: (event: PointerEvent) => void;
  };
};

export const MenuContext = createContext<MenuContext | null>(null);

export function useMenu(part: string): MenuContext {
  const menu = useContext(MenuContext);
  if (!menu)
    throw new Error(
      `Base UI: <Menu.${part}> must be placed within <Menu.Root>.`,
    );
  return menu;
}

/** Items of one menu level: not inside a nested popup, filtered out, inert or disabled. */
export const menuItems = (store: PopupStore) => {
  const positioner = store.positioner();
  return positioner
    ? [...positioner.querySelectorAll<HTMLElement>("[role^=menuitem]")].filter(
        (item) =>
          item.closest("[popover]") === positioner &&
          !item.closest("[hidden],[inert]") &&
          !item.hasAttribute("data-disabled"),
      )
    : [];
};

// Covers the gap between a hover opened trigger and its popup.
const HOVER_GRACE = 100;

export function createMenu(
  props: Omit<MenuRootProps, "children" | "handle"> & {
    handle?: { attach: (menu: MenuContext) => () => void };
  },
  options: {
    parent?: MenuContext | null;
    menubar?: MenubarContext | null;
    contextMenu?: boolean;
    filter?: FilterOptions | null;
  },
): MenuContext {
  const parent = options.parent ?? null;
  const menubar = parent ? null : (options.menubar ?? null);
  const triggers = new Map<string, TriggerEntry>();
  const onTrigger = (target: EventTarget | null) =>
    target instanceof Node &&
    [...triggers.values()].some((entry) => entry.element.contains(target));
  const store = createPopupStore({
    get open() {
      return props.open;
    },
    get defaultOpen() {
      return props.defaultOpen;
    },
    onOpenChangeComplete: (open) => props.onOpenChangeComplete?.(open),
    onOpenChange: (open, details) => {
      // Pressing another trigger of this menu switches the anchor instead of closing.
      if (
        !open &&
        details.reason === "outside-press" &&
        onTrigger(details.event.target)
      ) {
        details.cancel();
        return;
      }
      props.onOpenChange?.(open, details);
      if (
        !open &&
        !details.isCanceled &&
        details.reason === "escape-key" &&
        parent &&
        (props.closeParentOnEsc ?? false)
      )
        menu.closeAll(details);
    },
  });
  const [openedBy, setOpenedBy] = createSignal<OpenChangeReason>("none");
  const [registry, setRegistry] = createSignal(0, { ownedWrite: true });
  const [activeTriggerId, setActiveTriggerId] = createControllable<
    string | null
  >({
    value: () => props.triggerId,
    defaultValue: () => props.defaultTriggerId ?? null,
  });
  const [list, setList] = createSignal<HTMLElement>();
  let hoverTimer = 0;
  const activeEntry = () => {
    registry();
    const id = activeTriggerId();
    return (
      (id === null ? undefined : triggers.get(id)) ??
      triggers.values().next().value
    );
  };
  const menu: MenuContext = {
    store,
    parent,
    nested: parent !== null,
    menubar,
    contextMenu: options.contextMenu ?? false,
    filter: options.filter ? createFilterState(options.filter) : null,
    modal: () =>
      !parent &&
      (menubar ? menubar.modal() : (props.modal ?? true)) &&
      openedBy() !== "trigger-hover",
    loopFocus: () => props.loopFocus ?? true,
    orientation: () => props.orientation ?? "vertical",
    highlightItemOnHover: () => props.highlightItemOnHover ?? true,
    disabled: () => (props.disabled ?? false) || (menubar?.disabled() ?? false),
    closeParentOnEsc: () => props.closeParentOnEsc ?? false,
    openFocus: { current: "popup" },
    setOpen: (next, details) => {
      clearTimeout(hoverTimer);
      const changed = store.setOpen(next, details);
      if (changed && next) {
        setOpenedBy(details.reason);
        menu.openedAt.current = performance.now();
      }
      return changed;
    },
    openedBy,
    openedAt: { current: 0 },
    closeAll: (details) => {
      let top: MenuContext = menu;
      while (top.parent) top = top.parent;
      top.setOpen(false, details);
    },
    submenus: new Set(),
    triggers,
    registerTrigger: (id, entry) => {
      triggers.set(id, entry);
      setRegistry((n) => n + 1);
      return () => {
        if (triggers.get(id) === entry) triggers.delete(id);
        setRegistry((n) => n + 1);
      };
    },
    activeTriggerId,
    activate: (id, element) => {
      if (store.trigger() !== element) menu.beforeSwitch.current?.();
      setActiveTriggerId(id, eventDetails("none"));
      store.setTrigger(element);
    },
    payload: () => activeEntry()?.payload(),
    list,
    setList,
    beforeSwitch: { current: undefined },
    pointerShift: { current: () => [0, 0] },
    hover: {
      closeDelay: 0,
      cancel: () => clearTimeout(hoverTimer),
      leave: (event) => {
        if (event.pointerType === "touch" || openedBy() !== "trigger-hover")
          return;
        clearTimeout(hoverTimer);
        hoverTimer = window.setTimeout(
          () => store.setOpen(false, eventDetails("trigger-hover", event)),
          menu.hover.closeDelay + HOVER_GRACE,
        );
      },
    },
  };
  onCleanup(() => clearTimeout(hoverTimer));

  createEffect(
    () => activeEntry()?.element,
    (element) => {
      if (element) store.setTrigger(element);
    },
  );

  // A trigger switch while open re-anchors the popover to the new trigger.
  let anchored: HTMLElement | undefined;
  createEffect(
    () => ({ trigger: store.trigger(), positioner: store.positioner() }),
    ({ trigger, positioner }) => {
      const previous = anchored;
      anchored = trigger;
      if (
        !trigger ||
        !previous ||
        previous === trigger ||
        !positioner?.matches(":popover-open")
      )
        return;
      positioner.hidePopover();
      positioner.showPopover({ source: trigger });
    },
  );

  if (parent) {
    parent.submenus.add(store);
    onCleanup(() => parent.submenus.delete(store));
    createEffect(
      () => parent.store.open(),
      (open) => {
        if (!open) store.setOpen(false, eventDetails("none"));
      },
    );
  }
  if (menubar) {
    onCleanup(menubar.register(menu));
    createEffect(
      () => (store.open() ? menubar.menus() : []),
      (menus) => {
        for (const other of menus)
          if (other !== menu)
            other.setOpen(false, eventDetails("sibling-open"));
      },
    );
  }
  if (menu.filter) {
    const filter = menu.filter;
    createEffect(
      () => !store.open() && filter.query() !== "",
      (reset) => {
        if (reset) filter.setQuery("", eventDetails("popup-close"));
      },
    );
    createEffect(
      () => store.open(),
      (open) => {
        if (!open) filter.setHighlighted(undefined);
      },
    );
    // A new query moves the highlight to the first match, or clears it without autoHighlight.
    createEffect(
      () => ({
        open: store.open(),
        query: filter.query().trim(),
        auto: filter.options.autoHighlight ?? false,
      }),
      ({ open, query, auto }) => {
        if (!open) return;
        const first =
          auto === "always" || (auto && query)
            ? menuItems(store)[0]
            : undefined;
        filter.setHighlighted(first);
      },
    );
  }
  createEffect(
    () => store.open() && menu.modal(),
    (locked) => (locked ? lockScroll() : undefined),
  );
  if (props.actionsRef)
    props.actionsRef.current = {
      close: () => menu.setOpen(false, eventDetails("imperative-action")),
      unmount: () => {},
    };
  if (props.handle) onCleanup(props.handle.attach(menu));
  return menu;
}

/** Root children may be a function of the active trigger's payload. */
export function rootChildren(
  menu: MenuContext,
  children: () => JSX.Element | PayloadChildren<unknown>,
) {
  // A plain function, so the JSX expression evaluating it sits below the context provider.
  return () => {
    const resolved = children();
    return typeof resolved === "function"
      ? resolved({
          get payload() {
            return menu.payload();
          },
        })
      : resolved;
  };
}

/** Renders below a provider inside a component body, so state reads while rendering never re-create the element. */
export function Untracked(props: { render: () => JSX.Element }) {
  return props.render();
}

/**
 * `renderElement` with children resolved once. The merged props re-read `children` whenever a
 * data attribute appears or disappears, which would otherwise re-create every child node.
 */
export function renderPart<State>(
  tag: string,
  own: BaseProps<State> & { children?: JSX.Element },
  options: Parameters<typeof renderElement<State>>[2],
): JSX.Element {
  const resolved = resolveChildren(() => own.children);
  return renderElement(
    tag,
    merge(own, {
      get children() {
        return resolved();
      },
    }),
    options,
  );
}
