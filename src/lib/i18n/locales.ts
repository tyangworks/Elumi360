export const SUPPORTED_LOCALES = ["en", "zh", "fr"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "elumi_locale";

export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" && SUPPORTED_LOCALES.includes(value as Locale)
  );
}

export function localeFromUnknown(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function localeFromAcceptLanguage(value: string | null): Locale {
  if (!value) return DEFAULT_LOCALE;
  const candidates = value.split(",").map((part, index) => {
    const [rangePart, ...parameters] = part.trim().split(";");
    const range = rangePart?.toLowerCase();
    const qualityParameter = parameters.find((parameter) =>
      parameter.trim().toLowerCase().startsWith("q="),
    );
    const parsedQuality = qualityParameter
      ? Number(qualityParameter.trim().slice(2))
      : 1;
    const quality =
      Number.isFinite(parsedQuality) && parsedQuality >= 0 && parsedQuality <= 1
        ? parsedQuality
        : 0;
    return { base: range?.split("-", 1)[0], quality, index };
  });
  candidates.sort(
    (left, right) => right.quality - left.quality || left.index - right.index,
  );
  for (const candidate of candidates) {
    if (candidate.quality > 0 && isLocale(candidate.base))
      return candidate.base;
  }
  return DEFAULT_LOCALE;
}
