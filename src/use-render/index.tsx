import type { JSX } from "@solidjs/web";
import {
  renderElement,
  type BaseProps,
  type RenderFn,
} from "../internals/render";

type Tag = keyof JSX.IntrinsicElements;

export type UseRenderParameters<State> = {
  render?: BaseProps<State>["render"];
  /** The state, or a function returning it. Each key becomes a data attribute unless mapped. */
  state?: State | (() => State);
  stateAttributesMapping?: {
    [K in keyof State]?: (value: State[K]) => Record<string, string> | null;
  };
  props?: Record<string, unknown>;
  children?: JSX.Element;
  ref?: unknown;
  enabled?: boolean;
  defaultTagName?: Tag;
};

/** Renders an element with Base UI's render prop, state data attributes and prop merging. */
export function useRender<
  State extends Record<string, unknown> = Record<string, unknown>,
>(params: UseRenderParameters<State>): JSX.Element {
  const state = (): State | undefined => {
    const value = params.state;
    return typeof value === "function" ? value() : value;
  };
  // Proxy over the latest state, so `render` and `class` functions read it tracked.
  const stateProxy: State = new Proxy(Object.create(null), {
    get: (_, key) => Reflect.get(state() ?? {}, key),
    has: (_, key) => Reflect.has(state() ?? {}, key),
    ownKeys: () => Reflect.ownKeys(state() ?? {}),
    getOwnPropertyDescriptor: (_, key) =>
      Reflect.getOwnPropertyDescriptor(state() ?? {}, key),
  });
  const attributes = (current: State) => {
    const out: Record<string, string | undefined> = {};
    const mapping = params.stateAttributesMapping;
    for (const key in current) {
      const custom = mapping?.[key];
      if (custom) Object.assign(out, custom(current[key]));
      else {
        const value = current[key];
        out[`data-${key.toLowerCase()}`] =
          value === true ? "" : value ? String(value) : undefined;
      }
    }
    return out;
  };
  if (params.enabled === false) return null;
  const own = {
    get render() {
      return params.render;
    },
    get children() {
      return params.children ?? params.props?.children;
    },
    get ref() {
      return params.ref;
    },
  };
  return renderElement(params.defaultTagName ?? "div", own, {
    state: stateProxy,
    attributes,
    get props() {
      return params.props;
    },
  });
}

export type UseRenderRenderProp<State = Record<string, unknown>> =
  | RenderFn<State>
  | Tag
  | JSX.Element;
export type UseRenderElementProps<T extends Tag> = JSX.IntrinsicElements[T];
export type UseRenderComponentProps<
  T extends Tag,
  State = Record<string, unknown>,
> = Omit<JSX.IntrinsicElements[T], "class" | "style"> & BaseProps<State>;

export namespace useRender {
  export type Parameters<TState> = UseRenderParameters<TState>;
  export type RenderProp<TState = Record<string, unknown>> =
    UseRenderRenderProp<TState>;
  export type ElementProps<T extends Tag> = UseRenderElementProps<T>;
  export type ComponentProps<
    T extends Tag,
    TState = Record<string, unknown>,
  > = UseRenderComponentProps<T, TState>;
  export type State = Record<string, unknown>;
}
