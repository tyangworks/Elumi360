import { describe, expect, it } from "vitest";

import {
  formatCurrency,
  formatDate,
  formatList,
  formatNumber,
} from "../format";
import { localeFromAcceptLanguage, localeFromUnknown } from "../locales";
import { getMessages, messageKeys } from "../messages";

describe("i18n foundation", () => {
  it("resolves supported locales and safely falls back", () => {
    expect(localeFromUnknown("fr")).toBe("fr");
    expect(localeFromUnknown("es")).toBe("en");
    expect(localeFromAcceptLanguage("es-ES,fr-CA;q=0.8")).toBe("fr");
    expect(localeFromAcceptLanguage("fr-CA;q=0.1,en-US;q=1")).toBe("en");
    expect(localeFromAcceptLanguage("fr-CA;q=0,en-US;q=0.5")).toBe("en");
    expect(localeFromAcceptLanguage("fr-CA;q=0.7,en-US;q=0.7")).toBe("fr");
    expect(localeFromAcceptLanguage("*;q=1")).toBe("en");
    expect(localeFromAcceptLanguage("fr-CA;q=wat,en-US;q=0.5")).toBe("en");
    expect(localeFromAcceptLanguage("de-DE")).toBe("en");
  });

  it("keeps every typed resource key populated", () => {
    for (const locale of ["en", "fr"] as const) {
      const resource = getMessages(locale);
      for (const key of messageKeys) expect(resource[key]).toBeTruthy();
    }
  });

  it("uses Intl for locale-aware display formatting", () => {
    expect(formatNumber(1234.5, "fr")).toContain("1");
    expect(formatCurrency(12.5, "en")).toContain("CA$");
    expect(formatDate(new Date("2026-01-02T00:00:00Z"), "en")).toContain("Jan");
    expect(formatList(["one", "two"], "en")).toContain("and");
  });
});
