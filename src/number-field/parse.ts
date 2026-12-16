import { getFormatter } from "../internals/number";

const HAN_NUMERALS = "零〇一二三四五六七八九";
const NON_ASCII_DIGIT_RE = /[٠-٩۰-۹０-９]/g;
const HAN_RE = /[零〇一二三四五六七八九]/g;
const PERCENT_RE = /[%٪％﹪]/;
const PERMILLE_RE = /[‰؉]/;
const ARABIC_PERSIAN_DETECT_RE = /[٠-٩۰-۹]/;
const HAN_DETECT_RE = /[零〇一二三四五六七八九]/;
const NUMERAL_RE = /[0-9٠-٩۰-۹０-９零〇一二三四五六七八九]/;
const FORMAT_CONTROL_RE = /\p{Cf}/gu;

export const PERCENTAGES = ["%", "٪", "％", "﹪"];
export const PERMILLE = ["‰", "؉"];
export const BASE_NON_NUMERIC_SYMBOLS = [".", ",", "．", "，", "٫", "٬"];
export const SPACE_SEPARATOR_RE = /\p{Zs}/u;
export const FORMAT_CONTROL_DETECT_RE = /\p{Cf}/u;
export const PLUS_SIGNS = ["+", "＋", "﹢"];
export const MINUS_SIGNS = ["-", "−", "－", "\u2012", "\u2013", "\u2014", "﹣"];
export const ANY_MINUS_RE = /[-−－\u2012\u2013\u2014﹣]/gu;
export const ANY_PLUS_RE = /[+＋﹢]/gu;
export const ANY_MINUS_DETECT_RE = /[-−－\u2012\u2013\u2014﹣]/;
export const ANY_PLUS_DETECT_RE = /[+＋﹢]/;

export const isNumeralChar = (char: string) => NUMERAL_RE.test(char);

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const shiftDecimal = (value: number, delta: number) => {
  const [coefficient, exponent = "0"] = String(value).split("e");
  return Number(`${coefficient}e${Number(exponent) + delta}`);
};

export const getFormatParts = (
  locale?: Intl.LocalesArgument,
  options?: Intl.NumberFormatOptions,
) => getFormatter(locale, options).formatToParts(11111.1);

export function getNumberLocaleDetails(
  locale?: Intl.LocalesArgument,
  options?: Intl.NumberFormatOptions,
) {
  const result: Partial<Record<Intl.NumberFormatPartTypes, string>> = {};
  for (const part of getFormatParts(locale, options))
    result[part.type] = part.value;
  const decimal =
    getFormatter(locale)
      .formatToParts(0.1)
      .find((part) => part.type === "decimal")?.value ?? ".";
  return { ...result, decimal };
}

