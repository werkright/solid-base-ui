import type { JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  onCleanup,
  onSettled,
  useContext,
} from "solid-js";
import {
  PopupHandle,
  useTriggerRegistration,
  arrowState,
  renderArrow,
  renderViewport,
  useHandleTarget,
  withPayload,
  type ArrowState,
  type ChangeEventDetails as AnchoredChangeEventDetails,
  type Div,
  type ViewportState,
} from "../internals/anchored-popup";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import {
  createListNavigation,
  type Orientation as ListOrientation,
} from "../internals/composite";
import {
  Portal as PopupPortal,
  type PortalProps,
  type PortalState,
  popupAttributes,
  popupState,
  positionerAttributes,
  positionerState,
  placementOf,
  usePlacement,
  InternalBackdrop,
  type Align,
  type OpenChangeReason,
  type PopupState,
  type PositionerOptions,
  type PositionerState,
  type Padding,
  type Side,
} from "../internals/popup";
import {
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
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";
import {
  MenuContext,
  MenubarContext,
  useHandle,
  createMenu,
  menuItems,
  useMenu,
  type HighlightEventDetails as MenuHighlightDetails,
  type MenuRootProps,
  type OpenFocus,
} from "./context";
import {
  FilterProviderContext,
  VisibilityContext,
  createVisibility,
  type FilterChangeDetails,
  type FilterChangeReason,
  type FilterOptions,
  type FilterState,
} from "./filter";

// A click this soon after a hover or focus open keeps the menu open instead of toggling it.
const STICK_MS = 500;

// Root

export function Root<Payload = unknown>(props: MenuRootProps<Payload>) {
  const menu = createMenu(props, {
    menubar: useContext(MenubarContext),
    filter: useContext(FilterProviderContext),
  });
  useHandle(menu, () => props.handle);
  return (
    <FilterProviderContext value={null}>
      <MenuContext value={menu}>
        {withPayload(props.children, menu.triggers.payload)}
      </MenuContext>
    </FilterProviderContext>
  );
}

export namespace Root {
  export type State = Record<string, never>;
  export type Props<Payload = unknown> = MenuRootProps<Payload>;
  export type ChangeEventReason = OpenChangeReason | "cancel-open";
  export type ChangeEventDetails = AnchoredChangeEventDetails;
  export type HighlightEventDetails = MenuHighlightDetails;
  export type Orientation = ListOrientation;
  export type Actions = { close: () => void; unmount: () => void };
}

export type SubmenuRootProps = Omit<
  MenuRootProps,
  "modal" | "handle" | "triggerId" | "defaultTriggerId"
>;

export function SubmenuRoot(props: SubmenuRootProps) {
  const parent = useMenu("SubmenuRoot");
  const menu = createMenu(props, {
    parent,
    filter: useContext(FilterProviderContext),
  });
  return (
    <FilterProviderContext value={null}>
      <MenuContext value={menu}>
        {withPayload(props.children, menu.triggers.payload)}
      </MenuContext>
    </FilterProviderContext>
  );
}

export namespace SubmenuRoot {
  export type Props = SubmenuRootProps;
  export type State = Record<string, never>;
}

// Handle

/** Connects detached `Menu.Trigger` parts with a `Menu.Root` and controls it imperatively. */
export class Handle<Payload = unknown> extends PopupHandle<
  MenuContext,
  Payload
> {}

export function createHandle<Payload = unknown>(): Handle<Payload> {
  return new Handle<Payload>();
}

// Trigger

export type TriggerState = { open: boolean; disabled: boolean };
export type TriggerProps<Payload = unknown> = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<TriggerState> & {
    disabled?: boolean;
    nativeButton?: boolean;
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
    handle?: Handle<Payload>;
    payload?: Payload;
  };

export function Trigger<Payload = unknown>(props: TriggerProps<Payload>) {
  const context = useContext(MenuContext);
  if (!context && !("handle" in props))
    throw new Error(
      "Base UI: <Menu.Trigger> must be placed within <Menu.Root> or get a handle.",
    );
  const menuOf = useHandleTarget(() => props.handle, context);
  const rest = omit(
    props,
    "disabled",
    "nativeButton",
    "openOnHover",
    "delay",
    "closeDelay",
    "handle",
    "payload",
    "id",
    ...BUTTON_HANDLERS,
  );
  const fallbackId = useId("menu-trigger");
  const id = () => props.id || fallbackId;
  const [element, setElement] = createSignal<HTMLElement>();
  // Props read the plain node, so writing the signal from the ref never feeds back into them.
  let node: HTMLElement | undefined;
  useTriggerRegistration(
    () => menuOf()?.triggers,
    id,
    element,
    () => props.payload,
  );
  const active = () => {
    const anchor = menuOf()?.store.trigger();
    return anchor !== undefined && anchor === node;
  };
  // Open first, like Base UI's `isOpenedByTrigger`, so a closed menu's triggers do not track the anchor.
  const isOpen = () => (menuOf()?.store.open() ?? false) && active();
  const disabled = () =>
    (props.disabled ?? false) || (menuOf()?.disabled() ?? false);
  const state: TriggerState = {
    get open() {
      return isOpen();
    },
    get disabled() {
      return disabled();
    },
  };
  let hoverTimer = 0;
  onCleanup(() => clearTimeout(hoverTimer));
  const open = (focus: OpenFocus, event: Event, reason: OpenChangeReason) => {
    const menu = menuOf();
    const current = node;
    if (!menu || !current) return;
    menu.triggers.activate(id(), current);
    menu.openFocus.current = focus;
    menu.hover.closeDelay = props.closeDelay ?? 0;
    menu.setOpen(true, eventDetails(reason, event, current));
  };
  const button = buttonProps({
    disabled,
    native: () => props.nativeButton ?? true,
    props,
  });
  const own = merge(button, {
    get tabindex() {
      const bar = menuOf()?.menubar;
      const stop = bar?.tabStop();
      if (!bar || !stop) return button.tabindex;
      return stop === node ? 0 : -1;
    },
    get id() {
      return id();
    },
    ref: (el: HTMLElement) => {
      node = el;
      setElement(el);
    },
    get role() {
      return menuOf()?.menubar ? "menuitem" : button.role;
    },
    "aria-haspopup": "menu",
    get "aria-expanded"() {
      return isOpen() ? "true" : "false";
    },
    get "aria-controls"() {
      const menu = menuOf();
      if (!menu || !isOpen()) return undefined;
      return menu.list()?.id ?? menu.store.popup()?.id;
    },
    onClick: (event: MouseEvent) => {
      button.onClick(event);
      event.preventDefault();
      const menu = menuOf();
      const current = node;
      if (!menu || !current || disabled()) return;
      if (!isOpen()) {
        open(event.detail === 0 ? "first" : "popup", event, "trigger-press");
        return;
      }
      const soft =
        menu.openedBy() === "trigger-hover" ||
        menu.openedBy() === "trigger-focus";
      if (soft && performance.now() - menu.openedAt.current < STICK_MS)
        menu.setOpen(true, eventDetails("trigger-press", event, current));
      else menu.setOpen(false, eventDetails("trigger-press", event, current));
    },
    onKeyDown: (event: KeyboardEvent) => {
      button.onKeyDown(event);
      const menu = menuOf();
      if (!menu || disabled() || event.defaultPrevented) return;
      const bar = menu.menubar;
      const vertical = bar
        ? bar.orientation() === "horizontal"
        : menu.orientation() === "vertical";
      const first = vertical ? "ArrowDown" : "ArrowRight";
      const last = vertical ? "ArrowUp" : bar ? "" : "ArrowLeft";
      if (event.key !== first && event.key !== last) return;
      event.preventDefault();
      if (isOpen()) {
        const list = menuItems(menu.store);
        (event.key === first ? list[0] : list.at(-1))?.focus();
      } else
        open(event.key === first ? "first" : "last", event, "trigger-press");
    },
    onFocus: (event: FocusEvent) => {
      const menu = menuOf();
      const bar = menu?.menubar;
      const current = node;
      if (!bar || !current) return;
      bar.setTabStop(current);
      if (bar.hasSubmenuOpen() && !isOpen() && !disabled())
        open("none", event, "trigger-focus");
    },
    onPointerEnter: (event: PointerEvent) => {
      const menu = menuOf();
      if (!menu || disabled() || event.pointerType === "touch") return;
      if (active()) menu.hover.cancel();
      const bar = menu.menubar;
      if (bar && props.openOnHover === undefined) {
        if (bar.hasSubmenuOpen() && !isOpen())
          node?.focus({ preventScroll: true });
        return;
      }
      if (!props.openOnHover || isOpen()) return;
      clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(
        () => open("none", event, "trigger-hover"),
        props.delay ?? 100,
      );
    },
    onPointerLeave: (event: PointerEvent) => {
      clearTimeout(hoverTimer);
      if (isOpen()) menuOf()?.hover.leave(event);
    },
  });
  return renderElement("button", rest, {
    state,
    attributes: {
      "data-popup-open": (s) => s.open,
      "data-pressed": (s) => s.open,
      "data-disabled": (s) => s.disabled,
    },
    props: own,
  });
}

export namespace Trigger {
  export type Props<Payload = unknown> = TriggerProps<Payload>;
  export type State = TriggerState;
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
export type BackdropProps = Div & BaseProps<BackdropState>;

export function Backdrop(props: BackdropProps) {
  const menu = useMenu("Backdrop");
  const store = menu.store;
  const state: BackdropState = {
    get open() {
      return store.open();
    },
    get transitionStatus() {
      return store.transitionStatus();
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
        return !store.mounted();
      },
      get style() {
        return {
          "pointer-events":
            menu.openedBy() === "trigger-hover" ? "none" : undefined,
          "user-select": "none",
          "-webkit-user-select": "none",
        };
      },
    },
  });
}

