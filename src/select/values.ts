import type { JSX } from "@solidjs/web";

export type LabeledItem = { value: unknown; label: JSX.Element };
export type ItemGroup = {
  items: ReadonlyArray<unknown>;
  [key: string]: unknown;
};
export type ItemsInput =
  | Record<string, JSX.Element>
  | ReadonlyArray<LabeledItem>
  | ReadonlyArray<ItemGroup>;

export type Equality = (itemValue: unknown, value: unknown) => boolean;
export type Stringify = ((value: unknown) => string) | undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isLabelRecord = (
  items: ItemsInput | undefined,
): items is Record<string, JSX.Element> =>
  isRecord(items) && !Array.isArray(items);

const isGroup = (item: unknown): item is ItemGroup =>
  isRecord(item) && Array.isArray(item.items);

export function serializeValue(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export const equalItems = (
  itemValue: unknown,
  value: unknown,
  compare: Equality,
): boolean =>
  itemValue == null || value == null
    ? Object.is(itemValue, value)
    : compare(itemValue, value);

export function stringifyAsLabel(value: unknown, toLabel: Stringify): string {
  if (toLabel && value != null) return toLabel(value) ?? "";
  if (isRecord(value)) {
    if ("label" in value && value.label != null) return String(value.label);
    if ("value" in value) return String(value.value);
  }
  return serializeValue(value);
}

export function stringifyAsValue(value: unknown, toValue: Stringify): string {
  if (toValue && value != null) return toValue(value) ?? "";
  if (isRecord(value) && "value" in value && "label" in value)
    return serializeValue(value.value);
  return serializeValue(value);
}

function leaves(items: ReadonlyArray<unknown>): LabeledItem[] {
  const flat = isGroup(items[0])
    ? items.flatMap((group) => (isGroup(group) ? group.items : []))
    : items;
  return flat.filter(
    (item): item is LabeledItem => isRecord(item) && "value" in item,
  );
}

export function hasNullItemLabel(items: ItemsInput | undefined): boolean {
  if (!items) return false;
  if (isLabelRecord(items)) return "null" in items;
  return leaves(items).some((item) => item.value == null && item.label != null);
}

export function resolveLabel(
  value: unknown,
  items: ItemsInput | undefined,
  toLabel: Stringify,
): JSX.Element {
  if (toLabel && value != null) return toLabel(value);
  if (isRecord(value) && "label" in value && value.label != null)
    return String(value.label);
  if (isLabelRecord(items)) {
    const key = String(value);
    return Object.hasOwn(items, key)
      ? (items[key] ?? stringifyAsLabel(value, toLabel))
      : stringifyAsLabel(value, toLabel);
  }
  if (Array.isArray(items)) {
    const match = isRecord(value)
      ? "value" in value
        ? leaves(items).find((item) => item.value === value.value)
        : undefined
      : leaves(items).find((item) => item.value === value);
    if (match && match.label != null) return match.label;
  }
  return stringifyAsLabel(value, toLabel);
}

export function resolveLabels(
  values: readonly unknown[],
  items: ItemsInput | undefined,
  toLabel: Stringify,
): JSX.Element {
  return values.flatMap((value, index) => {
    const label = resolveLabel(value, items, toLabel);
    return index > 0 ? [", ", label] : [label];
  });
}
