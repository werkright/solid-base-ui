import type { JSX } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  flush,
  omit,
  onCleanup,
  onSettled,
  useContext,
} from "solid-js";
import { useDirection } from "../direction-provider/parts";
import { resolveChildren } from "../internals/children";
import { registerLabel } from "../internals/label";
import { fieldAttributes, useField, type FieldState } from "../internals/field";
import {
  clamp,
  formatNumber,
  valueToPercent,
  visuallyHidden,
} from "../internals/number";
import { mergeProps, renderElement, type BaseProps } from "../internals/render";
import {
  createControllable,
  eventDetails,
  useId,
  type ChangeEventDetails as BaseChangeEventDetails,
} from "../internals/state";
import {
  decimals,
  resolveThumbCollision,
  roundValueToStep,
  sameValue,
  type CollisionBehavior,
} from "./utils";

type Div = Omit<JSX.HTMLAttributes<HTMLDivElement>, "class" | "style">;
type Orientation = "horizontal" | "vertical";
type SliderValue = number | readonly number[];

type ChangeEventReason =
  | "input-change"
  | "track-press"
  | "drag"
  | "keyboard"
  | "none";
type ChangeEventDetails = BaseChangeEventDetails<ChangeEventReason> & {
  activeThumbIndex: number;
};
type CommitEventDetails = BaseChangeEventDetails<ChangeEventReason>;

type SliderRootState = FieldState & {
  activeThumbIndex: number;
  disabled: boolean;
  dragging: boolean;
  orientation: Orientation;
  max: number;
  min: number;
  minStepsBetweenValues: number;
  step: number;
  values: readonly number[];
};

const attributes = (state: SliderRootState) => ({
  ...Object.fromEntries(
    Object.entries(fieldAttributes).map(([name, read]) => [name, read(state)]),
  ),
  "data-dragging": state.dragging,
  "data-orientation": state.orientation,
});

type Thumb = { element: HTMLElement; inputId: () => string };

type SliderContext = {
  state: SliderRootState;
  values: () => readonly number[];
  range: () => boolean;
  min: () => number;
  max: () => number;
  step: () => number;
  largeStep: () => number;
  minSteps: () => number;
  vertical: () => boolean;
  rtl: () => boolean;
  inset: () => boolean;
  disabled: () => boolean;
  name: () => string | undefined;
  form: () => string | undefined;
  format: () => Intl.NumberFormatOptions | undefined;
  locale: () => Intl.LocalesArgument | undefined;
  collision: () => CollisionBehavior;
  labelId: () => string | undefined;
  rootLabelId: () => string;
  setLabelId: (id: string | undefined) => void;
  active: () => number;
  lastUsed: () => number;
  setActive: (index: number) => void;
  setDragging: (dragging: boolean) => void;
  thumbs: () => Thumb[];
  registerThumb: (thumb: Thumb) => () => void;
  thumbSize: () => number | undefined;
  setThumbSize: (size: number) => void;
  control: () => HTMLElement | undefined;
  setControl: (element: HTMLElement) => void;
  setValue: (value: number | number[], details: ChangeEventDetails) => boolean;
  commit: (
    value: number | readonly number[],
    details: CommitEventDetails,
  ) => void;
  inputChange: (value: number, index: number, event: Event) => void;
  lastReason: { current: ChangeEventReason };
  pressed: {
    index: number;
    centerOffset: number | null;
    values: readonly number[] | null;
  };
  field: ReturnType<typeof useField>;
};

const SliderContext = createContext<SliderContext | null>(null);

function useSlider(part: string): SliderContext {
  const context = useContext(SliderContext);
  if (!context)
    throw new Error(
      `Base UI: SliderRootContext is missing. Slider parts must be placed within <Slider.Root>. (${part})`,
    );
  return context;
}

function changeDetails(
  reason: ChangeEventReason,
  event: Event,
  activeThumbIndex: number,
): ChangeEventDetails {
  return Object.assign(eventDetails(reason, event), { activeThumbIndex });
}

/** The new value when thumb `index` moves to `input`, bounded by its neighbours in a range. */
function getSliderValue(
  input: number,
  index: number,
  min: number,
  max: number,
  range: boolean,
  values: readonly number[],
) {
  const clamped = clamp(input, min, max);
  if (!range) return clamped;
  const output = values.slice();
  output[index] = clamp(
    clamped,
    values[index - 1] ?? -Infinity,
    values[index + 1] ?? Infinity,
  );
  return output.sort((a, b) => a - b);
}

