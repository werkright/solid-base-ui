import type { JSX } from "@solidjs/web";
import {
  createContext,
  createSignal,
  createUniqueId,
  omit,
  useContext,
  type ParentProps,
} from "solid-js";
import { dataAttr } from "../utils/data";

type Side = "top" | "bottom";
type Align = "start" | "center" | "end";

type MenuContext = {
  id: string;
  open: () => boolean;
  setOpen: (open: boolean) => void;
};

type Placement = {
  side: () => Side;
  align: () => Align;
  sideOffset: () => number;
};

const PositionerContext = createContext<Placement>({
  side: () => "bottom",
  align: () => "center",
  sideOffset: () => 4,
});

const MenuContext = createContext<MenuContext | null>(null);

function useMenu(): MenuContext {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error("Menu parts need a Menu.Root");
  return ctx;
}

/** Holds the open state, the popover itself lives in Menu.Popup. */
function Root(props: ParentProps) {
  const id = `menu-${createUniqueId().replace(/[^\w-]/g, "")}`;
  const [open, setOpen] = createSignal(false);
  const context: MenuContext = { id, open, setOpen };
  return <MenuContext value={context}>{props.children}</MenuContext>;
}

/** Opens the popup through the Popover API, so it works before hydration too. */
function Trigger(props: JSX.IntrinsicElements["button"]) {
  const menu = useMenu();
  return (
    <button
      type="button"
      popovertarget={menu.id}
      aria-haspopup="menu"
      data-popup-open={dataAttr(menu.open())}
      ref={(el) => el.style.setProperty("anchor-name", `--${menu.id}`)}
      {...props}
    />
  );
}

/** Where the popup sits next to the trigger, mapped onto CSS anchor positioning. */
function Positioner(
  props: ParentProps<{ side?: Side; align?: Align; sideOffset?: number }>,
) {
  const placement: Placement = {
    side: () => props.side ?? "bottom",
    align: () => props.align ?? "center",
    sideOffset: () => props.sideOffset ?? 4,
  };
  return (
    <PositionerContext value={placement}>{props.children}</PositionerContext>
  );
}

const AREA: Record<Align, string> = {
  start: "span-right",
  center: "center",
  end: "span-left",
};

const items = (popup: HTMLElement) => [
  ...popup.querySelectorAll<HTMLElement>(
    "[role=menuitem]:not([data-disabled])",
  ),
];

function Popup(props: JSX.IntrinsicElements["div"]) {
  const menu = useMenu();
  const placement = useContext(PositionerContext);
  const rest = omit(props, "onKeyDown", "onClick");
  const place = (el: HTMLElement) => {
    el.style.setProperty("position-anchor", `--${menu.id}`);
    el.style.setProperty(
      "position-area",
      `${placement.side()} ${AREA[placement.align()]}`,
    );
    el.style.setProperty("position-try-fallbacks", "flip-block");
    el.style.setProperty("margin", "0");
    el.style.setProperty(
      placement.side() === "bottom" ? "margin-top" : "margin-bottom",
      `${placement.sideOffset()}px`,
    );
  };
  return (
    <div
      {...rest}
      id={menu.id}
      popover
      role="menu"
      ref={place}
      data-side={placement.side()}
      data-align={placement.align()}
      data-open={dataAttr(menu.open())}
      onToggle={(event) => {
        const open = event.newState === "open";
        menu.setOpen(open);
        if (open) items(event.currentTarget)[0]?.focus();
      }}
      onKeyDown={(event) => {
        if (typeof props.onKeyDown === "function") props.onKeyDown(event);
        const step =
          event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        const list = items(event.currentTarget);
        const index = list.findIndex((item) => item === document.activeElement);
        list[(index + step + list.length) % list.length]?.focus();
      }}
      onClick={(event) => {
        if (typeof props.onClick === "function") props.onClick(event);
        // Picking an item closes the menu, like Base UI's closeOnClick default.
        if (
          event.target instanceof Element &&
          event.target.closest("[role=menuitem]")
        )
          event.currentTarget.hidePopover();
      }}
    />
  );
}

function Item(props: JSX.IntrinsicElements["button"]) {
  return (
    <button
      type="button"
      role="menuitem"
      data-disabled={dataAttr(props.disabled === true)}
      {...props}
    />
  );
}

/** A menu entry that navigates, a real link so it works without script and opens in a new tab. */
function LinkItem(props: JSX.IntrinsicElements["a"]) {
  return <a role="menuitem" {...props} />;
}

function Separator(props: JSX.IntrinsicElements["div"]) {
  return <div role="separator" {...props} />;
}

export const Menu = {
  Root,
  Trigger,
  Positioner,
  Popup,
  Item,
  LinkItem,
  Separator,
};
