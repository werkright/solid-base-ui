import type { JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createSignal,
  merge,
  omit,
  onSettled,
  useContext,
} from "solid-js";
import { BUTTON_HANDLERS, buttonProps } from "../internals/button";
import {
  collapsiblePanelProps,
  createCollapsible,
  withAnimationSuppressed,
  type Collapsible,
  type CollapsibleChangeDetails,
  type CollapsibleChangeReason,
} from "../internals/collapsible";
import {
  renderElement,
  transitionAttributes,
  type BaseProps,
  type TransitionStatus,
} from "../internals/render";
import { stableChildren } from "../internals/stable-children";
import { useId } from "../internals/state";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
export type Orientation = "horizontal" | "vertical";
export type AccordionValue = unknown[];

type RootContext = {
  value: () => unknown[];
  setItemOpen: (
    value: unknown,
    open: boolean,
    details: CollapsibleChangeDetails,
  ) => void;
  disabled: () => boolean;
  orientation: () => Orientation;
  hiddenUntilFound: () => boolean;
  keepMounted: () => boolean;
  items: () => HTMLElement[];
  register: (element: HTMLElement) => () => void;
};

const RootContext = createContext<RootContext | null>(null);

function useRoot(part: string) {
  const context = useContext(RootContext);
  if (!context)
    throw new Error(
      `Base UI: <Accordion.${part}> must be placed within <Accordion.Root>.`,
    );
  return context;
}

// Root

export type RootState = {
  value: AccordionValue;
  disabled: boolean;
  orientation: Orientation;
};

export type RootProps = Div &
  BaseProps<RootState> & {
    value?: AccordionValue;
    defaultValue?: AccordionValue;
    /** A method, so handlers typed for a narrower value array are accepted. */
    onValueChange?(
      value: AccordionValue,
      details: CollapsibleChangeDetails,
    ): void;
    disabled?: boolean;
    hiddenUntilFound?: boolean;
    keepMounted?: boolean;
    /** @deprecated Has no effect since Base UI dropped arrow key focus between triggers. */
    loopFocus?: boolean;
    multiple?: boolean;
    orientation?: Orientation;
  };

const byDocumentOrder = (a: Node, b: Node) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

export function Root(props: RootProps) {
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "disabled",
    "hiddenUntilFound",
    "keepMounted",
    "loopFocus",
    "multiple",
    "orientation",
  );
  const [local, setLocal] = createSignal<unknown[]>(
    () => props.defaultValue ?? [],
  );
  const value = (): unknown[] => props.value ?? local();
  const [items, setItems] = createSignal<HTMLElement[]>([]);
  const context: RootContext = {
    value,
    setItemOpen: (itemValue, open, details) => {
      const current = value();
      const next = !props.multiple
        ? Object.is(current[0], itemValue)
          ? []
          : [itemValue]
        : open
          ? [...current, itemValue]
          : current.filter((entry) => !Object.is(entry, itemValue));
      props.onValueChange?.(next, details);
      if (!details.isCanceled) setLocal(next);
    },
    disabled: () => props.disabled ?? false,
    orientation: () => props.orientation ?? "vertical",
    hiddenUntilFound: () => props.hiddenUntilFound ?? false,
    keepMounted: () => props.keepMounted ?? false,
    items,
    register: (element) => {
      setItems((list) => [...list, element].toSorted(byDocumentOrder));
      return () => setItems((list) => list.filter((item) => item !== element));
    },
  };
  const state: RootState = {
    get value() {
      return value();
    },
    get disabled() {
      return context.disabled();
    },
    get orientation() {
      return context.orientation();
    },
  };
  return (
    <RootContext value={context}>
      {renderElement("div", stableChildren(rest), {
        state,
        attributes: {
          "data-disabled": (s) => s.disabled,
          "data-orientation": (s) => s.orientation,
        },
      })}
    </RootContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = RootState;
  export type Value = AccordionValue;
  export type ChangeEventReason = CollapsibleChangeReason;
  export type ChangeEventDetails = CollapsibleChangeDetails;
}

// Item

export type ItemState = RootState & {
  hidden: boolean;
  index: number;
  open: boolean;
};

type ItemContext = {
  collapsible: Collapsible;
  state: ItemState;
  triggerId: () => string;
  defaultTriggerId: string;
  setTriggerIdSource: (source: () => () => string | undefined) => void;
};

const ItemContext = createContext<ItemContext | null>(null);

function useItem(part: string) {
  const context = useContext(ItemContext);
  if (!context)
    throw new Error(
      `Base UI: <Accordion.${part}> must be placed within <Accordion.Item>.`,
    );
  return context;
}

const itemAttributes = {
  "data-open": (s: ItemState) => s.open,
  "data-closed": (s: ItemState) => !s.open,
  "data-disabled": (s: ItemState) => s.disabled,
  "data-orientation": (s: ItemState) => s.orientation,
  "data-index": (s: ItemState) => String(s.index),
  "data-hidden": (s: ItemState) => s.hidden,
};

export type ItemProps = Div &
  BaseProps<ItemState> & {
    value?: unknown;
    disabled?: boolean;
    onOpenChange?: (open: boolean, details: CollapsibleChangeDetails) => void;
  };