function validDistance(
  value: number | readonly number[],
  step: number,
  minSteps: number,
) {
  if (typeof value === "number") return true;
  for (let i = 0; i < value.length - 1; i += 1)
    if (!(Math.abs(value[i]! - value[i + 1]!) >= step * minSteps)) return false;
  return true;
}

// Root

type SliderChangeEventReason = ChangeEventReason;
type SliderChangeEventDetails = ChangeEventDetails;
type SliderCommitEventDetails = CommitEventDetails;

export type SliderRootProps<Value extends SliderValue = SliderValue> = Omit<
  Div,
  "defaultValue" | "onChange"
> &
  BaseProps<SliderRootState> & {
    defaultValue?: Value;
    value?: Value;
    onValueChange?: (
      value: Value extends number ? number : Value,
      details: ChangeEventDetails,
    ) => void;
    onValueCommitted?: (
      value: Value extends number ? number : Value,
      details: CommitEventDetails,
    ) => void;
    disabled?: boolean;
    format?: Intl.NumberFormatOptions;
    locale?: Intl.LocalesArgument;
    min?: number;
    max?: number;
    step?: number;
    largeStep?: number;
    minStepsBetweenValues?: number;
    name?: string;
    form?: string;
    orientation?: Orientation;
    thumbAlignment?: "center" | "edge" | "edge-client-only";
    thumbCollisionBehavior?: CollisionBehavior;
  };

