import type { JSX } from "@solidjs/web";
import { createContext, onCleanup, useContext } from "solid-js";
import { renderElement, type BaseProps } from "../internals/render";
import { eventDetails } from "../internals/state";
import { MenuContext, createMenu, type MenuRootProps } from "../menu/context";
import { FilterProviderContext } from "../menu/filter";
import type { Root as MenuRoot } from "../menu/parts";

export {
  Arrow,
  Backdrop,
  CheckboxItem,
  CheckboxItemIndicator,
  Group,
  GroupLabel,
  Item,
  LinkItem,
  Popup,
  Portal,
  Positioner,
  RadioGroup,
  RadioItem,
  RadioItemIndicator,
  Separator,
  SubmenuRoot,
  SubmenuTrigger,
} from "../menu/parts";

const LONG_PRESS = 500;

type ContextMenuContext = {
  menu: MenuContext;
  /** Moves the anchor to the point and opens the menu there. */
  openAt: (x: number, y: number, event: Event, touch: boolean) => void;
};

const ContextMenuContext = createContext<ContextMenuContext | null>(null);

// Root

export type RootProps = Omit<
  MenuRootProps,
  | "handle"
  | "triggerId"
  | "defaultTriggerId"
  | "modal"
  | "closeParentOnEsc"
  | "children"
> & {
  children?: JSX.Element;
  /** @deprecated Has no effect on Context Menu, like Base UI. */
  closeParentOnEsc?: boolean;
};

/** Opens a menu at the pointer on right click or long press. */
export function Root(props: RootProps) {
  const menu = createMenu(props, {
    contextMenu: true,
    filter: useContext(FilterProviderContext),
  });
  // Anchor positioning needs an element, so a fixed box sits at the pointer.
  let anchor: HTMLDivElement | undefined;
  onCleanup(() => anchor?.remove());
  const context: ContextMenuContext = {
    menu,
    openAt: (pointX, pointY, event, touch) => {
      const size = touch ? 10 : 0;
      const [shiftX, shiftY] = menu.pointerShift.current;
      const x = pointX + shiftX;
      const y = pointY + shiftY;
      // Beside the point, the box extends along the cross axis so the measured side stays unambiguous.
      const area =
        menu.store.positioner()?.style.getPropertyValue("position-area") ?? "";
      const beside = /^(left|right|inline-)/.test(area);
      const height = beside ? Math.max(size, 20) : size;
      const top = !beside
        ? y
        : /span-(top|block-start)/.test(area)
          ? y - height
          : /span-(bottom|block-end)/.test(area)
            ? y
            : y - height / 2;
      anchor ??= document.createElement("div");
      anchor.setAttribute("aria-hidden", "true");
      anchor.style.cssText = `position:fixed;left:${x}px;top:${top}px;width:${size}px;height:${height}px;pointer-events:none`;
      if (!anchor.isConnected) document.body.append(anchor);
      menu.store.setTrigger(anchor);
      menu.openFocus.current = "popup";
      menu.setOpen(true, eventDetails("trigger-press", event, anchor));
    },
  };
  return (
    <ContextMenuContext value={context}>
      <FilterProviderContext value={null}>
        <MenuContext value={menu}>{props.children}</MenuContext>
      </FilterProviderContext>
    </ContextMenuContext>
  );
}

export namespace Root {
  export type State = Record<string, never>;
  export type Props = RootProps;
  export type ChangeEventReason = MenuRoot.ChangeEventReason;
  export type ChangeEventDetails = MenuRoot.ChangeEventDetails;
  export type Actions = MenuRoot.Actions;
}

// Trigger

export type TriggerState = { open: boolean };
export type TriggerProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "style"
> &
  BaseProps<TriggerState>;

/** The area that opens the menu on right click or long press. */
export function Trigger(props: TriggerProps) {
  const context = useContext(ContextMenuContext);
  if (!context)
    throw new Error(
      "Base UI: <ContextMenu.Trigger> must be placed within <ContextMenu.Root>.",
    );
  const menu = context.menu;
  let pressTimer = 0;
  let releaseTimer = 0;
  let canRelease = false;
  let touchStart: { x: number; y: number } | undefined;
  let controller: AbortController | undefined;
  const cancelPress = () => {
    clearTimeout(pressTimer);
    touchStart = undefined;
  };
  onCleanup(() => {
    cancelPress();
    clearTimeout(releaseTimer);
    controller?.abort();
  });
  const openAt = (x: number, y: number, event: Event, touch: boolean) => {
    canRelease = false;
    context.openAt(x, y, event, touch);
    clearTimeout(releaseTimer);
    releaseTimer = window.setTimeout(() => (canRelease = true), LONG_PRESS);
  };
  const state: TriggerState = {
    get open() {
      return menu.store.open();
    },
  };
  return renderElement("div", props, {
    state,
    attributes: {
      "data-popup-open": (s) => s.open,
      "data-pressed": (s) => s.open,
    },
    props: {
      style: { "-webkit-touch-callout": "none" },
      onContextMenu: (event: MouseEvent) => {
        if (menu.disabled()) return;
        event.preventDefault();
        event.stopPropagation();
        openAt(event.clientX, event.clientY, event, false);
        menu.mouseUpActivates.current = { x: event.clientX, y: event.clientY };
        controller?.abort();
        controller = new AbortController();
        // Releasing a held right button outside the popup cancels the open, like native menus.
        document.addEventListener(
          "mouseup",
          (up) => {
            menu.mouseUpActivates.current = null;
            if (!canRelease) return;
            canRelease = false;
            const target = up.target;
            if (
              target instanceof Node &&
              menu.store.positioner()?.contains(target)
            )
              return;
            menu.setOpen(false, eventDetails("cancel-open", up));
          },
          { once: true, signal: controller.signal },
        );
      },
      onTouchStart: (event: TouchEvent) => {
        const touch = event.touches[0];
        if (menu.disabled() || event.touches.length !== 1 || !touch) {
          cancelPress();
          return;
        }
        event.stopPropagation();
        const point = { x: touch.clientX, y: touch.clientY };
        touchStart = point;
        clearTimeout(pressTimer);
        pressTimer = window.setTimeout(
          () => openAt(point.x, point.y, event, true),
          LONG_PRESS,
        );
      },
      onTouchMove: (event: TouchEvent) => {
        const touch = event.touches[0];
        if (event.touches.length !== 1 || !touch) return cancelPress();
        if (
          touchStart &&
          (Math.abs(touch.clientX - touchStart.x) > 10 ||
            Math.abs(touch.clientY - touchStart.y) > 10)
        )
          cancelPress();
      },
      onTouchEnd: cancelPress,
      onTouchCancel: cancelPress,
    },
  });
}

export namespace Trigger {
  export type Props = TriggerProps;
  export type State = TriggerState;
}