export function Item(props: ItemProps) {
  const root = useRoot("Item");
  const rest = omit(props, "value", "disabled", "onOpenChange");
  const fallbackValue = useId("accordion-item");
  const itemValue = () => props.value ?? fallbackValue;
  const disabled = () => (props.disabled ?? false) || root.disabled();
  const collapsible = createCollapsible({
    open: () => root.value().some((entry) => Object.is(entry, itemValue())),
    defaultOpen: () => false,
    onOpenChange: (open, details) => {
      props.onOpenChange?.(open, details);
      if (!details.isCanceled) root.setItemOpen(itemValue(), open, details);
    },
    disabled,
  });
  let element: HTMLElement | undefined;
  // Registered after render, a write from the ref would feed back into this item's own attributes.
  onSettled(() => (element ? root.register(element) : undefined));
  const defaultTriggerId = useId("accordion-trigger");
  const [triggerIdSource, setTriggerIdSource] = createSignal<
    () => string | undefined
  >(() => () => undefined);
  const state: ItemState = {
    get value() {
      return root.value();
    },
    get disabled() {
      return disabled();
    },
    get orientation() {
      return root.orientation();
    },
    get open() {
      return collapsible.open();
    },
    get hidden() {
      return !collapsible.open() && !collapsible.mounted();
    },
    get index() {
      const list = root.items();
      return element ? list.indexOf(element) : -1;
    },
  };
  return (
    <ItemContext
      value={{
        collapsible,
        state,
        defaultTriggerId,
        triggerId: () => triggerIdSource()() ?? defaultTriggerId,
        setTriggerIdSource: (source) => setTriggerIdSource(source),
      }}
    >
      {renderElement("div", stableChildren(rest), {
        state,
        attributes: itemAttributes,
        props: {
          ref: (node: HTMLElement) => {
            element = node;
          },
        },
      })}
    </ItemContext>
  );
}

export namespace Item {
  export type Props = ItemProps;
  export type State = ItemState;
  export type ChangeEventReason = CollapsibleChangeReason;
  export type ChangeEventDetails = CollapsibleChangeDetails;
}

// Header

export type HeaderProps = Omit<
  JSX.HTMLAttributes<HTMLHeadingElement>,
  "class" | "style"
> &
  BaseProps<ItemState>;

export function Header(props: HeaderProps) {
  const item = useItem("Header");
  return renderElement("h3", stableChildren(props), {
    state: item.state,
    attributes: itemAttributes,
  });
}

export namespace Header {
  export type Props = HeaderProps;
  export type State = ItemState;
}

// Trigger

export type TriggerProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<ItemState> & { disabled?: boolean; nativeButton?: boolean };

export function Trigger(props: TriggerProps) {
  const item = useItem("Trigger");
  const collapsible = item.collapsible;
  const rest = omit(
    props,
    "disabled",
    "nativeButton",
    "id",
    ...BUTTON_HANDLERS,
  );
  const disabled = () => (props.disabled ?? false) || collapsible.disabled();
  const button = buttonProps({
    disabled,
    native: () => props.nativeButton ?? true,
    props,
  });
  const id = () => (typeof props.id === "string" ? props.id : undefined);
  return renderElement("button", stableChildren(rest), {
    state: item.state,
    attributes: {
      "data-panel-open": (s) => s.open,
      "data-disabled": (s) => s.disabled,
      "data-orientation": (s) => s.orientation,
      "data-index": (s) => String(s.index),
      "data-hidden": (s) => s.hidden,
    },
    props: merge(button, {
      ref: () => item.setTriggerIdSource(() => id),
      get id() {
        return id() ?? item.defaultTriggerId;
      },
      get "aria-expanded"() {
        return collapsible.open() ? "true" : "false";
      },
      get "aria-controls"() {
        return collapsible.open() ? collapsible.panelId() : undefined;
      },
      onClick: (event: MouseEvent) => {
        button.onClick(event);
        if (!disabled()) collapsible.toggle(event);
      },
    }),
  });
}

export namespace Trigger {
  export type Props = TriggerProps;
  export type State = ItemState;
}

// Panel

export type PanelState = ItemState & { transitionStatus: TransitionStatus };
export type PanelProps = Div &
  BaseProps<PanelState> & { hiddenUntilFound?: boolean; keepMounted?: boolean };

export function Panel(props: PanelProps) {
  const root = useRoot("Panel");
  const item = useItem("Panel");
  const collapsible = item.collapsible;
  const rest = omit(props, "hiddenUntilFound", "keepMounted", "id", "style");
  const hiddenUntilFound = () =>
    props.hiddenUntilFound ?? root.hiddenUntilFound();
  const panel = collapsiblePanelProps(collapsible, {
    id: () => (typeof props.id === "string" ? props.id : undefined),
    hiddenUntilFound,
    cssVar: "accordion",
  });
  const itemState = item.state;
  const state: PanelState = {
    get value() {
      return itemState.value;
    },
    get disabled() {
      return itemState.disabled;
    },
    get orientation() {
      return itemState.orientation;
    },
    get open() {
      return itemState.open;
    },
    get hidden() {
      return itemState.hidden;
    },
    get index() {
      return itemState.index;
    },
    get transitionStatus() {
      return collapsible.transitionStatus();
    },
  };
  const own = {
    get style() {
      return withAnimationSuppressed<PanelState>(
        props.style,
        () => collapsible.open() && collapsible.preventOpenAnimation(),
      );
    },
  };
  return (
    <Show
      when={
        (props.keepMounted ?? root.keepMounted()) ||
        hiddenUntilFound() ||
        collapsible.mounted() ||
        collapsible.open()
      }
    >
      {renderElement("div", stableChildren(merge(rest, own)), {
        state,
        attributes: {
          ...itemAttributes,
          ...transitionAttributes<PanelState>(),
        },
        props: merge(panel.props, {
          role: "region",
          get "aria-labelledby"() {
            return item.triggerId();
          },
        }),
      })}
    </Show>
  );
}

export namespace Panel {
  export type Props = PanelProps;
  export type State = PanelState;
}