export function Root<Value extends SliderValue = SliderValue>(
  props: SliderRootProps<Value>,
) {
  const field = useField();
  const direction = useDirection();
  const rest = omit(
    props,
    "defaultValue",
    "value",
    "onValueChange",
    "onValueCommitted",
    "disabled",
    "format",
    "locale",
    "min",
    "max",
    "step",
    "largeStep",
    "minStepsBetweenValues",
    "name",
    "form",
    "orientation",
    "thumbAlignment",
    "thumbCollisionBehavior",
    "aria-labelledby",
    "children",
  );
  const fallbackId = useId("slider");
  const id = () => props.id || fallbackId;
  const min = () => props.min ?? 0;
  const max = () => props.max ?? 100;
  const step = () => props.step ?? 1;
  const disabled = () =>
    (field?.disabled() ?? false) || (props.disabled ?? false);
  const [raw, setRaw] = createControllable<SliderValue, ChangeEventReason>({
    value: () => props.value,
    defaultValue: () => props.defaultValue ?? min(),
  });
  const range = () => Array.isArray(raw());
  const values = createMemo((): readonly number[] => {
    const current = raw();
    if (typeof current === "number") return [clamp(current, min(), max())];
    return current
      .map((value) => clamp(value, min(), max()))
      .sort((a, b) => a - b);
  });
  const fieldValue = () => (range() ? values() : values()[0]!);
  const [labelId, setLabelId] = createSignal<string>();
  const [active, setActiveIndex] = createSignal(-1);
  const [lastUsed, setLastUsed] = createSignal(-1);
  const [dragging, setDragging] = createSignal(false);
  const [thumbs, setThumbs] = createSignal<Thumb[]>([]);
  const [thumbSize, setThumbSize] = createSignal<number>();
  const [control, setControl] = createSignal<HTMLElement>();
  const [root, setRoot] = createSignal<HTMLElement>();
  const lastReason: { current: ChangeEventReason } = { current: "none" };

  const emit = (
    value: number | readonly number[],
    callback: unknown,
    details: unknown,
  ) => {
    if (typeof callback === "function") callback(value, details);
  };

  const state: SliderRootState = {
    get disabled() {
      return disabled();
    },
    get touched() {
      return field?.state.touched ?? false;
    },
    get dirty() {
      return field?.state.dirty ?? false;
    },
    get valid() {
      return field?.state.valid ?? null;
    },
    get filled() {
      return field?.state.filled ?? false;
    },
    get focused() {
      return field?.state.focused ?? false;
    },
    get activeThumbIndex() {
      return active();
    },
    get dragging() {
      return dragging();
    },
    get orientation() {
      return props.orientation ?? "horizontal";
    },
    get max() {
      return max();
    },
    get min() {
      return min();
    },
    get minStepsBetweenValues() {
      return props.minStepsBetweenValues ?? 0;
    },
    get step() {
      return step();
    },
    get values() {
      return values();
    },
  };

  const context: SliderContext = {
    state,
    values,
    range,
    min,
    max,
    step,
    largeStep: () => props.largeStep ?? 10,
    minSteps: () => props.minStepsBetweenValues ?? 0,
    vertical: () => props.orientation === "vertical",
    rtl: () => direction() === "rtl",
    inset: () => (props.thumbAlignment ?? "center") !== "center",
    disabled,
    name: () => field?.name() ?? props.name,
    form: () => props.form,
    format: () => props.format,
    locale: () => props.locale,
    collision: () => props.thumbCollisionBehavior ?? "push",
    labelId: () => props["aria-labelledby"] || field?.labelId() || labelId(),
    rootLabelId: () => `${id()}-label`,
    setLabelId,
    active,
    lastUsed,
    setActive: (index) => {
      setActiveIndex(index);
      if (index !== -1) setLastUsed(index);
    },
    setDragging,
    thumbs,
    registerThumb: (thumb) => {
      setThumbs((list) =>
        [...list, thumb].sort((a, b) =>
          a.element.compareDocumentPosition(b.element) &
          Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1,
        ),
      );
      return () => setThumbs((list) => list.filter((item) => item !== thumb));
    },
    thumbSize,
    setThumbSize,
    control,
    setControl,
    setValue: (next, details) => {
      if (Number.isNaN(next) || sameValue(next, raw())) return false;
      const name = context.name();
      // Base UI hands out a copy of the event whose target carries the new value.
      const cloned: Event = Reflect.construct(details.event.constructor, [
        details.event.type,
        details.event,
      ]);
      Object.defineProperty(cloned, "target", { value: { value: next, name } });
      Object.defineProperty(details, "event", { value: cloned });
      emit(next, props.onValueChange, details);
      if (details.isCanceled) return false;
      lastReason.current = details.reason;
      setRaw(next, details);
      flush();
      return true;
    },
    commit: (value, details) => emit(value, props.onValueCommitted, details),
    inputChange: (input, index, event) => {
      const next = getSliderValue(
        input,
        index,
        min(),
        max(),
        range(),
        values(),
      );
      if (!validDistance(next, step(), context.minSteps())) return;
      const reason =
        event instanceof KeyboardEvent ? "keyboard" : "input-change";
      const applied = context.setValue(
        next,
        changeDetails(reason, event, index),
      );
      field?.setTouched(true);
      if (applied) context.commit(next, eventDetails(reason, event));
    },
    lastReason,
    pressed: { index: -1, centerOffset: null, values: null },
    field,
  };

  if (field) {
    let initial: number | readonly number[] | undefined;
    onSettled(() => {
      initial = fieldValue();
      return field.registerControl({
        element: () => thumbs()[0]?.element.querySelector("input") ?? undefined,
        value: fieldValue,
      });
    });
    createEffect(fieldValue, (value) => {
      if (initial === undefined) return;
      field.setDirty(!sameValue(value, initial));
      if (field.validationMode() === "onChange") field.validate();
    });
  }

  createEffect(
    () => (disabled() ? root() : undefined),
    (element) => {
      if (!element) return;
      if (
        element.contains(document.activeElement) &&
        document.activeElement instanceof HTMLElement
      )
        document.activeElement.blur();
      context.setActive(-1);
    },
  );

  // Children resolve below the provider, so parts find the context.
  const Element = () => {
    const content = resolveChildren(props);
    return renderElement("div", rest, {
      state,
      attributes,
      props: {
        ref: setRoot,
        role: "group",
        get children() {
          return content();
        },
        get id() {
          return id();
        },
        get "aria-labelledby"() {
          return context.labelId();
        },
      },
    });
  };
  return (
    <SliderContext value={context}>
      <Element />
    </SliderContext>
  );
}

export namespace Root {
  export type Props<Value extends SliderValue = SliderValue> =
    SliderRootProps<Value>;
  export type State = SliderRootState;
  export type ChangeEventReason = SliderChangeEventReason;
  export type ChangeEventDetails = SliderChangeEventDetails;
  export type CommitEventReason = SliderChangeEventReason;
  export type CommitEventDetails = SliderCommitEventDetails;
}

