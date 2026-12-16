import type { JSX } from "@solidjs/web";
import {
  createContext,
  createMemo,
  createSignal,
  omit,
  useContext,
} from "solid-js";
import {
  clamp,
  formatNumber,
  valueToPercent,
  visuallyHidden,
} from "../internals/number";
import { resolveChildren } from "../internals/children";
import { registerLabel } from "../internals/label";
import { renderElement, type BaseProps } from "../internals/render";
import { useId } from "../internals/state";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Span = Omit<JSX.HTMLAttributes<HTMLSpanElement>, "class" | "style">;

export type Status = "indeterminate" | "progressing" | "complete";
export type ProgressRootState = { status: Status };

type ProgressContext = {
  state: ProgressRootState;
  value: () => number | null;
  percentage: () => number | null;
  formatted: () => string;
  setLabelId: (id: string | undefined) => void;
};

const ProgressContext = createContext<ProgressContext | null>(null);

function useProgress(part: string) {
  const context = useContext(ProgressContext);
  if (!context)
    throw new Error(
      `Base UI: ProgressRootContext is missing. Progress parts must be placed within <Progress.Root>. (${part})`,
    );
  return context;
}

const attributes = (state: ProgressRootState) => ({
  "data-progressing": state.status === "progressing",
  "data-complete": state.status === "complete",
  "data-indeterminate": state.status === "indeterminate",
});

export type ProgressRootProps = Div &
  BaseProps<ProgressRootState> & {
    value: number | null;
    min?: number;
    max?: number;
    format?: Intl.NumberFormatOptions;
    locale?: Intl.LocalesArgument;
    getAriaValueText?: (formattedValue: string, value: number | null) => string;
  };

export function Root(props: ProgressRootProps) {
  const rest = omit(
    props,
    "value",
    "min",
    "max",
    "format",
    "locale",
    "getAriaValueText",
    "children",
  );
  const [labelId, setLabelId] = createSignal<string>();
  const min = () => props.min ?? 0;
  const max = () => props.max ?? 100;
  type Computed = {
    status: Status;
    percentage: number | null;
    clamped: number | null;
    formatted: string;
  };
  const computed = createMemo((): Computed => {
    const value = props.value;
    if (value == null || !Number.isFinite(value))
      return {
        status: "indeterminate",
        percentage: null,
        clamped: null,
        formatted: "",
      };
    const raw = valueToPercent(value, min(), max());
    const percentage = clamp(Number.isNaN(raw) ? 0 : raw, 0, 100);
    const clamped = clamp(value, min(), max());
    return {
      status: clamped === max() ? "complete" : "progressing",
      percentage,
      clamped,
      formatted: props.format
        ? formatNumber(clamped, props.locale, props.format)
        : formatNumber(percentage / 100, props.locale, { style: "percent" }),
    };
  });
  const state: ProgressRootState = {
    get status() {
      return computed().status;
    },
  };
  const context: ProgressContext = {
    state,
    value: () => props.value,
    percentage: () => computed().percentage,
    formatted: () => computed().formatted,
    setLabelId,
  };
  // Children are created below the provider, so parts find the context on the server too.
  const Part = () => {
    const children = (
      <>
        {props.children}
        {/* Forces NVDA to read the label, mui/base-ui#4184. */}
        <span role="presentation" style={visuallyHidden}>
          x
        </span>
      </>
    );
    return renderElement("div", rest, {
      state,
      attributes,
      props: {
        role: "progressbar",
        get "aria-labelledby"() {
          return labelId();
        },
        get "aria-valuemin"() {
          return min();
        },
        get "aria-valuemax"() {
          return max();
        },
        get "aria-valuenow"() {
          return computed().clamped ?? undefined;
        },
        get "aria-valuetext"() {
          const { formatted, status } = computed();
          if (props.getAriaValueText)
            return props.getAriaValueText(formatted, props.value);
          return status === "indeterminate"
            ? "indeterminate progress"
            : formatted;
        },
        children,
      },
    });
  };
  return (
    <ProgressContext value={context}>
      <Part />
    </ProgressContext>
  );
}

export namespace Root {
  export type Props = ProgressRootProps;
  export type State = ProgressRootState;
}

export type ProgressTrackProps = Div & BaseProps<ProgressRootState>;

export function Track(props: ProgressTrackProps) {
  const content = resolveChildren(props);
  const context = useProgress("Track");
  return renderElement("div", omit(props, "children"), {
    state: context.state,
    attributes,
    props: {
      get children() {
        return content();
      },
    },
  });
}

export namespace Track {
  export type Props = ProgressTrackProps;
  export type State = ProgressRootState;
}

export type ProgressIndicatorProps = Div & BaseProps<ProgressRootState>;

export function Indicator(props: ProgressIndicatorProps) {
  const content = resolveChildren(props);
  const context = useProgress("Indicator");
  return renderElement("div", omit(props, "children"), {
    state: context.state,
    attributes,
    props: {
      get children() {
        return content();
      },
      get style(): JSX.CSSProperties {
        const percentage = context.percentage();
        return percentage == null
          ? {}
          : {
              "inset-inline-start": "0",
              height: "inherit",
              width: `${percentage}%`,
            };
      },
    },
  });
}

export namespace Indicator {
  export type Props = ProgressIndicatorProps;
  export type State = ProgressRootState;
}

export type ProgressValueProps = Omit<Span, "children"> &
  BaseProps<ProgressRootState> & {
    children?:
      | null
      | ((formattedValue: string | null, value: number | null) => JSX.Element);
  };

export function Value(props: ProgressValueProps) {
  const context = useProgress("Value");
  const rest = omit(props, "children");
  return renderElement("span", rest, {
    state: context.state,
    attributes,
    props: {
      "aria-hidden": "true",
      get children() {
        const indeterminate = context.state.status === "indeterminate";
        const children = props.children;
        if (typeof children === "function")
          return children(
            indeterminate ? "indeterminate" : context.formatted(),
            context.value(),
          );
        return indeterminate ? null : context.formatted();
      },
    },
  });
}

export namespace Value {
  export type Props = ProgressValueProps;
  export type State = ProgressRootState;
}

export type ProgressLabelProps = Span & BaseProps<ProgressRootState>;

export function Label(props: ProgressLabelProps) {
  const content = resolveChildren(props);
  const context = useProgress("Label");
  const fallback = useId("progress-label");
  const id = () => props.id || fallback;
  registerLabel(id, context.setLabelId);
  return renderElement("span", omit(props, "children"), {
    state: context.state,
    attributes,
    props: {
      get children() {
        return content();
      },
      role: "presentation",
      get id() {
        return id();
      },
    },
  });
}

export namespace Label {
  export type Props = ProgressLabelProps;
  export type State = ProgressRootState;
}
