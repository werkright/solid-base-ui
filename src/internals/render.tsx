import { Dynamic, insert, isServer, spread, type JSX } from "@solidjs/web";
import { createComponent, createMemo, merge, omit } from "solid-js";

type ClassValue = JSX.HTMLAttributes<HTMLElement>["class"];
type StyleValue = JSX.HTMLAttributes<HTMLElement>["style"];

export type RenderFn<State> = (
  props: Record<string, unknown>,
  state: State,
) => JSX.Element;

/** Props every Base UI part accepts on top of its element's own attributes. */
export type BaseProps<State> = {
  /**
   * Replaces the default element: a function `(props, state) => JSX`, a tag name, or a JSX element.
   * The element form spreads the props onto an already created node, so it only works in the browser.
   */
  render?: RenderFn<State> | keyof JSX.IntrinsicElements | JSX.Element;
  class?: ClassValue | ((state: State) => ClassValue);
  style?: StyleValue | ((state: State) => StyleValue);
};

export type PartProps<Tag extends keyof JSX.IntrinsicElements, State> = Omit<
  JSX.IntrinsicElements[Tag],
  "class" | "style"
> &
  BaseProps<State>;

/** Data attribute name to its value for the current state, `undefined` removes it. */
export type StateAttributes<State> = Record<
  string,
  (state: State) => string | boolean | undefined
>;

export type BaseUIEvent<E extends Event> = E & {
  preventBaseUIHandler: () => void;
  readonly baseUIHandlerPrevented?: boolean;
};

const isHandler = (key: string) =>
  key.length > 2 &&
  key[0] === "o" &&
  key[1] === "n" &&
  key[2]! >= "A" &&
  key[2]! <= "Z";

/** The user's handler runs first and may call `event.preventBaseUIHandler()`, like Base UI. */
export function chainHandlers(internal: unknown, external: unknown): unknown {
  if (typeof external !== "function") return internal;
  if (typeof internal !== "function") return external;
  return (event: Event) => {
    let prevented = false;
    Object.defineProperty(event, "preventBaseUIHandler", {
      configurable: true,
      value: () => (prevented = true),
    });
    Object.defineProperty(event, "baseUIHandlerPrevented", {
      configurable: true,
      get: () => prevented,
    });
    external(event);
    if (!prevented) internal(event);
  };
}

const flat = (ref: unknown): unknown[] =>
  ref == null ? [] : Array.isArray(ref) ? ref.flatMap(flat) : [ref];

function resolveStyle(value: unknown): Record<string, unknown> {
  if (!value) return {};
  if (typeof value !== "object" && typeof value !== "string") return {};
  if (typeof value === "string")
    return Object.fromEntries(
      value
        .split(";")
        .map((rule) => rule.split(":").map((part) => part.trim()))
        .filter((rule) => rule.length === 2 && rule[0])
        .map((rule) => [rule[0], rule[1]]),
    );
  return { ...value };
}

const read = (source: object, key: string): unknown => Reflect.get(source, key);

/**
 * Merges internal props under the user's props, every value stays reactive. Handlers chain,
 * refs compose, class and style concatenate, for everything else the user wins. The combined
 * values come from a function source, which Solid backs with a memo, so keys are read tracked.
 */
export function mergeProps<A extends object, B extends object>(
  internal: A,
  external: B,
): A & B {
  return merge(internal, external, () => {
    const combined = {};
    Reflect.set(combined, "ref", [
      ...flat(read(internal, "ref")),
      ...flat(read(external, "ref")),
    ]);
    Reflect.set(combined, "class", [
      read(internal, "class"),
      read(external, "class"),
    ]);
    Reflect.set(combined, "style", {
      ...resolveStyle(read(internal, "style")),
      ...resolveStyle(read(external, "style")),
    });
    for (const key of Object.keys(internal))
      if (isHandler(key))
        Reflect.set(
          combined,
          key,
          chainHandlers(read(internal, key), read(external, key)),
        );
    return combined;
  });
}

