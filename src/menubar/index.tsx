import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, omit, onSettled } from "solid-js";
import type { Orientation } from "../internals/composite";
import { renderElement, type BaseProps } from "../internals/render";
import { eventDetails, useId } from "../internals/state";
import { MenubarContext, type MenuContext } from "../menu/context";

export type MenubarState = {
  orientation: Orientation;
  modal: boolean;
  hasSubmenuOpen: boolean;
};

export type MenubarProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "style"
> &
  BaseProps<MenubarState> & {
    modal?: boolean;
    disabled?: boolean;
    orientation?: Orientation;
    loopFocus?: boolean;
  };

/** A row of menu triggers with roving focus that switches between open menus. */
export function Menubar(props: MenubarProps) {
  const rest = omit(props, "modal", "disabled", "orientation", "loopFocus");
  const fallbackId = useId("menubar");
  const [menus, setMenus] = createSignal<MenuContext[]>([], {
    ownedWrite: true,
  });
  const [tabStop, setTabStop] = createSignal<HTMLElement>();
  const [element, setElement] = createSignal<HTMLElement>();
  let root: HTMLElement | undefined;
  const triggers = () =>
    root
      ? [...root.querySelectorAll<HTMLElement>("[aria-haspopup=menu]")].filter(
          (trigger) =>
            !trigger.closest("[popover]") && !trigger.matches(":disabled"),
        )
      : [];
  const hasSubmenuOpen = createMemo(() =>
    menus().some((menu) => menu.store.open()),
  );
  const bar: MenubarContext = {
    orientation: () => props.orientation ?? "horizontal",
    modal: () => props.modal ?? true,
    disabled: () => props.disabled ?? false,
    loopFocus: () => props.loopFocus ?? true,
    menus,
    register: (menu) => {
      setMenus((list) => [...list, menu]);
      return () => setMenus((list) => list.filter((entry) => entry !== menu));
    },
    hasSubmenuOpen,
    tabStop,
    setTabStop: (target) => setTabStop(() => target),
    element,
  };
  onSettled(() => {
    const first = triggers()[0];
    if (first) setTabStop(() => first);
  });
  const state: MenubarState = {
    get orientation() {
      return bar.orientation();
    },
    get modal() {
      return bar.modal();
    },
    get hasSubmenuOpen() {
      return bar.hasSubmenuOpen();
    },
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target;
    if (event.defaultPrevented || !(target instanceof HTMLElement)) return;
    const horizontal = bar.orientation() === "horizontal";
    const previous = horizontal ? "ArrowLeft" : "ArrowUp";
    const next = horizontal ? "ArrowRight" : "ArrowDown";
    const list = triggers();
    const inPopup = target.closest("[popover]") !== null;
    if (inPopup && !horizontal) return;
    const open = inPopup
      ? menus().find((menu) => menu.store.open())
      : undefined;
    const from = inPopup ? open?.store.trigger() : target;
    const index = from ? list.indexOf(from) : -1;
    if (index === -1) return;
    let to: number;
    if (event.key === next) to = index + 1;
    else if (event.key === previous) to = index - 1;
    else if (!inPopup && event.key === "Home") to = 0;
    else if (!inPopup && event.key === "End") to = list.length - 1;
    else return;
    if (bar.loopFocus()) to = (to + list.length) % list.length;
    else to = Math.min(Math.max(to, 0), list.length - 1);
    const trigger = list[to];
    if (!trigger) return;
    event.preventDefault();
    trigger.focus();
    if (!inPopup) return;
    // Arrowing out of an open menu opens the neighbouring one on its first item.
    const menu = menus().find((entry) => entry.store.trigger() === trigger);
    if (!menu || menu.disabled()) return;
    menu.openFocus.current = "first";
    menu.setOpen(true, eventDetails("list-navigation", event, trigger));
  };
  return (
    <MenubarContext value={bar}>
      {renderElement("div", rest, {
        state,
        attributes: {
          "data-orientation": (s) => s.orientation,
          "data-modal": (s) => s.modal,
          "data-has-submenu-open": (s) => s.hasSubmenuOpen,
        },
        props: {
          role: "menubar",
          get id() {
            return props.id ?? fallbackId;
          },
          get "aria-orientation"() {
            return bar.orientation();
          },
          ref: (target: HTMLElement) => {
            root = target;
            setElement(() => target);
          },
          onKeyDown,
        },
      })}
    </MenubarContext>
  );
}

export namespace Menubar {
  export type Props = MenubarProps;
  export type State = MenubarState;
}
