import type { JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createSignal,
  onCleanup,
  onSettled,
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
import { eventDetails } from "../internals/state";
import {
  PopupHandle,
  createTriggers,
  createUnmountHold,
  followActiveTrigger,
  type Actions,
  type ChangeEventDetails,
  type PayloadChildren,
  type Triggers,
} from "../internals/anchored-popup";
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
  /** The menubar element, cut out of a modal menu's backdrop. */
  element: Accessor<HTMLElement | undefined>;
};

export const MenubarContext = createContext<MenubarContext | null>(null);

export type HighlightReason = "keyboard" | "pointer" | "none";
export type HighlightEventDetails = {
  reason: HighlightReason;
  event: Event;
  label: string | undefined;
};

export type MenuRootProps<Payload = unknown> = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeEventDetails) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  onItemHighlighted?: (
    item: HTMLElement | undefined,
    details: HighlightEventDetails,
  ) => void;
  modal?: boolean;
  loopFocus?: boolean;
  highlightItemOnHover?: boolean;
  orientation?: Orientation;
  disabled?: boolean;
  closeParentOnEsc?: boolean;
  actionsRef?: { current: Actions | null };
  triggerId?: string | null;
  defaultTriggerId?: string | null;
  handle?: PopupHandle<MenuContext, Payload>;
  children?: JSX.Element | PayloadChildren<Payload>;
};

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
  triggers: Triggers;
  instant: () => string | undefined;
  list: Accessor<HTMLElement | undefined>;
  setList: (element: HTMLElement | undefined) => void;
  /** How far a context menu moves its point anchor, set by its positioner. */
  pointerShift: { current: [number, number] };
  /** The event behind the next highlight change, for `onItemHighlighted`. */
  highlightCause: { current: Event | undefined };
  reportHighlight: (item: HTMLElement | undefined, event?: Event) => void;
  /** A right button press opened this context menu, so releasing it over an item activates it. */
  mouseUpActivates: { current: { x: number; y: number } | null };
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

const highlightReason = (event: Event | undefined): HighlightReason =>
  !event
    ? "none"
    : event.type.startsWith("key")
      ? "keyboard"
      : event.type.startsWith("mouse") || event.type.startsWith("pointer")
        ? "pointer"
        : "none";

const isKeyboardClick = (event: Event) =>
  event instanceof KeyboardEvent ||
  (event instanceof MouseEvent && event.detail === 0 && event.type === "click");

const GROUP_REASONS = new Set<OpenChangeReason>([
  "trigger-focus",
  "focus-out",
  "trigger-hover",
  "list-navigation",
  "sibling-open",
]);

export function createMenu(
  props: Omit<MenuRootProps, "children" | "handle">,
  options: {
    parent?: MenuContext | null;
    menubar?: MenubarContext | null;
    contextMenu?: boolean;
    filter?: FilterOptions | null;
  },
): MenuContext {
  const parent = options.parent ?? null;
  const menubar = parent ? null : (options.menubar ?? null);
  const triggers = createTriggers(props, () => store);
  const store: PopupStore = createPopupStore(
    {
      get open() {
        return props.open;
      },
      get defaultOpen() {
        return props.defaultOpen;
      },
      onOpenChangeComplete: (open) => props.onOpenChangeComplete?.(open),
      onOpenChange: (open, details) => {
        props.onOpenChange?.(
          open,
          Object.assign(details, { preventUnmountOnClose: hold.prevent }),
        );
        if (details.isCanceled) return;
        if (open) hold.release();
        const reason = details.reason;
        triggers.setInstant(
          menubar && GROUP_REASONS.has(reason)
            ? "group"
            : reason === "trigger-press" && isKeyboardClick(details.event)
              ? "click"
              : !open && (reason === "escape-key" || reason === "none")
                ? "dismiss"
                : undefined,
        );
        if (!open && menu.filter) {
          menu.filter.setHighlighted(undefined);
          if (menu.filter.query() !== "")
            menu.filter.setQuery(
              "",
              eventDetails("popup-close", details.event),
            );
        }
        if (
          !open &&
          reason === "escape-key" &&
          parent &&
          (props.closeParentOnEsc ?? false)
        )
          menu.closeAll(details);
      },
    },
    {
      isTrigger: (target) => triggers.contains(target),
      anchor: () => triggers.activeEntry()?.element,
    },
  );
  const hold = createUnmountHold(() => store.popup() ?? store.positioner());
  const [openedBy, setOpenedBy] = createSignal<OpenChangeReason>("none");
  // Menu.List clears it while unmounting, which runs inside its owner.
  const [list, setList] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  let hoverTimer = 0;
  let reported: HTMLElement | undefined;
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
    instant: triggers.instant,
    list,
    setList,
    pointerShift: { current: [0, 0] },
    highlightCause: { current: undefined },
    reportHighlight: (item, event) => {
      if (item === reported) return;
      reported = item;
      const cause = event ?? menu.highlightCause.current;
      menu.highlightCause.current = undefined;
      props.onItemHighlighted?.(item, {
        reason: highlightReason(cause),
        event: cause ?? new Event("base-ui"),
        label: item
          ? (item.dataset.label ?? item.textContent?.trim() ?? undefined)
          : undefined,
      });
    },
    mouseUpActivates: parent?.mouseUpActivates ?? { current: null },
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
  followActiveTrigger(store);
  const filter = menu.filter;
  if (filter)
    createEffect(filter.highlighted, (item) => menu.reportHighlight(item));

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
    onSettled(() => menubar.register(menu));
    createEffect(
      () => (store.open() ? menubar.menus() : []),
      (menus) => {
        for (const other of menus)
          if (other !== menu)
            other.setOpen(false, eventDetails("sibling-open"));
      },
    );
  }
  createEffect(
    () => store.open() && menu.modal(),
    (locked) => (locked ? lockScroll() : undefined),
  );
  const actions: Actions = {
    close: () => menu.setOpen(false, eventDetails("imperative-action")),
    unmount: hold.unmount,
  };
  createEffect(
    () => props.actionsRef,
    (ref) => {
      if (ref) ref.current = actions;
    },
  );
  return menu;
}

/** Attaches a root to its handle, which opens it from a registered trigger. */
export function useHandle<Payload>(
  menu: MenuContext,
  handle: () => PopupHandle<MenuContext, Payload> | undefined,
) {
  createEffect(handle, (current) =>
    current?.attach(menu, {
      open: (triggerId) => {
        const entry = menu.triggers.triggers.get(triggerId);
        if (!entry)
          throw new Error(`Base UI: no Menu.Trigger with id "${triggerId}".`);
        menu.triggers.activate(triggerId, entry.element);
        menu.openFocus.current = "popup";
        menu.setOpen(
          true,
          eventDetails("imperative-action", undefined, entry.element),
        );
      },
      close: () => menu.setOpen(false, eventDetails("imperative-action")),
      isOpen: () => menu.store.open(),
    }),
  );
}