type RenderOptions<State> = {
  /** Read lazily, so passing a getter object keeps state reactive. */
  state: State;
  /** Static attribute map, or a function computing all data attributes from state. */
  attributes?:
    | StateAttributes<State>
    | ((state: State) => Record<string, string | boolean | undefined>);
  /** Props the part sets itself, merged under the user's props. */
  props?: Record<string, unknown>;
};

/**
 * Renders a part like Base UI's useRenderElement: the default tag or the `render` function,
 * with state data attributes, `class` and `style` resolved against state.
 */
export function renderElement<State>(
  tag: string,
  own: BaseProps<State> & object,
  options: RenderOptions<State>,
): JSX.Element {
  const user = omit(own, "render", "class", "style");
  const attributes = () => {
    const source = options.attributes;
    const raw =
      typeof source === "function"
        ? source(options.state)
        : Object.fromEntries(
            Object.entries(source ?? {}).map(([name, value]) => [
              name,
              value(options.state),
            ]),
          );
    const values: Record<string, unknown> = {};
    for (const [name, current] of Object.entries(raw))
      values[name] =
        current === true ? "" : current === false ? undefined : current;
    return values;
  };
  const resolved = {
    get class() {
      return typeof own.class === "function"
        ? own.class(options.state)
        : own.class;
    },
    get style() {
      return typeof own.style === "function"
        ? own.style(options.state)
        : own.style;
    },
  };
  // Children come from a plain source: looking them up through the memo sources above would
  // track state, and every state change would re-create the child nodes.
  const props = merge(
    mergeProps(
      merge(() => options.props ?? {}, attributes),
      merge(user, resolved),
    ),
    {
      get children(): unknown {
        const given = Reflect.get(user, "children");
        return given === undefined
          ? Reflect.get(options.props ?? {}, "children")
          : given;
      },
    },
  );
  // A memo, so unrelated changes in merged props never re-create the element.
  const render = createMemo(() => own.render);
  return <>{renderWith(render(), tag, props, options.state)}</>;
}

function renderWith<State>(
  render: BaseProps<State>["render"],
  tag: string,
  props: Record<string, unknown>,
  state: State,
): JSX.Element {
  // Solid hands `render={<Icon />}` over as a zero argument accessor of the created node.
  if (typeof render === "function" && render.length === 0) {
    // Read directly: the caller's expression is already tracked and memoized on `render`.
    const node: unknown = render(props, state);
    if (!isServer && node instanceof Element)
      return renderIntoElement(node, props);
    return <Dynamic component={tag} {...props} />;
  }
  if (typeof render === "function")
    return createComponent(() => render(props, state), {});
  if (!isServer && render instanceof Element)
    return renderIntoElement(render, props);
  return (
    <Dynamic component={typeof render === "string" ? render : tag} {...props} />
  );
}

/** `render={<a href="/" />}`: spreads the props onto the created node, its own children win. */
function renderIntoElement(node: Element, props: Record<string, unknown>) {
  const ownClass = node.getAttribute("class");
  const ownStyle = node.getAttribute("style");
  const keepChildren = node.childNodes.length > 0;
  spread(
    node,
    mergeProps(props, {
      get class() {
        return ownClass ?? undefined;
      },
      get style() {
        return ownStyle ?? undefined;
      },
    }),
    true,
  );
  if (!keepChildren) insert(node, () => props.children);
  return node;
}

/** Base UI's default mapping: `true` becomes an empty attribute, other truthy values their string. */
export function dataAttributes<State extends Record<string, unknown>>(
  keys: (keyof State & string)[],
): StateAttributes<State> {
  return Object.fromEntries(
    keys.map((key) => [
      `data-${key.toLowerCase()}`,
      (state: State) => {
        const value = state[key];
        return value === true ? "" : value ? String(value) : undefined;
      },
    ]),
  );
}

export const openAttributes = <
  State extends { open: boolean },
>(): StateAttributes<State> => ({
  "data-open": (state) => state.open,
  "data-closed": (state) => !state.open,
});

export const transitionAttributes = <
  State extends { transitionStatus: TransitionStatus },
>(): StateAttributes<State> => ({
  "data-starting-style": (state) => state.transitionStatus === "starting",
  "data-ending-style": (state) => state.transitionStatus === "ending",
});

export type TransitionStatus = "starting" | "ending" | undefined;