// Label

export type SliderLabelProps = Omit<Div, "id"> & BaseProps<SliderRootState>;

export function Label(props: SliderLabelProps) {
  const slider = useSlider("Label");
  const content = resolveChildren(props);
  registerLabel(slider.rootLabelId, slider.setLabelId);
  return renderElement("div", omit(props, "children"), {
    state: slider.state,
    attributes,
    props: {
      get id() {
        return slider.rootLabelId();
      },
      get children() {
        return content();
      },
      onPointerDown: (event: PointerEvent) => event.preventDefault(),
      onClick: (event: MouseEvent) => {
        if (
          event.target instanceof Element &&
          event.target.closest("button,input,select,textarea")
        )
          return;
        const controlId = slider.field?.controlId();
        const target =
          (controlId ? document.getElementById(controlId) : null) ??
          (slider.thumbs().length === 1
            ? slider.thumbs()[0]!.element.querySelector("input")
            : null);
        target?.focus({ focusVisible: true });
      },
    },
  });
}

export namespace Label {
  export type Props = SliderLabelProps;
  export type State = SliderRootState;
}

// Control

export type SliderControlProps = Div & BaseProps<SliderRootState>;

const thumbInput = (element: Element | undefined) =>
  element?.querySelector<HTMLInputElement>('input[type="range"]') ?? null;

const midpoint = (element: Element, vertical: boolean) => {
  const rect = element.getBoundingClientRect();
  return vertical ? (rect.top + rect.bottom) / 2 : (rect.left + rect.right) / 2;
};