export namespace Backdrop {
  export type Props = BackdropProps;
  export type State = BackdropState;
}

export type MenuPositionerState = PositionerState & {
  nested: boolean;
  instant: string | undefined;
};
export type PositionerProps = Div &
  BaseProps<MenuPositionerState> &
  PositionerOptions & {
    anchor?: unknown;
    collisionBoundary?: unknown;
    collisionPadding?: Padding;
    sticky?: boolean;
    arrowPadding?: number;
    disableAnchorTracking?: boolean;
  };

export function Positioner(props: PositionerProps) {
  const menu = useMenu("Positioner");
  const store = menu.store;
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
  const state: MenuPositionerState = merge(positionerState(store), {
    nested: menu.nested,
    get instant() {
      return menu.instant();
    },
  });
  const side = (): Side => {
    if (props.side) return props.side;
    if (menu.nested) return "inline-end";
    return menu.menubar?.orientation() === "vertical" ? "inline-end" : "bottom";
  };
  const align = (): Align =>
    props.align ??
    (menu.nested || menu.menubar || menu.contextMenu ? "start" : "center");
  // A context menu at the pointer overlaps it slightly, like native menus. The offsets move the
  // point itself, so the popup still sits fully below its anchor when the side is measured.
  const pointer = () => menu.contextMenu && !props.side && align() !== "center";
  createEffect(
    (): [number, number] =>
      pointer()
        ? [
            (props.alignOffset ?? 2) * (align() === "end" ? -1 : 1),
            props.sideOffset ?? -5,
          ]
        : [0, 0],
    (shift) => {
      menu.pointerShift.current = shift;
    },
  );
  const style = usePlacement(store, () => ({
    ...placementOf(props, side(), align()),
    sideOffset: pointer() ? 0 : props.sideOffset,
    alignOffset: pointer() ? 0 : props.alignOffset,
    positionMethod: menu.contextMenu ? "fixed" : props.positionMethod,
    arrowPadding: menu.contextMenu ? 0 : props.arrowPadding,
    // Base UI shifts a context menu on both axes unless its side flips.
    shiftSide:
      menu.contextMenu &&
      !(
        typeof props.collisionAvoidance === "object" &&
        props.collisionAvoidance.side === "flip"
      ),
  }));
  return (
    <>
      {renderElement("div", rest, {
        state,
        attributes: {
          ...positionerAttributes,
          "data-instant": (s) => s.instant,
        },
        props: {
          id: store.id,
          popover: "manual",
          role: "presentation",
          ref: store.setPositioner,
          get style() {
            return style();
          },
        },
      })}
      {/* After the positioner, so showing it never moves the open popover. */}
      <Show when={menu.modal() && store.mounted()}>
        <InternalBackdrop
          inert={!store.open()}
          cutout={
            menu.contextMenu
              ? undefined
              : (menu.menubar?.element() ?? store.trigger())
          }
          onContextMenu={
            menu.contextMenu ? (event) => event.preventDefault() : undefined
          }
        />
      </Show>
    </>
  );
}

