import { clamp } from "../internals/number";

export type CollisionBehavior = "push" | "swap" | "none";

export const sameValue = (
  a: number | readonly number[],
  b: number | readonly number[],
) =>
  a === b ||
  (Array.isArray(a) &&
    Array.isArray(b) &&
    a.length === b.length &&
    a.every((value, index) => value === b[index]));

export function decimals(value: number) {
  if (value === 0) return 0;
  if (Math.abs(value) < 1) {
    const [mantissa = "", exponent = "0"] = value.toExponential().split("e-");
    return (
      (mantissa.split(".")[1]?.length ?? 0) + Number.parseInt(exponent, 10)
    );
  }
  return value.toString().split(".")[1]?.length ?? 0;
}

export function roundValueToStep(value: number, step: number, min: number) {
  const nearest = Math.round((value - min) / step) * step + min;
  return Number(nearest.toFixed(Math.max(decimals(step), decimals(min))));
}

export function getPushedThumbValues(
  values: readonly number[],
  index: number,
  nextValue: number,
  min: number,
  max: number,
  step: number,
  minSteps: number,
  initialValues: readonly number[] = values,
): number[] {
  const next = values.slice();
  const gap = step * minSteps;
  const last = next.length - 1;
  next[index] = clamp(nextValue, min + index * gap, max - (last - index) * gap);
  for (let i = index + 1; i <= last; i += 1) {
    const low = next[i - 1]! + gap;
    let candidate = Math.max(next[i]!, low);
    if (initialValues[i]! < candidate)
      candidate = Math.max(initialValues[i]!, low);
    next[i] = clamp(candidate, low, max - (last - i) * gap);
  }
  for (let i = index - 1; i >= 0; i -= 1) {
    const high = next[i + 1]! - gap;
    let candidate = Math.min(next[i]!, high);
    if (initialValues[i]! > candidate)
      candidate = Math.min(initialValues[i]!, high);
    next[i] = clamp(candidate, min + i * gap, high);
  }
  return next.map((value) => Number(value.toFixed(12)));
}

export function resolveThumbCollision(
  behavior: CollisionBehavior,
  values: readonly number[],
  currentValues: readonly number[] | null | undefined,
  initialValues: readonly number[] | null | undefined,
  pressedIndex: number,
  nextValue: number,
  min: number,
  max: number,
  step: number,
  minSteps: number,
): { value: number | number[]; thumbIndex: number; didSwap: boolean } {
  const active = currentValues?.length ? currentValues : values;
  const baseline = initialValues ?? values;
  if (active.length < 2)
    return { value: nextValue, thumbIndex: 0, didSwap: false };
  if (behavior === "push")
    return {
      value: getPushedThumbValues(
        active,
        pressedIndex,
        nextValue,
        min,
        max,
        step,
        minSteps,
      ),
      thumbIndex: pressedIndex,
      didSwap: false,
    };
  const gap = step * minSteps;
  const candidate = active.slice();
  const previous = candidate[pressedIndex - 1];
  const following = candidate[pressedIndex + 1];
  const pressedValue = Number(
    clamp(
      nextValue,
      previous != null ? previous + gap : min,
      following != null ? following - gap : max,
    ).toFixed(12),
  );
  candidate[pressedIndex] = pressedValue;
  if (behavior === "none")
    return { value: candidate, thumbIndex: pressedIndex, didSwap: false };
  const from = active[pressedIndex]!;
  const epsilon = 1e-7;
  const forward =
    nextValue > from && following != null && nextValue >= following - epsilon;
  const backward =
    nextValue < from && previous != null && nextValue <= previous + epsilon;
  if (!forward && !backward)
    return { value: candidate, thumbIndex: pressedIndex, didSwap: false };
  const target = forward ? pressedIndex + 1 : pressedIndex - 1;
  const initialForPush = candidate.map((_, index) =>
    index === pressedIndex ? pressedValue : (baseline[index] ?? active[index]!),
  );
  const adjusted = getPushedThumbValues(
    candidate,
    target,
    forward
      ? Math.max(nextValue, candidate[target]!)
      : Math.min(nextValue, candidate[target]!),
    min,
    max,
    step,
    minSteps,
    initialForPush,
  );
  const neighbour = forward ? target - 1 : target + 1;
  const before = adjusted[neighbour - 1];
  const after = adjusted[neighbour + 1];
  const low = Math.max(
    before != null ? before + gap : min,
    min + neighbour * gap,
  );
  const high = Math.min(
    after != null ? after - gap : max,
    max - (adjusted.length - 1 - neighbour) * gap,
  );
  adjusted[neighbour] = Number(clamp(pressedValue, low, high).toFixed(12));
  return { value: adjusted, thumbIndex: target, didSwap: true };
}