export function Control(props: SliderControlProps) {
  const slider = useSlider("Control");
  const content = resolveChildren(props);
  let element: HTMLElement | undefined;
  let moves = 0;
  let insetOffset = 0;
  let interaction: number | number[] | null = null;
  let latest: readonly number[] = [];
  const pressed = slider.pressed;

  const finger = (x: number, y: number) => {
    const values = slider.values();
    const index = pressed.index;
    if (!element || index < 0 || index >= values.length) {
      if (index >= values.length) interaction = null;
      return null;
    }
    const vertical = slider.vertical();
    const rect = element.getBoundingClientRect();
    const styles = getComputedStyle(element);
    const size = (value: string) => Number.parseFloat(value) || 0;
    const start = vertical
      ? size(styles.borderTopWidth) + size(styles.paddingTop)
      : size(styles.borderInlineStartWidth) + size(styles.paddingInlineStart);
    const end = vertical
      ? size(styles.borderBottomWidth) + size(styles.paddingBottom)
      : size(styles.borderInlineEndWidth) + size(styles.paddingInlineEnd);
    const length =
      (vertical ? rect.height : rect.width) - start - end - insetOffset * 2;
    const offset = pressed.centerOffset ?? 0;
    const fingerX = x - offset;
    const fingerY = y - offset;
    const distance = vertical
      ? rect.bottom - fingerY - end
      : (slider.rtl() ? rect.right - fingerX : fingerX - rect.left) - start;
    const ratio = clamp((distance - insetOffset) / length, 0, 1);
    const min = slider.min();
    const max = slider.max();
    const next = clamp(
      roundValueToStep((max - min) * ratio + min, slider.step(), min),
      min,
      max,
    );
    if (values.length < 2)
      return {
        value: slider.range() ? [next] : next,
        thumbIndex: index,
        didSwap: false,
      };
    return resolveThumbCollision(
      slider.collision(),
      values,
      latest,
      pressed.values,
      index,
      next,
      min,
      max,
      slider.step(),
      slider.minSteps(),
    );
  };

  const focusThumb = (index: number) =>
    thumbInput(slider.thumbs()[index]?.element)?.focus({
      preventScroll: true,
      focusVisible: false,
    });

  const apply = (
    state: { value: number | number[]; thumbIndex: number; didSwap: boolean },
    reason: "track-press" | "drag",
    event: Event,
  ) => {
    const applied = slider.setValue(
      state.value,
      changeDetails(reason, event, state.thumbIndex),
    );
    if (applied) {
      interaction = state.value;
      latest = Array.isArray(state.value) ? state.value : [state.value];
      if (state.didSwap) {
        pressed.index = state.thumbIndex;
        focusThumb(state.thumbIndex);
      }
    }
  };

  const onMove = (event: PointerEvent) => {
    // A release some other element swallowed, but not the synthetic move before capture starts.
    if (event.buttons === 0) {
      if (element?.hasPointerCapture(event.pointerId)) onUp(event);
      return;
    }
    moves += 1;
    const state = finger(event.clientX, event.clientY);
    if (!state || !validDistance(state.value, slider.step(), slider.minSteps()))
      return;
    if (moves > 2) slider.setDragging(true);
    apply(state, "drag", event);
  };

  const stop = () => {
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onUp);
    document.removeEventListener("pointercancel", onUp);
    pressed.values = null;
    interaction = null;
  };

  function onUp(event: PointerEvent) {
    slider.setActive(-1);
    slider.setDragging(false);
    pressed.centerOffset = null;
    if (
      Array.isArray(interaction) &&
      interaction.length !== slider.values().length
    )
      interaction = null;
    if (interaction != null)
      slider.commit(
        interaction,
        eventDetails(slider.lastReason.current, event),
      );
    if (element?.hasPointerCapture(event.pointerId))
      element.releasePointerCapture(event.pointerId);
    pressed.index = -1;
    stop();
  }

  onCleanup(stop);
  createEffect(slider.disabled, (disabled) => {
    if (disabled) stop();
  });

  return renderElement("div", omit(props, "children"), {
    state: slider.state,
    attributes,
    props: {
      get children() {
        return content();
      },
      ref: (node: HTMLElement) => {
        element = node;
        slider.setControl(node);
      },
      onPointerDown: (event: PointerEvent) => {
        if (
          !element ||
          slider.disabled() ||
          event.defaultPrevented ||
          event.button !== 0 ||
          !(event.target instanceof Element)
        )
          return;
        const target = event.target;
        if (
          slider
            .thumbs()
            .some(
              (thumb) =>
                thumb.element.contains(target) &&
                thumbInput(thumb.element)?.disabled,
            )
        ) {
          pressed.index = -1;
          pressed.centerOffset = null;
          return;
        }
        const values = slider.values();
        pressed.values = values.length > 1 ? values.slice() : null;
        interaction = null;
        latest = values;
        const vertical = slider.vertical();
        let closest = pressed.index;
        if (closest > -1 && closest < values.length) {
          while (
            closest > 0 &&
            values[closest] === slider.max() &&
            values[closest - 1] === slider.max()
          )
            closest -= 1;
        } else {
          let best: number | undefined;
          closest = -1;
          slider.thumbs().forEach((thumb, index) => {
            if (thumbInput(thumb.element)?.disabled) return;
            const distance = Math.abs(
              (vertical ? event.clientY : event.clientX) -
                midpoint(thumb.element, vertical),
            );
            if (best === undefined || distance <= best) {
              closest = index;
              best = distance;
            }
          });
        }
        if (closest > -1 && closest !== pressed.index) {
          pressed.index = closest;
          if (!slider.thumbs()[closest]) pressed.centerOffset = null;
        }
        if (slider.inset()) {
          const thumb = slider.thumbs()[closest]?.element;
          if (thumb)
            insetOffset =
              thumb.getBoundingClientRect()[vertical ? "height" : "width"] / 2;
        } else insetOffset = 0;
        const state = finger(event.clientX, event.clientY);
        if (!state) return;
        if (
          slider
            .thumbs()
            [state.thumbIndex]?.element.contains(document.activeElement)
        )
          event.preventDefault();
        else {
          const index = state.thumbIndex;
          requestAnimationFrame(() => focusThumb(index));
        }
        slider.setDragging(true);
        if (pressed.centerOffset == null) apply(state, "track-press", event);
        element.setPointerCapture(event.pointerId);
        moves = 0;
        document.addEventListener("pointermove", onMove, { passive: true });
        document.addEventListener("pointerup", onUp, { once: true });
        document.addEventListener("pointercancel", onUp, { once: true });
      },
    },
  });
}

export namespace Control {
  export type Props = SliderControlProps;
  export type State = SliderRootState;
}

// Track

export type SliderTrackProps = Div & BaseProps<SliderRootState>;

export function Track(props: SliderTrackProps) {
  const slider = useSlider("Track");
  const content = resolveChildren(props);
  return renderElement("div", omit(props, "children"), {
    state: slider.state,
    attributes,
    props: {
      style: { position: "relative" },
      get children() {
        return content();
      },
    },
  });
}