export namespace Positioner {
  export type Props = PositionerProps;
  export type State = MenuPositionerState;
}

export type MenuPopupState = PopupState & {
  nested: boolean;
  instant: string | undefined;
};
export type PopupProps = Div &
  BaseProps<MenuPopupState> & { finalFocus?: unknown };

/** Moves the virtual highlight of a filterable menu, `0` picks the first item. */
function moveHighlight(
  menu: ReturnType<typeof useMenu>,
  filter: FilterState,
  step: number,
) {
  const list = menuItems(menu.store);
  if (!list.length) return filter.setHighlighted(undefined);
  const current = filter.highlighted();
  const index = current ? list.indexOf(current) : -1;
  const wrap = Boolean(filter.options.autoHighlight) || menu.loopFocus();
  let next = step === 0 ? 0 : index === -1 ? (step > 0 ? 0 : -1) : index + step;
  if (next >= list.length) next = wrap ? 0 : list.length - 1;
  if (next < 0) next = wrap || index === -1 ? list.length - 1 : 0;
  const item = list[next];
  filter.setHighlighted(item);
  item?.scrollIntoView({ block: "nearest" });
}

export function Popup(props: PopupProps) {
  const menu = useMenu("Popup");
  const store = menu.store;
  const rest = omit(props, "finalFocus");
  const navigation = createListNavigation({
    items: () => menuItems(store),
    orientation: menu.orientation,
    loop: menu.loopFocus,
  });
  createEffect(
    () => store.mounted() && store.transitionStatus() === "starting",
    (opened) => {
      if (!opened) return;
      requestAnimationFrame(() => {
        // A close before this frame must win, or focus would land in a closed popup.
        if (!store.open()) return;
        const focus = menu.openFocus.current;
        const filter = menu.filter;
        const input = filter?.input();
        if (filter && input) {
          input.focus({ preventScroll: true });
          if (focus === "first" || filter.options.autoHighlight === "always")
            moveHighlight(menu, filter, 0);
          return;
        }
        if (focus === "first") navigation.first();
        else if (focus === "last") navigation.last();
        else if (focus === "popup")
          (menu.list() ?? store.popup())?.focus({ preventScroll: true });
      });
    },
  );
  const state: MenuPopupState = merge(popupState(store), {
    nested: menu.nested,
    get instant() {
      return menu.instant();
    },
  });
  return renderElement("div", rest, {
    state,
    attributes: {
      ...popupAttributes,
      "data-instant": (s: MenuPopupState) => s.instant,
    },
    props: {
      id: `${store.id}-popup`,
      tabindex: -1,
      ref: store.setPopup,
      get role() {
        return menu.list() ? "presentation" : "menu";
      },
      get "aria-orientation"() {
        return !menu.list() && menu.orientation() === "horizontal"
          ? "horizontal"
          : undefined;
      },
      get "aria-labelledby"() {
        return menu.list() ? undefined : store.trigger()?.id || undefined;
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (
          !(event.target instanceof Element) ||
          event.target.closest("[popover]") !== store.positioner()
        )
          return;
        if (event.key === "Tab") {
          menu.closeAll(eventDetails("focus-out", event));
          return;
        }
        if (
          menu.nested &&
          event.key ===
            (menu.orientation() === "vertical" ? "ArrowLeft" : "ArrowUp")
        ) {
          event.preventDefault();
          menu.setOpen(false, eventDetails("list-navigation", event));
          const trigger = store.trigger();
          const owner = menu.parent?.filter;
          const input = owner?.input();
          if (owner && input) {
            input.focus();
            owner.setHighlighted(trigger);
          } else trigger?.focus();
          return;
        }
        if (event.target instanceof HTMLInputElement) return;
        menu.highlightCause.current = event;
        navigation.onKeyDown(event);
      },
      onPointerEnter: () => menu.hover.cancel(),
      onPointerLeave: (event: PointerEvent) => {
        menu.hover.leave(event);
        const popup = store.popup();
        if (
          !menu.filter &&
          popup &&
          popup.contains(document.activeElement) &&
          event.pointerType !== "touch"
        )
          if (![...menu.submenus].some((submenu) => submenu.open())) {
            menu.highlightCause.current = event;
            (menu.list() ?? popup).focus({ preventScroll: true });
          }
      },
    },
  });
}

