import { isServer, type JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  merge,
  omit,
  onSettled,
  useContext,
} from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import { PrehydrationScript } from "../internals/prehydration";
import {
  renderElement,
  transitionAttributes,
  type BaseProps,
  type TransitionStatus,
} from "../internals/render";
import {
  RovingContext,
  createRoving,
  useRovingItem,
} from "../internals/roving";
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";
import { createTransitionStatus } from "../internals/transition";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
export type TabsOrientation = "horizontal" | "vertical";
export type TabsActivationDirection = "left" | "right" | "up" | "down" | "none";
export type TabValue = unknown;
export type TabsChangeEventReason = "none" | "disabled" | "missing" | "initial";
export type TabsChangeEventDetails =
  BaseChangeEventDetails<TabsChangeEventReason> & {
    activationDirection: TabsActivationDirection;
  };

type TabEntry = {
  element: HTMLElement;
  value: () => TabValue;
  disabled: () => boolean;
  id: () => string;
};

type PanelEntry = { element: HTMLElement; value: () => TabValue; id: string };

type RootContext = {
  value: () => TabValue;
  select: (value: TabValue, event: Event) => void;
  orientation: () => TabsOrientation;
  direction: () => TabsActivationDirection;
  tabs: () => TabEntry[];
  registerTab: (tab: TabEntry) => () => void;
  panels: () => PanelEntry[];
  registerPanel: (panel: PanelEntry) => () => void;
  tabElement: (value: TabValue) => HTMLElement | undefined;
};

const RootContext = createContext<RootContext | null>(null);

function useRoot(part: string) {
  const context = useContext(RootContext);
  if (!context)
    throw new Error(
      `Base UI: <Tabs.${part}> must be placed within <Tabs.Root>.`,
    );
  return context;
}

const byDocumentOrder = (a: { element: Node }, b: { element: Node }) =>
  a.element.compareDocumentPosition(b.element) &
  Node.DOCUMENT_POSITION_FOLLOWING
    ? -1
    : 1;

function computeDirection(
  from: HTMLElement | undefined,
  to: HTMLElement | undefined,
  oldValue: TabValue,
  newValue: TabValue,
  orientation: TabsOrientation,
): TabsActivationDirection {
  if (oldValue == null || newValue == null) return "none";
  const [edge, backward, forward] =
    orientation === "horizontal"
      ? (["left", "left", "right"] as const)
      : (["top", "up", "down"] as const);
  if (!from || !to) {
    if (
      from !== to &&
      (typeof oldValue === "number" || typeof oldValue === "string") &&
      typeof oldValue === typeof newValue
    )
      return String(newValue) > String(oldValue) ? forward : backward;
    return "none";
  }
  const before = from.getBoundingClientRect()[edge];
  const after = to.getBoundingClientRect()[edge];
  return after < before ? backward : after > before ? forward : "none";
}

// Root

export type RootState = {
  orientation: TabsOrientation;
  tabActivationDirection: TabsActivationDirection;
};

const rootAttributes = {
  "data-orientation": (s: RootState) => s.orientation,
  "data-activation-direction": (s: RootState) => s.tabActivationDirection,
};

export type RootProps = Div &
  BaseProps<RootState> & {
    value?: TabValue;
    defaultValue?: TabValue;
    orientation?: TabsOrientation;
    /** A method, so handlers typed for a narrower value are accepted. */
    onValueChange?(value: TabValue, details: TabsChangeEventDetails): void;
  };