export namespace Track {
  export type Props = SliderTrackProps;
  export type State = SliderRootState;
}

// Indicator

export type SliderIndicatorProps = Div & BaseProps<SliderRootState>;

/** A percentage of the track, with edge aligned thumbs moved inwards by their measured size. */
const edgePosition = (percent: number, thumbSize: number) =>
  thumbSize
    ? `calc(${percent}% + ${((50 - percent) * thumbSize) / 100}px)`
    : `${percent}%`;

export function Indicator(props: SliderIndicatorProps) {
  const slider = useSlider("Indicator");
  const content = resolveChildren(props);
  return renderElement("div", omit(props, "children"), {
    state: slider.state,
    attributes,
    props: {
      get children() {
        return content();
      },
      get style(): JSX.CSSProperties {
        const vertical = slider.vertical();
        const values = slider.values();
        const range = values.length > 1;
        const startPercent = valueToPercent(
          values[0]!,
          slider.min(),
          slider.max(),
        );
        const endPercent = valueToPercent(
          values.at(-1)!,
          slider.min(),
          slider.max(),
        );
        const style: Record<string, string> = {
          position: vertical ? "absolute" : "relative",
          [vertical ? "width" : "height"]: "inherit",
        };
        let start = `${startPercent}%`;
        let size = `${endPercent - startPercent}%`;
        if (slider.inset()) {
          const thumb = slider.thumbSize() ?? 0;
          style["--start-position"] = edgePosition(startPercent, thumb);
          start = "var(--start-position)";
          if (range) {
            style["--relative-size"] = thumb
              ? `calc(${endPercent - startPercent}% - ${((endPercent - startPercent) * thumb) / 100}px)`
              : size;
            size = "var(--relative-size)";
          }
        }
        style[vertical ? "bottom" : "inset-inline-start"] = range ? start : "0";
        style[vertical ? "height" : "width"] = range ? size : start;
        return style;
      },
    },
  });
}

export namespace Indicator {
  export type Props = SliderIndicatorProps;
  export type State = SliderRootState;
}

// Thumb

export type SliderThumbProps = Omit<Div, "onFocus" | "onBlur" | "onKeyDown"> &
  BaseProps<SliderRootState> & {
    disabled?: boolean;
    index?: number;
    getAriaLabel?: ((index: number) => string) | null;
    getAriaValueText?:
      | ((formattedValue: string, value: number, index: number) => string)
      | null;
    inputRef?: (element: HTMLInputElement) => void;
    onFocus?: (event: FocusEvent) => void;
    onBlur?: (event: FocusEvent) => void;
    onKeyDown?: (event: KeyboardEvent) => void;
    tabindex?: number;
  };

const KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