export namespace Popup {
  export type Props = PopupProps;
  export type State = MenuPopupState;
}

export type ViewportProps = Div & BaseProps<ViewportState>;

/** Keeps a snapshot of the previous trigger's content while the new content animates in. */
export function Viewport(props: ViewportProps) {
  return renderViewport(useMenu("Viewport"), props);
}

export namespace Viewport {
  export type Props = ViewportProps;
  export type State = ViewportState;
}

export function Arrow(props: Div & BaseProps<ArrowState>) {
  const store = useMenu("Arrow").store;
  return renderArrow(store, props, arrowState(store));
}

export namespace Arrow {
  export type Props = Div & BaseProps<ArrowState>;
  export type State = ArrowState;
}

// Items

export type ItemState = { disabled: boolean; highlighted: boolean };

function closeSubmenus(
  menu: ReturnType<typeof useMenu>,
  except: Element | undefined,
) {
  for (const submenu of menu.submenus)
    if (submenu.open() && submenu.trigger() !== except)
      submenu.setOpen(false, eventDetails("sibling-open"));
}

/** Registers an item with the filter that owns it, `visible` turns false when the query excludes it. */
function createFilterable(
  filter: FilterState | null,
  label: () => string | undefined,
) {
  const [text, setText] = createSignal("");
  let node: HTMLElement | undefined;
  const visible = () => !filter || filter.matches(label() ?? text());
  const group = useContext(VisibilityContext);
  onSettled(() => {
    if (!filter) return;
    setText(node?.textContent ?? "");
    const unregister = filter.visibility.register(visible, () => node);
    const leave = group?.register(visible);
    return () => {
      unregister();
      leave?.();
    };
  });
  return {
    // Reads the signal first, so the comparison stays tracked before the ref ran.
    isHighlighted: (owner: FilterState) => {
      const current = owner.highlighted();
      return current !== undefined && current === node;
    },
    visible,
    ref: (el: HTMLElement) => {
      node = el;
    },
  };
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** Reports a focus highlight to `onItemHighlighted`, and the loss of it once focus leaves the items. */
function focusHighlight(menu: ReturnType<typeof useMenu>) {
  return {
    onFocus: (event: FocusEvent) => {
      if (event.currentTarget instanceof HTMLElement)
        menu.reportHighlight(event.currentTarget);
    },
    onBlur: (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (!(next instanceof Element) || !next.matches("[role^=menuitem]"))
        menu.reportHighlight(undefined);
    },
  };
}

function createItem(options: {
  menu: ReturnType<typeof useMenu>;
  disabled: () => boolean;
  closeOnClick: () => boolean;
  label: () => string | undefined;
  onActivate?: (event: MouseEvent) => void;
  /** Activates on the release of the right button that opened a context menu, like Base UI. */
  releaseActivates?: boolean;
}) {
  const [focused, setFocused] = createSignal(false);
  const menu = options.menu;
  const filter = menu.filter;
  const filterable = createFilterable(filter, options.label);
  const id = useId("menu-item");
  const highlighted = () =>
    filter ? filterable.isHighlighted(filter) : focused();
  const report = focusHighlight(menu);
  const props = {
    id,
    tabindex: -1,
    ref: filterable.ref,
    get hidden() {
      return filterable.visible() ? undefined : true;
    },
    get "aria-disabled"() {
      return options.disabled() ? "true" : undefined;
    },
    onFocus: (event: FocusEvent) => {
      setFocused(true);
      if (!filter) report.onFocus(event);
      closeSubmenus(
        menu,
        event.currentTarget instanceof Element
          ? event.currentTarget
          : undefined,
      );
    },
    onBlur: (event: FocusEvent) => {
      setFocused(false);
      if (!filter) report.onBlur(event);
    },
    onMouseDown: (event: MouseEvent) => {
      if (filter) event.preventDefault();
    },
    onMouseUp: (event: MouseEvent) => {
      const start = menu.mouseUpActivates.current;
      if (!options.releaseActivates || !start || event.button !== 2) return;
      menu.mouseUpActivates.current = null;
      // Off macOS this release ends the right click that opened the menu.
      if (
        !isMac() ||
        (Math.abs(event.clientX - start.x) <= 1 &&
          Math.abs(event.clientY - start.y) <= 1)
      )
        return;
      if (event.currentTarget instanceof HTMLElement)
        event.currentTarget.click();
    },
    onPointerMove: (event: PointerEvent) => {
      if (event.pointerType === "touch" || !menu.highlightItemOnHover()) return;
      const target = event.currentTarget;
      if (!(target instanceof HTMLElement)) return;
      menu.highlightCause.current = event;
      if (filter) {
        if (filter.highlighted() === target) return;
        filter.setKeyboard(false);
        filter.setHighlighted(target);
        closeSubmenus(menu, target);
      } else if (document.activeElement !== target)
        target.focus({ preventScroll: true });
    },
    onClick: (event: MouseEvent) => {
      if (options.disabled()) {
        event.preventDefault();
        return;
      }
      options.onActivate?.(event);
      if (options.closeOnClick())
        menu.closeAll(eventDetails("item-press", event));
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.target !== event.currentTarget) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (event.currentTarget instanceof HTMLElement)
          event.currentTarget.click();
      }
    },
  };
  return { highlighted, props };
}