/** Parses text formatted for `locale` and `options` back to a number, like Base UI's parseNumber. */
export function parseNumber(
  formatted: string,
  locale?: Intl.LocalesArgument,
  options?: Intl.NumberFormatOptions,
) {
  let input = formatted
    .replace(FORMAT_CONTROL_RE, "")
    .trim()
    .replace(ANY_MINUS_RE, "-")
    .replace(ANY_PLUS_RE, "+");
  let negative = false;
  const takeSign = (_: string, sign: string) => {
    if (sign === "-") negative = true;
    return "";
  };
  input = input.replace(/([+-])\s*$/, takeSign).replace(/^\s*([+-])/, takeSign);
  let resolved = locale;
  if (resolved === undefined) {
    if (ARABIC_PERSIAN_DETECT_RE.test(input)) resolved = "ar";
    else if (HAN_DETECT_RE.test(input)) resolved = "zh";
  }
  const { group, decimal, currency, exponentSeparator } =
    getNumberLocaleDetails(resolved, options);
  const units = getFormatter(resolved, options)
    .formatToParts(1)
    .filter((part) => part.type === "unit")
    .map((part) => escape(part.value));
  let groupRe: RegExp | null = null;
  if (group)
    groupRe = /\p{Zs}/u.test(group)
      ? /\p{Zs}/gu
      : group === "'" || group === "’"
        ? /['’]/g
        : new RegExp(escape(group), "g");
  const replacements: [RegExp | null, string | ((match: string) => string)][] =
    [
      [groupRe, ""],
      [new RegExp(escape(decimal), "g"), "."],
      [/[．٫]/g, "."],
      [/[，٬]/g, ""],
      [currency ? new RegExp(escape(currency), "g") : null, ""],
      [units.length ? new RegExp(units.join("|"), "g") : null, ""],
      [/[%٪％﹪]/g, ""],
      [/[‰؉]/g, ""],
      [
        exponentSeparator ? new RegExp(escape(exponentSeparator), "g") : null,
        "e",
      ],
      [NON_ASCII_DIGIT_RE, (char) => String(char.charCodeAt(0) % 16)],
      [HAN_RE, (char) => String(Math.max(HAN_NUMERALS.indexOf(char) - 1, 0))],
    ];
  let plain = input;
  for (const [re, replacement] of replacements)
    if (re)
      plain =
        typeof replacement === "string"
          ? plain.replace(re, replacement)
          : plain.replace(re, replacement);
  const lastDot = plain.lastIndexOf(".");
  if (lastDot !== -1)
    plain = `${plain.slice(0, lastDot).replace(/\./g, "")}.${plain.slice(lastDot + 1).replace(/\./g, "")}`;
  if (/^[-+]?Infinity$/i.test(input) || input.includes("∞")) return null;
  let value = Number.parseFloat((negative ? "-" : "") + plain);
  const unitPercent = options?.style === "unit" && options.unit === "percent";
  if (PERMILLE_RE.test(formatted)) value = shiftDecimal(value, -3);
  else if (
    !unitPercent &&
    (PERCENT_RE.test(formatted) || options?.style === "percent")
  )
    value = shiftDecimal(value, -2);
  return Number.isFinite(value) ? value : null;
}

type RoundingOptions = Intl.NumberFormatOptions & {
  roundingIncrement?: number;
  roundingMode?: string;
  roundingPriority?: string;
};

export const hasRoundingOptions = (format?: RoundingOptions) =>
  format?.maximumFractionDigits != null ||
  format?.minimumFractionDigits != null ||
  format?.maximumSignificantDigits != null ||
  format?.minimumSignificantDigits != null ||
  format?.roundingIncrement != null ||
  format?.roundingMode != null ||
  format?.roundingPriority != null;

export function removeFloatingPointErrors(
  value: number,
  format?: RoundingOptions,
) {
  if (!Number.isFinite(value)) return value;
  if (!hasRoundingOptions(format)) {
    const rounded = Number.parseFloat(value.toPrecision(15));
    const tolerance = Math.min(
      Number.EPSILON * Math.max(1, Math.abs(value)),
      1e-10,
    );
    return Math.abs(rounded - value) <= tolerance ? rounded : value;
  }
  const options: RoundingOptions = {
    ...format,
    signDisplay: "auto",
    currencySign: "standard",
    notation: format?.notation === "compact" ? "standard" : format?.notation,
    useGrouping: false,
  };
  const formatter = getFormatter("en-US", options);
  const text = formatter.format(value);
  const rounded = parseNumber(text, "en-US", format);
  if (rounded === null) return value;
  return formatter.format(rounded) === text ? rounded : value;
}

function snapToStep(
  value: number,
  base: number,
  step: number,
  nearest: boolean,
) {
  const size = Math.abs(step);
  const direction = Math.sign(step);
  const raw = value - base + size * 1e-10 * direction;
  if (nearest) return base + Math.round(raw / step) * step;
  return (
    base +
    (direction > 0 ? Math.floor(raw / size) : Math.ceil(raw / size)) * size
  );
}

export function toValidatedNumber(
  value: number | null,
  options: {
    step: number | undefined;
    min: number;
    max: number;
    minOrZero: number;
    format: Intl.NumberFormatOptions | undefined;
    snapOnStep: boolean;
    small: boolean;
    clamp: boolean;
  },
) {
  if (value === null) return value;
  const limit = (next: number) =>
    Math.min(Math.max(next, options.min), options.max);
  let next = value;
  if (options.step != null && options.snapOnStep && options.step !== 0) {
    const base =
      options.small || options.min === Number.MIN_SAFE_INTEGER
        ? options.minOrZero
        : options.min;
    next = snapToStep(next, base, options.step, options.small);
  }
  if (options.clamp) next = limit(next);
  if (options.step == null && !hasRoundingOptions(options.format)) return next;
  const rounded = removeFloatingPointErrors(next, options.format);
  return options.clamp ? limit(rounded) : rounded;
}