export function Thumb(props: SliderThumbProps) {
  const slider = useSlider("Thumb");
  const rest = omit(
    props,
    "children",
    "disabled",
    "index",
    "getAriaLabel",
    "getAriaValueText",
    "inputRef",
    "onFocus",
    "onBlur",
    "onKeyDown",
    "tabindex",
    "aria-label",
    "aria-labelledby",
    "aria-describedby",
    "aria-valuetext",
  );
  const fallbackId = useId("slider-thumb");
  const inputFallbackId = useId("slider-input");
  const [element, setElement] = createSignal<HTMLElement>();
  let restoring = false;
  const disabled = () => (props.disabled ?? false) || slider.disabled();
  const inputId = () =>
    slider.range()
      ? inputFallbackId
      : (slider.field?.controlId() ?? inputFallbackId);
  const index = () => {
    if (!slider.range()) return 0;
    if (props.index !== undefined) return props.index;
    const self = element();
    return slider.thumbs().findIndex((thumb) => thumb.element === self);
  };
  const value = () => slider.values()[index()];
  const percent = () =>
    valueToPercent(value() ?? Number.NaN, slider.min(), slider.max());

  createEffect(
    () => ({ self: element(), inset: slider.inset() }),
    ({ self, inset }) => {
      if (!self) return;
      const unregister = slider.registerThumb({ element: self, inputId });
      if (!inset) return unregister;
      const observer = new ResizeObserver(() => {
        const rect = self.getBoundingClientRect();
        slider.setThumbSize(slider.vertical() ? rect.height : rect.width);
      });
      observer.observe(self);
      return () => {
        unregister();
        observer.disconnect();
      };
    },
  );

  const style = (): JSX.CSSProperties => {
    const p = percent();
    if (!slider.inset() && !Number.isFinite(p)) return visuallyHidden;
    const vertical = slider.vertical();
    const rtl = slider.rtl();
    const i = index();
    const z =
      slider.active() === i
        ? slider.range()
          ? 2
          : 1
        : slider.range() && slider.lastUsed() === i
          ? 1
          : undefined;
    // Edge alignment moves the thumb back by its own size times the percentage, no measuring needed.
    const along = slider.inset() ? (Number.isFinite(p) ? p : 0) : 50;
    const position = slider.inset() ? "var(--position)" : `${p}%`;
    return {
      position: "absolute",
      [vertical ? "bottom" : "inset-inline-start"]: position,
      [vertical ? "left" : "top"]: "50%",
      translate: vertical ? `-50% ${along}%` : `${rtl ? along : -along}% -50%`,
      "z-index": z === undefined ? undefined : String(z),
      ...(slider.inset()
        ? { "--position": `${Number.isFinite(p) ? p : 0}%` }
        : {}),
    };
  };

  const ariaValueText = () => {
    const values = slider.values();
    const i = index();
    const current = value();
    if (current === undefined) return undefined;
    const formatted = formatNumber(current, slider.locale(), slider.format());
    if (typeof props.getAriaValueText === "function")
      return props.getAriaValueText(formatted, current, i);
    if (props["aria-valuetext"] !== undefined)
      return String(props["aria-valuetext"]);
    if (values.length === 2)
      return `${formatted} ${i === 0 ? "start" : "end"} range`;
    return slider.format() ? formatted : undefined;
  };

  const ariaLabel = () =>
    typeof props.getAriaLabel === "function"
      ? props.getAriaLabel(index())
      : props["aria-label"];

  const inputProps = mergeProps(
    {
      type: "range",
      get id() {
        return inputId();
      },
      get "aria-label"() {
        return ariaLabel();
      },
      get "aria-labelledby"() {
        return (
          props["aria-labelledby"] ??
          (ariaLabel() == null ? slider.labelId() : undefined)
        );
      },
      get "aria-describedby"() {
        return props["aria-describedby"] ?? slider.field?.describedBy();
      },
      get "aria-invalid"() {
        return slider.field?.invalid() ? "true" : undefined;
      },
      get "aria-orientation"() {
        return slider.vertical() ? "vertical" : "horizontal";
      },
      get "aria-valuenow"() {
        return value();
      },
      get "aria-valuetext"() {
        return ariaValueText();
      },
      get disabled() {
        return disabled();
      },
      get form() {
        return slider.form();
      },
      get name() {
        return slider.name();
      },
      get min() {
        return slider.min();
      },
      get max() {
        return slider.max();
      },
      get step() {
        return slider.step();
      },
      get value() {
        return value() ?? "";
      },
      get tabindex() {
        return props.tabindex;
      },
      get style(): JSX.CSSProperties {
        return {
          ...visuallyHidden,
          width: "100%",
          height: "100%",
          "writing-mode": slider.vertical()
            ? slider.rtl()
              ? "vertical-rl"
              : "vertical-lr"
            : undefined,
        };
      },
      onInput: (event: InputEvent) => {
        const input = event.currentTarget;
        if (!(input instanceof HTMLInputElement)) return;
        slider.inputChange(input.valueAsNumber, index(), event);
        const current = value();
        if (current !== undefined && input.valueAsNumber !== current)
          input.value = String(current);
      },
      onFocus: (event: FocusEvent) => {
        const wasRestoring = restoring;
        restoring = false;
        slider.setActive(index());
        slider.field?.setFocused(true);
        if (wasRestoring) event.stopPropagation();
      },
      onBlur: (event: FocusEvent) => {
        if (restoring) {
          event.stopPropagation();
          return;
        }
        slider.setActive(-1);
        const next = event.relatedTarget;
        if (
          next instanceof Node &&
          slider.thumbs().some((thumb) => thumb.element.contains(next))
        )
          return;
        slider.field?.setTouched(true);
        slider.field?.setFocused(false);
        if (slider.field?.validationMode() === "onBlur")
          slider.field.validate();
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.defaultPrevented || !KEYS.has(event.key)) return;
        if (event.key !== "PageUp" && event.key !== "PageDown")
          event.stopPropagation();
        const values = slider.values();
        const i = index();
        const current = values[i];
        if (current === undefined) return;
        const min = slider.min();
        const max = slider.max();
        const step = slider.step();
        const rtl = slider.rtl();
        let increment = event.shiftKey ? slider.largeStep() : step;
        let direction = 0;
        let next: number | null = null;
        switch (event.key) {
          case "ArrowUp":
            direction = 1;
            break;
          case "ArrowRight":
            direction = rtl ? -1 : 1;
            break;
          case "ArrowDown":
            direction = -1;
            break;
          case "ArrowLeft":
            direction = rtl ? 1 : -1;
            break;
          case "PageUp":
            increment = slider.largeStep();
            direction = 1;
            break;
          case "PageDown":
            increment = slider.largeStep();
            direction = -1;
            break;
          case "End":
            next =
              values.length > 1 && Number.isFinite(values[i + 1])
                ? values[i + 1]! - step * slider.minSteps()
                : max;
            break;
          case "Home":
            next =
              values.length > 1 && Number.isFinite(values[i - 1])
                ? values[i - 1]! + step * slider.minSteps()
                : min;
            break;
        }
        if (direction !== 0) {
          const rounded = roundValueToStep(current, step, min);
          const moved = rounded + increment * direction;
          next = clamp(
            Number(
              moved.toFixed(
                Math.max(decimals(rounded), decimals(increment), decimals(min)),
              ),
            ),
            min,
            max,
          );
        }
        if (next === null) return;
        const input = event.currentTarget;
        if (
          input instanceof HTMLInputElement &&
          !input.matches(":focus-visible")
        ) {
          restoring = true;
          input.blur();
          input.focus({ preventScroll: true, focusVisible: true });
        }
        slider.inputChange(next, i, event);
        event.preventDefault();
      },
    },
    {
      onFocus: (event: FocusEvent) => {
        if (!restoring) props.onFocus?.(event);
      },
      onBlur: (event: FocusEvent) => {
        if (!restoring) props.onBlur?.(event);
      },
      onKeyDown: (event: KeyboardEvent) => props.onKeyDown?.(event),
    },
  );

  return renderElement("div", rest, {
    state: slider.state,
    attributes: (state) => ({
      ...attributes(state),
      "data-index": String(index()),
    }),
    props: {
      ref: setElement,
      get id() {
        return props.id || fallbackId;
      },
      get style() {
        return style();
      },
      onPointerDown: (event: PointerEvent) => {
        if (disabled() || !(event.currentTarget instanceof HTMLElement)) return;
        slider.pressed.index = index();
        const vertical = slider.vertical();
        slider.pressed.centerOffset =
          (vertical ? event.clientY : event.clientX) -
          midpoint(event.currentTarget, vertical);
      },
      children: (
        <>
          {props.children}
          <input ref={props.inputRef} {...inputProps} />
        </>
      ),
    },
  });
}

export namespace Thumb {
  export type Props = SliderThumbProps;
  export type State = SliderRootState;
}

// Value

export type SliderValueProps = Omit<
  JSX.HTMLAttributes<HTMLOutputElement>,
  "class" | "style" | "children"
> &
  BaseProps<SliderRootState> & {
    children?:
      | null
      | ((
          formattedValues: readonly string[],
          values: readonly number[],
        ) => JSX.Element);
  };

export function Value(props: SliderValueProps) {
  const slider = useSlider("Value");
  const rest = omit(props, "children");
  const formatted = createMemo(() =>
    slider
      .values()
      .map((value) => formatNumber(value, slider.locale(), slider.format())),
  );
  return renderElement("output", rest, {
    state: slider.state,
    attributes,
    props: {
      "aria-live": "off",
      get for() {
        return (
          slider
            .thumbs()
            .map((thumb) => thumb.inputId())
            .join(" ")
            .trim() || undefined
        );
      },
      get children() {
        const children = props.children;
        return typeof children === "function"
          ? children(formatted(), slider.values())
          : formatted().join(" – ");
      },
    },
  });
}

export namespace Value {
  export type Props = SliderValueProps;
  export type State = SliderRootState;
}