export function Root(props: RootProps) {
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "orientation",
    "onValueChange",
  );
  const orientation = () => props.orientation ?? "horizontal";
  const [tabs, setTabs] = createSignal<TabEntry[]>([]);
  const [panels, setPanels] = createSignal<PanelEntry[]>([]);
  // Plain mirror for imperative lookups, so measuring never subscribes to the registry.
  let tabList: TabEntry[] = [];
  const tabElement = (value: TabValue) =>
    tabList.find((tab) => Object.is(tab.value(), value))?.element;
  const [local, setLocal] = createControllable<TabValue, TabsChangeEventReason>(
    {
      value: () => props.value,
      defaultValue: () => props.defaultValue ?? 0,
    },
  );
  const explicitDefault = () => props.defaultValue !== undefined;
  // Uncontrolled selections that miss or hit a disabled tab fall back to the first enabled tab.
  const value = createMemo<TabValue>(() => {
    const current = local();
    if (props.value !== undefined) return current;
    const list = tabs();
    if (!list.length) return current;
    const match = list.find((tab) => Object.is(tab.value(), current));
    if (match && !match.disabled()) return current;
    if (match && explicitDefault() && Object.is(current, props.defaultValue))
      return current;
    return list.find((tab) => !tab.disabled())?.value() ?? null;
  });
  let lastValue: TabValue;
  let directionDerived = false;
  const [direction] = createSignal<TabsActivationDirection>((previous) => {
    const next = value();
    if (!directionDerived) {
      directionDerived = true;
      lastValue = next;
      return "none";
    }
    if (Object.is(next, lastValue)) return previous ?? "none";
    const result = computeDirection(
      tabElement(lastValue),
      tabElement(next),
      lastValue,
      next,
      orientation(),
    );
    lastValue = next;
    return result;
  });
  let notified = false;
  createEffect(
    () => {
      const current = local();
      const list = tabs();
      return {
        selected: value(),
        current,
        registered: list.length > 0,
        controlled: props.value !== undefined,
        explicit: explicitDefault(),
        currentDisabled:
          list.find((tab) => Object.is(tab.value(), current))?.disabled() ??
          false,
      };
    },
    (next) => {
      if (!next.registered || next.controlled || notified) return;
      if (!Object.is(next.selected, next.current) || !next.explicit) {
        notified = true;
        const reason: TabsChangeEventReason = !next.explicit
          ? "initial"
          : next.currentDisabled
            ? "disabled"
            : "missing";
        const selected = next.selected;
        props.onValueChange?.(
          selected,
          Object.assign(eventDetails(reason), {
            activationDirection: "none" as const,
          }),
        );
      }
    },
  );
  const context: RootContext = {
    value,
    select: (next, event) => {
      const activationDirection = computeDirection(
        tabElement(value()),
        tabElement(next),
        value(),
        next,
        orientation(),
      );
      const details: TabsChangeEventDetails = Object.assign(
        eventDetails<TabsChangeEventReason>("none", event),
        { activationDirection },
      );
      props.onValueChange?.(next, details);
      if (details.isCanceled) return;
      notified = true;
      setLocal(next, details);
    },
    orientation,
    direction,
    tabs,
    registerTab: (tab) => {
      setTabs((list) => (tabList = [...list, tab].toSorted(byDocumentOrder)));
      return () =>
        setTabs((list) => (tabList = list.filter((entry) => entry !== tab)));
    },
    panels,
    registerPanel: (panel) => {
      setPanels((list) => [...list, panel].toSorted(byDocumentOrder));
      return () => setPanels((list) => list.filter((entry) => entry !== panel));
    },
    tabElement,
  };
  const state: RootState = {
    get orientation() {
      return orientation();
    },
    get tabActivationDirection() {
      return direction();
    },
  };
  return (
    <RootContext value={context}>
      {renderElement("div", rest, {
        state,
        attributes: rootAttributes,
      })}
    </RootContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = RootState;
  export type Orientation = TabsOrientation;
  export type ChangeEventReason = TabsChangeEventReason;
  export type ChangeEventDetails = TabsChangeEventDetails;
}

// List

type ListContext = {
  activateOnFocus: () => boolean;
  element: () => HTMLElement | undefined;
  observe: (element: HTMLElement) => () => void;
  onResize: (listener: () => void) => () => void;
};

const ListContext = createContext<ListContext | null>(null);

export type ListState = RootState;
export type ListProps = Div &
  BaseProps<ListState> & { activateOnFocus?: boolean; loopFocus?: boolean };