export type ItemProps = Div &
  BaseProps<ItemState> & {
    disabled?: boolean;
    label?: string;
    closeOnClick?: boolean;
    nativeButton?: boolean;
  };

export function Item(props: ItemProps) {
  const menu = useMenu("Item");
  const rest = omit(props, "disabled", "label", "closeOnClick", "nativeButton");
  const disabled = () => props.disabled ?? false;
  const item = createItem({
    menu,
    disabled,
    closeOnClick: () => props.closeOnClick ?? true,
    label: () => props.label,
    releaseActivates: true,
  });
  const state: ItemState = {
    get disabled() {
      return disabled();
    },
    get highlighted() {
      return item.highlighted();
    },
  };
  const own = merge(
    {
      role: "menuitem",
      get "data-label"() {
        return props.label;
      },
    },
    item.props,
  );
  return renderElement("div", rest, {
    state,
    attributes: {
      "data-disabled": (s) => s.disabled,
      "data-highlighted": (s) => s.highlighted,
    },
    props: own,
  });
}

export namespace Item {
  export type Props = ItemProps;
  export type State = ItemState;
}

export type LinkItemState = { highlighted: boolean };
export type LinkItemProps = Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  "class" | "style"
> &
  BaseProps<LinkItemState> & { label?: string; closeOnClick?: boolean };

export function LinkItem(props: LinkItemProps) {
  const menu = useMenu("LinkItem");
  const rest = omit(props, "label", "closeOnClick");
  const item = createItem({
    menu,
    disabled: () => false,
    closeOnClick: () => props.closeOnClick ?? false,
    label: () => props.label,
  });
  const state: LinkItemState = {
    get highlighted() {
      return item.highlighted();
    },
  };
  const own = merge({ role: "menuitem" }, item.props, {
    // A link activates natively on Enter, only Space needs help.
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === " " && event.currentTarget instanceof HTMLElement) {
        event.preventDefault();
        event.currentTarget.click();
      }
    },
  });
  return renderElement("a", rest, {
    state,
    attributes: { "data-highlighted": (s) => s.highlighted },
    props: own,
  });
}

export namespace LinkItem {
  export type Props = LinkItemProps;
  export type State = LinkItemState;
}

export type CheckableState = {
  disabled: boolean;
  highlighted: boolean;
  checked: boolean;
};
type CheckedDetails = BaseChangeEventDetails<"item-press">;

const checkedAttributes = {
  "data-checked": (s: CheckableState) => s.checked,
  "data-unchecked": (s: CheckableState) => !s.checked,
  "data-disabled": (s: CheckableState) => s.disabled,
  "data-highlighted": (s: CheckableState) => s.highlighted,
};

const CheckedContext = createContext<CheckableState | null>(null);

export type CheckboxItemProps = Div &
  BaseProps<CheckableState> & {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean, details: CheckedDetails) => void;
    disabled?: boolean;
    label?: string;
    closeOnClick?: boolean;
    nativeButton?: boolean;
  };

export function CheckboxItem(props: CheckboxItemProps) {
  const menu = useMenu("CheckboxItem");
  const rest = omit(
    props,
    "checked",
    "defaultChecked",
    "onCheckedChange",
    "disabled",
    "label",
    "closeOnClick",
    "nativeButton",
  );
  const [checked, setChecked] = createControllable<boolean, "item-press">({
    value: () => props.checked,
    defaultValue: () => props.defaultChecked ?? false,
    onChange: (next, details) => props.onCheckedChange?.(next, details),
  });
  const disabled = () => props.disabled ?? false;
  const item = createItem({
    menu,
    disabled,
    closeOnClick: () => props.closeOnClick ?? false,
    label: () => props.label,
    onActivate: (event) =>
      setChecked(!checked(), eventDetails("item-press", event)),
  });
  const state: CheckableState = {
    get disabled() {
      return disabled();
    },
    get highlighted() {
      return item.highlighted();
    },
    get checked() {
      return checked();
    },
  };
  const own = merge(
    {
      role: "menuitemcheckbox",
      get "aria-checked"() {
        return checked() ? "true" : "false";
      },
      get "data-label"() {
        return props.label;
      },
    },
    item.props,
  );
  return (
    <CheckedContext value={state}>
      {renderElement("div", rest, {
        state,
        attributes: checkedAttributes,
        props: own,
      })}
    </CheckedContext>
  );
}

export namespace CheckboxItem {
  export type Props = CheckboxItemProps;
  export type State = CheckableState;
}

export type IndicatorState = CheckableState & {
  transitionStatus: TransitionStatus;
};
export type IndicatorProps = Omit<
  JSX.HTMLAttributes<HTMLSpanElement>,
  "class" | "style"
> &
  BaseProps<IndicatorState> & { keepMounted?: boolean };

