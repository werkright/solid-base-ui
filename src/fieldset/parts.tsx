import type { JSX } from "@solidjs/web";
import { createSignal, omit, onSettled, useContext } from "solid-js";
import { FieldsetContext } from "../internals/form";
import { renderElement, type BaseProps } from "../internals/render";
import { useId } from "../internals/state";

export type RootState = { disabled: boolean };
export type RootProps = Omit<
  JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>,
  "class" | "style" | "disabled"
> &
  BaseProps<RootState> & { disabled?: boolean };

export function Root(props: RootProps) {
  const parent = useContext(FieldsetContext);
  const rest = omit(props, "disabled");
  const [legends, setLegends] = createSignal<(() => string | undefined)[]>([]);
  const legendId = () => legends()[0]?.();
  const registerLegend = (id: () => string | undefined) => {
    setLegends((current) => [...current, id]);
    return () => setLegends((current) => current.filter((item) => item !== id));
  };
  const disabled = () =>
    (parent?.disabled() ?? false) || (props.disabled ?? false);
  const state: RootState = {
    get disabled() {
      return disabled();
    },
  };
  return (
    <FieldsetContext value={{ disabled, legendId, registerLegend }}>
      {renderElement("fieldset", rest, {
        state,
        attributes: { "data-disabled": (s) => s.disabled },
        props: {
          get "aria-labelledby"() {
            return legendId();
          },
          get disabled() {
            return disabled() || undefined;
          },
        },
      })}
    </FieldsetContext>
  );
}

export namespace Root {
  export type Props = RootProps;
  export type State = RootState;
}

export type LegendState = { disabled: boolean };
export type LegendProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "style"
> &
  BaseProps<LegendState>;

export function Legend(props: LegendProps) {
  const fieldset = useContext(FieldsetContext);
  if (!fieldset)
    throw new Error(
      "Base UI: FieldsetRootContext is missing. Fieldset parts must be placed within <Fieldset.Root>.",
    );
  const rest = omit(props, "id");
  const generated = useId();
  const id = () => props.id || generated;
  onSettled(() => fieldset.registerLegend(id));
  const state: LegendState = {
    get disabled() {
      return fieldset.disabled();
    },
  };
  return renderElement("div", rest, {
    state,
    attributes: { "data-disabled": (s) => s.disabled },
    props: {
      get id() {
        return id();
      },
    },
  });
}

export namespace Legend {
  export type Props = LegendProps;
  export type State = LegendState;
}
