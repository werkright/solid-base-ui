import type { JSX } from "@solidjs/web";
import {
  Show,
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  onSettled,
  useContext,
} from "solid-js";
import {
  renderElement,
  transitionAttributes,
  type BaseProps,
  type TransitionStatus,
} from "../internals/render";
import { stableChildren } from "../internals/stable-children";
import { createTransitionStatus } from "../internals/transition";

export type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error";

const idle = (): ImageLoadingStatus => "idle";

type AvatarContext = {
  status: () => ImageLoadingStatus;
  setSource: (source: () => ImageLoadingStatus) => void;
};

const AvatarContext = createContext<AvatarContext | null>(null);

function useAvatar(part: string) {
  const context = useContext(AvatarContext);
  if (!context)
    throw new Error(
      `Base UI: <Avatar.${part}> must be placed within <Avatar.Root>.`,
    );
  return context;
}

type Span = Omit<JSX.HTMLAttributes<HTMLSpanElement>, "class" | "style">;

export type RootState = { imageLoadingStatus: ImageLoadingStatus };
export type RootProps = Span & BaseProps<RootState>;

export function Root(props: RootProps) {
  // The image registers its status, so the root reads it without an effect relaying it.
  const [source, setSource] = createSignal<() => ImageLoadingStatus>(
    () => idle,
  );
  const context: AvatarContext = {
    status: () => source()(),
    setSource: (next) => setSource(() => next),
  };
  const state: RootState = {
    get imageLoadingStatus() {
      return context.status();
    },
  };
  return (
    <AvatarContext value={context}>
      {renderElement("span", stableChildren(props), { state })}
    </AvatarContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = RootState;
}

export type ImageState = RootState & { transitionStatus: TransitionStatus };
export type ImageProps = Omit<
  JSX.ImgHTMLAttributes<HTMLImageElement>,
  "class" | "style"
> &
  BaseProps<ImageState> & {
    onLoadingStatusChange?: (status: ImageLoadingStatus) => void;
    keepMounted?: boolean;
  };

const text = (value: unknown) =>
  typeof value === "string" ? value : undefined;

export function Image(props: ImageProps) {
  const avatar = useAvatar("Image");
  const rest = omit(props, "onLoadingStatusChange", "keepMounted");
  // Re-derives on every source change, the loader below then reports the outcome.
  const [status, setStatus] = createSignal<ImageLoadingStatus>(() => {
    const src = text(props.src);
    const srcset = text(props.srcset);
    if (props.keepMounted) return "loading";
    return src || srcset ? "loading" : "error";
  });
  let element: HTMLImageElement | undefined;
  createEffect(
    () => ({
      src: text(props.src),
      srcset: text(props.srcset),
      sizes: text(props.sizes),
      crossOrigin: text(props.crossorigin),
      referrerPolicy: text(props.referrerpolicy),
      enabled: !props.keepMounted,
    }),
    (source) => {
      if (!source.enabled || (!source.src && !source.srcset)) return;
      let active = true;
      const image = new window.Image();
      image.addEventListener("load", () => active && setStatus("loaded"));
      image.addEventListener("error", () => active && setStatus("error"));
      if (source.referrerPolicy) image.referrerPolicy = source.referrerPolicy;
      image.crossOrigin = source.crossOrigin ?? null;
      if (source.sizes) image.sizes = source.sizes;
      if (source.srcset) image.srcset = source.srcset;
      if (source.src) image.src = source.src;
      return () => {
        active = false;
      };
    },
  );
  createEffect(
    () => status(),
    (current) => {
      props.onLoadingStatusChange?.(current);
    },
  );
  onSettled(() => {
    avatar.setSource(status);
    // A kept mounted image loads itself, it may have finished before hydration.
    if (props.keepMounted && element?.complete)
      setStatus(element.naturalWidth > 0 ? "loaded" : "error");
    return () => avatar.setSource(idle);
  });
  const transition = createTransitionStatus(
    () => status() === "loaded",
    () => element,
  );
  const state: ImageState = {
    get imageLoadingStatus() {
      return status();
    },
    get transitionStatus() {
      const current = transition.status();
      return props.keepMounted && current === "ending" ? undefined : current;
    },
  };
  return (
    <Show when={props.keepMounted || transition.mounted()}>
      {renderElement("img", rest, {
        state,
        attributes: transitionAttributes<ImageState>(),
        props: merge(
          {
            ref: (node: HTMLImageElement) => (element = node),
          },
          () =>
            props.keepMounted
              ? {
                  "data-loading": status() === "loading" ? "" : undefined,
                  "data-error": status() === "error" ? "" : undefined,
                  "aria-hidden": status() !== "loaded" ? "true" : undefined,
                  onLoad: () => setStatus("loaded"),
                  onError: () => setStatus("error"),
                }
              : {},
        ),
      })}
    </Show>
  );
}

export namespace Image {
  export type Props = ImageProps;
  export type State = ImageState;
}

export type FallbackState = RootState;
export type FallbackProps = Span &
  BaseProps<FallbackState> & { delay?: number };

export function Fallback(props: FallbackProps) {
  const avatar = useAvatar("Fallback");
  const rest = omit(props, "delay");
  const [delayPassed, setDelayPassed] = createSignal(
    () => (props.delay ?? 0) <= 0,
  );
  onSettled(() => {
    const delay = props.delay ?? 0;
    if (delay <= 0) return;
    const timer = setTimeout(() => setDelayPassed(true), delay);
    return () => clearTimeout(timer);
  });
  const state: FallbackState = {
    get imageLoadingStatus() {
      return avatar.status();
    },
  };
  return (
    <Show when={avatar.status() !== "loaded" && delayPassed()}>
      {renderElement("span", stableChildren(rest), { state })}
    </Show>
  );
}

export namespace Fallback {
  export type Props = FallbackProps;
  export type State = FallbackState;
}