function Indicator(props: IndicatorProps, part: string) {
  const item = useContext(CheckedContext);
  if (!item)
    throw new Error(`Base UI: <Menu.${part}> must be placed within its item.`);
  const rest = omit(props, "keepMounted");
  const state: IndicatorState = {
    get checked() {
      return item.checked;
    },
    get disabled() {
      return item.disabled;
    },
    get highlighted() {
      return item.highlighted;
    },
    transitionStatus: undefined,
  };
  return (
    <Show when={props.keepMounted || item.checked}>
      {renderElement("span", rest, {
        state,
        attributes: {
          ...checkedAttributes,
          ...transitionAttributes<IndicatorState>(),
        },
        props: { "aria-hidden": "true" },
      })}
    </Show>
  );
}

export function CheckboxItemIndicator(props: IndicatorProps) {
  return Indicator(props, "CheckboxItemIndicator");
}

export namespace CheckboxItemIndicator {
  export type Props = IndicatorProps;
  export type State = IndicatorState;
}

type RadioGroupContext = {
  value: () => unknown;
  setValue: (value: unknown, details: CheckedDetails) => void;
  disabled: () => boolean;
};

const RadioGroupContext = createContext<RadioGroupContext | null>(null);

/** A group inside a filterable menu hides, label included, once the query excludes all its items. */
function createFilterGroup() {
  const filter = useContext(MenuContext)?.filter;
  if (!filter) return { hidden: () => false, visibility: null };
  const visibility = createVisibility();
  const parent = useContext(VisibilityContext);
  if (parent) onCleanup(parent.register(visibility.any));
  return {
    hidden: () => filter.query().trim() !== "" && !visibility.any(),
    visibility,
  };
}

export type RadioGroupState = { disabled: boolean };
export type RadioGroupProps = Div &
  BaseProps<RadioGroupState> & {
    value?: unknown;
    defaultValue?: unknown;
    onValueChange?: (value: unknown, details: CheckedDetails) => void;
    disabled?: boolean;
  };

export function RadioGroup(props: RadioGroupProps) {
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "disabled",
  );
  const [value, setValue] = createControllable<unknown, "item-press">({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    onChange: (next, details) => props.onValueChange?.(next, details),
  });
  const context: RadioGroupContext = {
    value,
    setValue: (next, details) => setValue(next, details),
    disabled: () => props.disabled ?? false,
  };
  const state: RadioGroupState = {
    get disabled() {
      return context.disabled();
    },
  };
  const group = createFilterGroup();
  return (
    <VisibilityContext value={group.visibility}>
      <RadioGroupContext value={context}>
        {renderElement("div", rest, {
          state,
          attributes: { "data-disabled": (s) => s.disabled },
          props: {
            role: "group",
            get hidden() {
              return group.hidden() || undefined;
            },
          },
        })}
      </RadioGroupContext>
    </VisibilityContext>
  );
}

export namespace RadioGroup {
  export type Props = RadioGroupProps;
  export type State = RadioGroupState;
}

export type RadioItemProps = Div &
  BaseProps<CheckableState> & {
    value: unknown;
    disabled?: boolean;
    label?: string;
    closeOnClick?: boolean;
    nativeButton?: boolean;
  };

export function RadioItem(props: RadioItemProps) {
  const menu = useMenu("RadioItem");
  const group = useContext(RadioGroupContext);
  if (!group)
    throw new Error(
      "Base UI: <Menu.RadioItem> must be placed within <Menu.RadioGroup>.",
    );
  const rest = omit(
    props,
    "value",
    "disabled",
    "label",
    "closeOnClick",
    "nativeButton",
  );
  const disabled = () => (props.disabled ?? false) || group.disabled();
  const checked = () => Object.is(group.value(), props.value);
  const item = createItem({
    menu,
    disabled,
    closeOnClick: () => props.closeOnClick ?? false,
    label: () => props.label,
    onActivate: (event) => {
      if (!checked())
        group.setValue(props.value, eventDetails("item-press", event));
    },
  });
  const state: CheckableState = {
    get disabled() {
      return disabled();
    },
    get highlighted() {
      return item.highlighted();
    },
    get checked() {
      return checked();
    },
  };
  const own = merge(
    {
      role: "menuitemradio",
      get "aria-checked"() {
        return checked() ? "true" : "false";
      },
      get "data-label"() {
        return props.label;
      },
    },
    item.props,
  );
  return (
    <CheckedContext value={state}>
      {renderElement("div", rest, {
        state,
        attributes: checkedAttributes,
        props: own,
      })}
    </CheckedContext>
  );
}

export namespace RadioItem {
  export type Props = RadioItemProps;
  export type State = CheckableState;
}

export function RadioItemIndicator(props: IndicatorProps) {
  return Indicator(props, "RadioItemIndicator");
}

export namespace RadioItemIndicator {
  export type Props = IndicatorProps;
  export type State = IndicatorState;
}

// Group, GroupLabel, Separator

const GroupContext = createContext<{ labelId: string } | null>(null);

export function Group(props: Div & BaseProps<Record<string, never>>) {
  const labelId = useId("menu-group-label");
  const group = createFilterGroup();
  return (
    <VisibilityContext value={group.visibility}>
      <GroupContext value={{ labelId }}>
        {renderElement("div", props, {
          state: {},
          props: {
            role: "group",
            "aria-labelledby": labelId,
            get hidden() {
              return group.hidden() || undefined;
            },
          },
        })}
      </GroupContext>
    </VisibilityContext>
  );
}

export namespace Group {
  export type Props = Div & BaseProps<Record<string, never>>;
  export type State = Record<string, never>;
}

export function GroupLabel(props: Div & BaseProps<Record<string, never>>) {
  const group = useContext(GroupContext);
  return renderElement("div", props, {
    state: {},
    props: { id: group?.labelId, role: "presentation" },
  });
}