export function List(props: ListProps) {
  const root = useRoot("List");
  const rest = omit(props, "activateOnFocus", "loopFocus");
  const [element, setElement] = createSignal<HTMLElement>();
  const roving = createRoving({
    orientation: root.orientation,
    loop: () => props.loopFocus ?? true,
    homeEnd: true,
    active: () => {
      const selected = root.value();
      return root.tabs().find((tab) => Object.is(tab.value(), selected))
        ?.element;
    },
  });
  const listeners = new Set<() => void>();
  const observed = new Set<HTMLElement>();
  let observer: ResizeObserver | undefined;
  onSettled(() => {
    observer = new ResizeObserver(() => {
      for (const listener of listeners) listener();
    });
    const list = element();
    if (list) observer.observe(list);
    for (const node of observed) observer.observe(node);
    return () => observer?.disconnect();
  });
  const context: ListContext = {
    activateOnFocus: () => props.activateOnFocus ?? false,
    element,
    observe: (node) => {
      observed.add(node);
      observer?.observe(node);
      return () => {
        observed.delete(node);
        observer?.unobserve(node);
      };
    },
    onResize: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const state: ListState = {
    get orientation() {
      return root.orientation();
    },
    get tabActivationDirection() {
      return root.direction();
    },
  };
  return (
    <ListContext value={context}>
      <RovingContext value={roving}>
        {renderElement("div", rest, {
          state,
          attributes: rootAttributes,
          props: {
            role: "tablist",
            ref: (node: HTMLElement) => setElement(node),
            get "aria-orientation"() {
              return root.orientation() === "vertical" ? "vertical" : undefined;
            },
            onKeyDown: roving.onKeyDown,
          },
        })}
      </RovingContext>
    </ListContext>
  );
}

export namespace List {
  export type Props = ListProps;
  export type State = ListState;
}

// Tab

export type TabState = {
  disabled: boolean;
  active: boolean;
  orientation: TabsOrientation;
  tabActivationDirection: TabsActivationDirection;
};

export type TabProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled" | "value"
> &
  BaseProps<TabState> & {
    value: TabValue;
    disabled?: boolean;
    nativeButton?: boolean;
  };

export function Tab(props: TabProps) {
  const root = useRoot("Tab");
  const list = useContext(ListContext);
  const rest = omit(
    props,
    "value",
    "disabled",
    "nativeButton",
    "id",
    ...BUTTON_HANDLERS,
  );
  const generatedId = useId("tab");
  const id = () => (typeof props.id === "string" ? props.id : generatedId);
  const disabled = () => props.disabled ?? false;
  const active = () => Object.is(root.value(), props.value);
  const roving = useRovingItem(() => false);
  let element: HTMLElement | undefined;
  onSettled(() => {
    if (!element) return;
    const node = element;
    const unregister = root.registerTab({
      element: node,
      value: () => props.value,
      disabled,
      id,
    });
    const unobserve = list?.observe(node);
    return () => {
      unregister();
      unobserve?.();
    };
  });
  let pressing = false;
  let mainButton = false;
  const activate = (event: Event) => {
    if (!active() && !disabled()) root.select(props.value, event);
  };
  const button = buttonProps({
    disabled,
    focusableWhenDisabled: () => true,
    native: () => props.nativeButton ?? true,
    props,
  });
  const state: TabState = {
    get disabled() {
      return disabled();
    },
    get active() {
      return active();
    },
    get orientation() {
      return root.orientation();
    },
    get tabActivationDirection() {
      return root.direction();
    },
  };
  const tabProps = merge(button, roving?.props ?? {}, {
    role: "tab",
    ref: [(node: HTMLElement) => (element = node), roving?.props.ref],
    get id() {
      return id();
    },
    get "aria-selected"() {
      return active() ? "true" : "false";
    },
    get "aria-controls"() {
      const value = props.value;
      return root.panels().find((panel) => Object.is(panel.value(), value))?.id;
    },
    onClick: (event: MouseEvent) => {
      button.onClick(event);
      activate(event);
    },
    onPointerDown: (event: PointerEvent) => {
      button.onPointerDown(event);
      if (active() || disabled()) return;
      pressing = true;
      mainButton = event.button === 0;
      const end = () => {
        pressing = false;
        mainButton = false;
        document.removeEventListener("pointerup", end);
        document.removeEventListener("pointercancel", end);
      };
      document.addEventListener("pointerup", end);
      document.addEventListener("pointercancel", end);
    },
    onFocus: (event: FocusEvent) => {
      roving?.props.onFocus(event);
      if (list?.activateOnFocus() && (!pressing || mainButton)) activate(event);
    },
  });
  return renderElement("button", rest, {
    state,
    attributes: {
      "data-disabled": (s) => s.disabled,
      "data-active": (s) => s.active,
      "data-orientation": (s) => s.orientation,
      "data-activation-direction": (s) => s.tabActivationDirection,
    },
    props: tabProps,
  });
}

export namespace Tab {
  export type Props = TabProps;
  export type State = TabState;
  export type Value = TabValue;
  export type ActivationDirection = TabsActivationDirection;
  export type Position = {
    left: number;
    right: number;
    top: number;
    bottom: number;
  };
  export type Size = { width: number; height: number };
  export type Metadata = {
    disabled: boolean;
    id: string | undefined;
    value: TabValue;
  };
}

// Panel

export type PanelState = RootState & {
  hidden: boolean;
  transitionStatus: TransitionStatus;
};

export type PanelProps = Div &
  BaseProps<PanelState> & { value: TabValue; keepMounted?: boolean };

export function Panel(props: PanelProps) {
  const root = useRoot("Panel");
  const rest = omit(props, "value", "keepMounted", "id");
  const generatedId = useId("tab-panel");
  const id = () => (typeof props.id === "string" ? props.id : generatedId);
  const open = () => Object.is(root.value(), props.value);
  let element: HTMLElement | undefined;
  const transition = createTransitionStatus(open, () => element);
  // Registered while rendered, so tabs point aria-controls only at panels in the DOM.
  const [registered, setRegistered] = createSignal<PanelEntry>();
  const state: PanelState = {
    get orientation() {
      return root.orientation();
    },
    get tabActivationDirection() {
      return root.direction();
    },
    get hidden() {
      return !transition.mounted();
    },
    get transitionStatus() {
      return transition.status();
    },
  };
  const Element = () => {
    onSettled(() => {
      if (!element) return;
      const entry = { element, value: () => props.value, id: id() };
      setRegistered(entry);
      const unregister = root.registerPanel(entry);
      return () => {
        unregister();
        setRegistered(undefined);
      };
    });
    return renderElement("div", rest, {
      state,
      attributes: {
        ...rootAttributes,
        "data-hidden": (s) => s.hidden,
        ...transitionAttributes<PanelState>(),
      },
      props: {
        role: "tabpanel",
        ref: (node: HTMLElement) => (element = node),
        get id() {
          return id();
        },
        get hidden() {
          return transition.mounted() ? undefined : true;
        },
        get tabindex() {
          return open() ? 0 : -1;
        },
        get inert() {
          return open() ? undefined : true;
        },
        get "data-index"() {
          const entry = registered();
          return entry ? String(root.panels().indexOf(entry)) : undefined;
        },
        get "aria-labelledby"() {
          const value = props.value;
          return root
            .tabs()
            .find((tab) => Object.is(tab.value(), value))
            ?.id();
        },
      },
    });
  };
  return (
    <Show when={props.keepMounted || transition.mounted()}>
      <Element />
    </Show>
  );
}

export namespace Panel {
  export type Props = PanelProps;
  export type State = PanelState;
  export type Metadata = { id?: string; value: TabValue };
}

// Indicator

export type IndicatorState = RootState & {
  activeTabPosition: Tab.Position | null;
  activeTabSize: Tab.Size | null;
};

export type IndicatorProps = Omit<
  JSX.HTMLAttributes<HTMLSpanElement>,
  "class" | "style"
> &
  BaseProps<IndicatorState> & { renderBeforeHydration?: boolean };

const cssDimensions = (element: HTMLElement) => {
  const css = getComputedStyle(element);
  const width = parseFloat(css.width) || 0;
  const height = parseFloat(css.height) || 0;
  return Math.round(width) !== element.offsetWidth ||
    Math.round(height) !== element.offsetHeight
    ? { width: element.offsetWidth, height: element.offsetHeight }
    : { width, height };
};

// Base UI's prehydration script: positions the server rendered indicator before hydration.
const INDICATOR_SCRIPT = `(()=>{const i=document.currentScript.previousElementSibling;const l=i&&i.closest('[role="tablist"]');const t=l&&l.querySelector("[data-active]");if(!t)return;const c=getComputedStyle(t);if(c.transform!=="none"||c.translate!=="none"||c.rotate!=="none"||c.scale!=="none")return;const off=(e)=>{let x=0,y=0;for(let n=e;n;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop;const p=n.offsetParent;if(p){x+=p.clientLeft;y+=p.clientTop}}return{x,y}};const run=()=>{const s=getComputedStyle(t);let w=parseFloat(s.width)||0,h=parseFloat(s.height)||0;if(Math.round(w)!==t.offsetWidth||Math.round(h)!==t.offsetHeight){w=t.offsetWidth;h=t.offsetHeight}const a=off(t),b=off(l);let x=a.x-b.x-l.clientLeft,y=a.y-b.y-l.clientTop;for(let p=t.parentElement;p&&p!==l;p=p.parentElement){x-=p.scrollLeft;y-=p.scrollTop}x=Math.min(x,l.scrollWidth-w);y=Math.min(y,l.scrollHeight-h);const v={left:x,right:l.scrollWidth-x-w,top:y,bottom:l.scrollHeight-y-h,width:w,height:h};for(const k in v)i.style.setProperty("--active-tab-"+k,v[k]+"px");if(w>0&&h>0){i.removeAttribute("hidden");return true}return false};if(run())return;const o=new ResizeObserver(()=>{if(!i.isConnected||!i.hasAttribute("hidden")||!t.hasAttribute("data-active")||run()){o.disconnect();clearTimeout(z)}});o.observe(t);const z=setTimeout(()=>o.disconnect(),1e4)})()`;

type Measured = { position: Tab.Position; size: Tab.Size } | null;

export function Indicator(props: IndicatorProps) {
  const root = useRoot("Indicator");
  const list = useContext(ListContext);
  const rest = omit(props, "renderBeforeHydration");
  // Measured while rendering like Base UI, list and tab resizes measure again.
  const [resized, setResized] = createSignal(0);
  onSettled(() => list?.onResize(() => setResized((count) => count + 1)));
  const measured = createMemo((): Measured => {
    resized();
    const value = root.value();
    root.tabs();
    const listElement = list?.element();
    const tab = value == null ? undefined : root.tabElement(value);
    if (isServer || !listElement || !tab) return null;
    const size = cssDimensions(tab);
    const width = size.width;
    const height = size.height;
    const listSize = cssDimensions(listElement);
    const tabRect = tab.getBoundingClientRect();
    const listRect = listElement.getBoundingClientRect();
    const scaleX = listSize.width > 0 ? listRect.width / listSize.width : 1;
    const scaleY = listSize.height > 0 ? listRect.height / listSize.height : 1;
    const left =
      (tabRect.left - listRect.left) / scaleX +
      listElement.scrollLeft -
      listElement.clientLeft;
    const top =
      (tabRect.top - listRect.top) / scaleY +
      listElement.scrollTop -
      listElement.clientTop;
    return {
      position: {
        left,
        top,
        right: listElement.scrollWidth - left - width,
        bottom: listElement.scrollHeight - top - height,
      },
      size: { width, height },
    };
  });
  const state: IndicatorState = {
    get orientation() {
      return root.orientation();
    },
    get tabActivationDirection() {
      return root.direction();
    },
    get activeTabPosition() {
      return measured()?.position ?? null;
    },
    get activeTabSize() {
      return measured()?.size ?? null;
    },
  };
  return (
    <Show when={root.value() != null}>
      {renderElement("span", rest, {
        state,
        attributes: rootAttributes,
        props: {
          role: "presentation",
          // Hidden until measured, the browser cannot place it before layout.
          get hidden() {
            const size = measured()?.size;
            return !(size && size.width > 0 && size.height > 0);
          },
          get style(): JSX.CSSProperties {
            const current = measured();
            if (!current) return {};
            const vars = { ...current.position, ...current.size };
            return Object.fromEntries(
              Object.entries(vars).map(([name, px]) => [
                `--active-tab-${name}`,
                `${px}px`,
              ]),
            );
          },
        },
      })}
      <Show when={props.renderBeforeHydration}>
        <PrehydrationScript script={isServer ? INDICATOR_SCRIPT : ""} />
      </Show>
    </Show>
  );
}

export namespace Indicator {
  export type Props = IndicatorProps;
  export type State = IndicatorState;
}
