import type { JSX } from "@solidjs/web";
import {
  createContext,
  createMemo,
  createSignal,
  omit,
  useContext,
} from "solid-js";
import { resolveChildren } from "../internals/children";
import { registerLabel } from "../internals/label";
import {
  clamp,
  formatNumber,
  valueToPercent,
  visuallyHidden,
} from "../internals/number";
import { renderElement, type BaseProps } from "../internals/render";
import { useId } from "../internals/state";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Span = Omit<JSX.HTMLAttributes<HTMLSpanElement>, "class" | "style">;

export type MeterRootState = Record<string, never>;

type MeterContext = {
  value: () => number;
  percentage: () => number;
  formatted: () => string;
  setLabelId: (id: string | undefined) => void;
};

const MeterContext = createContext<MeterContext | null>(null);
const state: MeterRootState = {};

function useMeter(part: string) {
  const context = useContext(MeterContext);
  if (!context)
    throw new Error(
      `Base UI: MeterRootContext is missing. Meter parts must be placed within <Meter.Root>. (${part})`,
    );
  return context;
}

export type MeterRootProps = Div &
  BaseProps<MeterRootState> & {
    value: number;
    min?: number;
    max?: number;
    format?: Intl.NumberFormatOptions;
    locale?: Intl.LocalesArgument;
    getAriaValueText?: (formattedValue: string, value: number) => string;
  };

export function Root(props: MeterRootProps) {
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
  const percentage = createMemo(() => {
    const raw = valueToPercent(props.value, min(), max());
    return clamp(Number.isNaN(raw) ? 0 : raw, 0, 100);
  });
  const clamped = () =>
    clamp(Number.isNaN(props.value) ? min() : props.value, min(), max());
  const formatted = createMemo(() =>
    props.format
      ? formatNumber(clamped(), props.locale, props.format)
      : formatNumber(percentage() / 100, props.locale, { style: "percent" }),
  );
  const context: MeterContext = {
    value: () => props.value,
    percentage,
    formatted,
    setLabelId,
  };
  // Children are created below the provider, so parts find the context on the server too.
  const Element = () => {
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
      props: {
        role: "meter",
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
          return clamped();
        },
        get "aria-valuetext"() {
          return props.getAriaValueText
            ? props.getAriaValueText(formatted(), props.value)
            : formatted();
        },
        children,
      },
    });
  };
  return (
    <MeterContext value={context}>
      <Element />
    </MeterContext>
  );
}

export namespace Root {
  export type Props = MeterRootProps;
  export type State = MeterRootState;
}

export type MeterTrackProps = Div & BaseProps<MeterRootState>;

export function Track(props: MeterTrackProps) {
  const content = resolveChildren(props);
  return renderElement("div", omit(props, "children"), {
    state,
    props: {
      get children() {
        return content();
      },
    },
  });
}

export namespace Track {
  export type Props = MeterTrackProps;
  export type State = MeterRootState;
}

export type MeterIndicatorProps = Div & BaseProps<MeterRootState>;

export function Indicator(props: MeterIndicatorProps) {
  const content = resolveChildren(props);
  const context = useMeter("Indicator");
  return renderElement("div", omit(props, "children"), {
    state,
    props: {
      get children() {
        return content();
      },
      get style(): JSX.CSSProperties {
        return {
          "inset-inline-start": "0",
          height: "inherit",
          width: `${context.percentage()}%`,
        };
      },
    },
  });
}

export namespace Indicator {
  export type Props = MeterIndicatorProps;
  export type State = MeterRootState;
}

export type MeterValueProps = Omit<Span, "children"> &
  BaseProps<MeterRootState> & {
    children?: null | ((formattedValue: string, value: number) => JSX.Element);
  };

export function Value(props: MeterValueProps) {
  const context = useMeter("Value");
  const rest = omit(props, "children");
  return renderElement("span", rest, {
    state,
    props: {
      "aria-hidden": "true",
      get children() {
        const children = props.children;
        return typeof children === "function"
          ? children(context.formatted(), context.value())
          : context.formatted();
      },
    },
  });
}

export namespace Value {
  export type Props = MeterValueProps;
  export type State = MeterRootState;
}

export type MeterLabelProps = Span & BaseProps<MeterRootState>;

export function Label(props: MeterLabelProps) {
  const content = resolveChildren(props);
  const context = useMeter("Label");
  const fallback = useId("meter-label");
  const id = () => props.id || fallback;
  registerLabel(id, context.setLabelId);
  return renderElement("span", omit(props, "children"), {
    state,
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
  export type Props = MeterLabelProps;
  export type State = MeterRootState;
}