export namespace GroupLabel {
  export type Props = Div & BaseProps<Record<string, never>>;
  export type State = Record<string, never>;
}

export { Separator } from "../separator";

// Submenu trigger

export type SubmenuTriggerState = {
  disabled: boolean;
  highlighted: boolean;
  open: boolean;
};
export type SubmenuTriggerProps = Div &
  BaseProps<SubmenuTriggerState> & {
    disabled?: boolean;
    label?: string;
    delay?: number;
    closeDelay?: number;
    openOnHover?: boolean;
    nativeButton?: boolean;
  };

export function SubmenuTrigger(props: SubmenuTriggerProps) {
  const submenu = useMenu("SubmenuTrigger");
  const parent = submenu.parent;
  if (!parent)
    throw new Error(
      "Base UI: <Menu.SubmenuTrigger> must be placed within <Menu.SubmenuRoot>.",
    );
  const store = submenu.store;
  const filter = parent.filter;
  const rest = omit(
    props,
    "disabled",
    "label",
    "delay",
    "closeDelay",
    "openOnHover",
    "nativeButton",
  );
  const disabled = () => (props.disabled ?? false) || submenu.disabled();
  const [focused, setFocused] = createSignal(false);
  const filterable = createFilterable(filter, () => props.label);
  const highlighted = () =>
    filter ? filterable.isHighlighted(filter) : focused();
  const id = useId("menu-submenu-trigger");
  const report = focusHighlight(parent);
  let hoverTimer = 0;
  const open = (focus: OpenFocus, event: Event, reason: OpenChangeReason) => {
    if (disabled()) return;
    submenu.openFocus.current = focus;
    submenu.setOpen(true, eventDetails(reason, event, store.trigger()));
  };
  const hoverOpen = (event: PointerEvent) => {
    if ((props.openOnHover ?? true) && !store.open() && !hoverTimer)
      hoverTimer = window.setTimeout(() => {
        hoverTimer = 0;
        open("none", event, "trigger-hover");
      }, props.delay ?? 100);
  };
  onCleanup(() => clearTimeout(hoverTimer));
  const state: SubmenuTriggerState = {
    get disabled() {
      return disabled();
    },
    get highlighted() {
      return highlighted();
    },
    get open() {
      return store.open();
    },
  };
  return renderElement("div", rest, {
    state,
    attributes: {
      "data-disabled": (s) => s.disabled,
      "data-highlighted": (s) => s.highlighted,
      "data-popup-open": (s) => s.open,
    },
    props: {
      id,
      role: "menuitem",
      tabindex: -1,
      ref: (element: HTMLElement) => {
        filterable.ref(element);
        store.setTrigger(element);
      },
      get hidden() {
        return filterable.visible() ? undefined : true;
      },
      "aria-haspopup": "menu",
      get "aria-expanded"() {
        return store.open() ? "true" : "false";
      },
      get "aria-controls"() {
        return store.open() ? store.popup()?.id : undefined;
      },
      get "aria-disabled"() {
        return disabled() ? "true" : undefined;
      },
      get "data-label"() {
        return props.label;
      },
      onFocus: (event: FocusEvent) => {
        setFocused(true);
        if (filter) filter.setHighlighted(store.trigger());
        else report.onFocus(event);
        closeSubmenus(
          parent,
          event.currentTarget instanceof Element
            ? event.currentTarget
            : undefined,
        );
      },
      onBlur: (event: FocusEvent) => {
        setFocused(false);
        if (!filter) report.onBlur(event);
      },
      onMouseDown: (event: MouseEvent) => {
        if (filter) event.preventDefault();
      },
      onPointerMove: (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        const target = event.currentTarget;
        if (!(target instanceof HTMLElement)) return;
        parent.highlightCause.current = event;
        if (filter) {
          if (filter.highlighted() !== target) {
            filter.setHighlighted(target);
            closeSubmenus(parent, target);
          }
        } else if (document.activeElement !== target)
          target.focus({ preventScroll: true });
        hoverOpen(event);
      },
      onPointerLeave: () => {
        clearTimeout(hoverTimer);
        hoverTimer = 0;
      },
      onClick: (event: MouseEvent) =>
        open(event.detail === 0 ? "first" : "popup", event, "trigger-press"),
      onKeyDown: (event: KeyboardEvent) => {
        if (event.target !== event.currentTarget) return;
        const into =
          parent.orientation() === "vertical" ? "ArrowRight" : "ArrowDown";
        if (event.key === into || event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          if (store.open()) menuItems(store)[0]?.focus();
          else open("first", event, "trigger-press");
        }
      },
    },
  });
}

export namespace SubmenuTrigger {
  export type Props = SubmenuTriggerProps;
  export type State = SubmenuTriggerState;
}

// Filtering

export type FilterProviderProps = FilterOptions & { children?: JSX.Element };

/** Makes the `Menu.Root` or `Menu.SubmenuRoot` directly inside filterable. */
export function FilterProvider(props: FilterProviderProps) {
  return (
    <FilterProviderContext value={props}>
      {props.children}
    </FilterProviderContext>
  );
}

export namespace FilterProvider {
  export type Props = FilterProviderProps;
  export type State = Record<string, never>;
  export type ChangeEventReason = FilterChangeReason;
  export type ChangeEventDetails = FilterChangeDetails;
}

function useFilterPart(part: string) {
  const menu = useMenu(part);
  if (!menu.filter)
    throw new Error(
      `Base UI: <Menu.${part}> must be placed within a menu wrapped in <Menu.FilterProvider>.`,
    );
  return { menu, filter: menu.filter };
}

