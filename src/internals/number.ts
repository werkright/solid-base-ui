import type { JSX } from "@solidjs/web";

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export const valueToPercent = (value: number, min: number, max: number) =>
  ((value - min) * 100) / (max - min);

const formatters = new Map<string, Intl.NumberFormat>();

export function getFormatter(
  locale?: Intl.LocalesArgument,
  options?: Intl.NumberFormatOptions,
) {
  const key = JSON.stringify({ locale: String(locale ?? ""), options });
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

export const formatNumber = (
  value: number | null,
  locale?: Intl.LocalesArgument,
  options?: Intl.NumberFormatOptions,
) => (value == null ? "" : getFormatter(locale, options).format(value));

const hidden: JSX.CSSProperties = {
  "clip-path": "inset(50%)",
  overflow: "hidden",
  "white-space": "nowrap",
  border: "0",
  padding: "0",
  width: "1px",
  height: "1px",
};

export const visuallyHidden: JSX.CSSProperties = {
  ...hidden,
  position: "fixed",
  margin: "0",
  top: "0",
  left: "0",
};

export const visuallyHiddenInput: JSX.CSSProperties = {
  ...hidden,
  position: "absolute",
  margin: "-1px",
};
