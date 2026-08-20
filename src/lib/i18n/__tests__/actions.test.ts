import { beforeEach, describe, expect, it, vi } from "vitest";

const setCookie = vi.fn();
const redirect = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ set: setCookie })),
}));
vi.mock("next/navigation", () => ({ redirect }));

describe("locale action", () => {
  beforeEach(() => {
    setCookie.mockReset();
    redirect.mockReset();
  });

  it.each([
    ["fr", "/sign-in", "fr", "/sign-in"],
    ["es", "/sign-in", "en", "/sign-in"],
    ["fr", "https://evil.example", "fr", "/"],
    ["fr", "//evil.example", "fr", "/"],
    ["fr", "/safe%0d%0a", "fr", "/safe%0d%0a"],
  ])(
    "validates locale and redirect inputs",
    async (input, next, expectedLocale, expectedNext) => {
      const { setLocale } = await import("../actions");
      const form = new FormData();
      form.set("locale", input);
      form.set("next", next);
      await setLocale(form);

      expect(setCookie).toHaveBeenCalledWith(
        "elumi_locale",
        expectedLocale,
        expect.objectContaining({ httpOnly: true }),
      );
      expect(redirect).toHaveBeenCalledWith(expectedNext);
    },
  );
});