export type InputState = { highlighted: boolean };
export type InputProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "class" | "style"
> &
  BaseProps<InputState>;

export function Input(props: InputProps) {
  const { menu, filter } = useFilterPart("Input");
  const fallbackId = useId("menu-input");
  const [composing, setComposing] = createSignal<string | null>(null);
  const [focusVisible, setFocusVisible] = createSignal(false);
  const commit = (value: string, event: Event) => {
    if (!menu.store.open()) return;
    filter.setQuery(
      value,
      eventDetails(value === "" ? "input-clear" : "input-change", event),
    );
  };
  const state: InputState = {
    get highlighted() {
      return focusVisible() && (!filter.keyboard() || !filter.highlighted());
    },
  };
  return renderElement("input", props, {
    state,
    attributes: { "data-highlighted": (s) => s.highlighted },
    props: {
      get id() {
        return props.id ?? fallbackId;
      },
      ref: filter.setInput,
      type: "text",
      role: "searchbox",
      inputmode: "search",
      autocomplete: "off",
      spellcheck: false,
      autocorrect: "off",
      autocapitalize: "none",
      get disabled() {
        return menu.disabled() || undefined;
      },
      get value() {
        return composing() ?? filter.query();
      },
      get "aria-activedescendant"() {
        return filter.highlighted()?.id || undefined;
      },
      get "aria-controls"() {
        return menu.list()?.id;
      },
      onCompositionStart: (event: CompositionEvent) => {
        if (event.currentTarget instanceof HTMLInputElement)
          setComposing(event.currentTarget.value);
      },
      onCompositionEnd: (event: CompositionEvent) => {
        setComposing(null);
        if (event.currentTarget instanceof HTMLInputElement)
          commit(event.currentTarget.value, event);
      },
      onInput: (event: InputEvent) => {
        if (!(event.currentTarget instanceof HTMLInputElement)) return;
        if (event.isComposing) setComposing(event.currentTarget.value);
        else commit(event.currentTarget.value, event);
      },
      onKeyDown: (event: KeyboardEvent) => {
        filter.setKeyboard(true);
        const current = filter.highlighted();
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          moveHighlight(menu, filter, event.key === "ArrowDown" ? 1 : -1);
        } else if (event.key === "Enter" && current) {
          event.preventDefault();
          current.click();
        } else if (
          event.key === "ArrowRight" &&
          current?.getAttribute("aria-haspopup") === "menu"
        ) {
          event.preventDefault();
          current.click();
        }
      },
      onPointerDown: () => filter.setKeyboard(false),
      onFocus: () => setFocusVisible(true),
      onBlur: () => setFocusVisible(false),
    },
  });
}

export namespace Input {
  export type Props = InputProps;
  export type State = InputState;
}

export type ListProps = Div & BaseProps<Record<string, never>>;

/** Holds the `menu` role so other content, like a filter input, can share the popup. */
export function List(props: ListProps) {
  const menu = useMenu("List");
  const fallbackId = useId("menu-list");
  onCleanup(() => menu.setList(undefined));
  return renderElement("div", props, {
    state: {},
    props: {
      get id() {
        return props.id ?? fallbackId;
      },
      role: "menu",
      tabindex: -1,
      ref: menu.setList,
      get "aria-orientation"() {
        return menu.orientation() === "horizontal" ? "horizontal" : undefined;
      },
      get "aria-labelledby"() {
        return menu.store.trigger()?.id || undefined;
      },
    },
  });
}

export namespace List {
  export type Props = ListProps;
  export type State = Record<string, never>;
}

export type ClearState = { disabled: boolean };
export type ClearProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<ClearState> & { disabled?: boolean; nativeButton?: boolean };

/** Clears the query, rendered only while the input has text. */
export function Clear(props: ClearProps) {
  const { menu, filter } = useFilterPart("Clear");
  const rest = omit(props, "disabled", "nativeButton");
  const disabled = () => menu.disabled() || (props.disabled ?? false);
  const state: ClearState = {
    get disabled() {
      return disabled();
    },
  };
  const button = buttonProps({
    disabled,
    native: () => props.nativeButton ?? true,
  });
  const own = merge(button, {
    tabindex: -1,
    "aria-hidden": "true",
    onMouseDown: (event: MouseEvent) => event.preventDefault(),
    onClick: (event: MouseEvent) => {
      if (disabled()) return;
      filter.setQuery("", eventDetails("clear-press", event));
      filter.input()?.focus({ preventScroll: true });
    },
  });
  return (
    <Show when={filter.query() !== ""}>
      {renderElement("button", rest, {
        state,
        attributes: { "data-disabled": (s) => s.disabled },
        props: own,
      })}
    </Show>
  );
}

export namespace Clear {
  export type Props = ClearProps;
  export type State = ClearState;
}

export type EmptyProps = Div & BaseProps<Record<string, never>>;

/** Shown when the query matches no item. */
export function Empty(props: EmptyProps) {
  const { filter } = useFilterPart("Empty");
  return (
    <Show when={filter.query().trim() !== "" && !filter.visibility.any()}>
      {renderElement("div", props, {
        state: {},
        props: {
          role: "status",
          "aria-live": "polite",
          "aria-atomic": "true",
        },
      })}
    </Show>
  );
}

export namespace Empty {
  export type Props = EmptyProps;
  export type State = Record<string, never>;
}

export { getFilter as useFilter } from "../internals/filter";
