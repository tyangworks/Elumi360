import { it, expect } from "vitest";
import { isTestCatalog } from "./catalog";
it("keeps test and preview catalogs separate from the future live domain", () => {
  const baseUrl = new URL("https://classes.example.org");
  expect(isTestCatalog({ environment: "production", baseUrl })).toBe(false);
  expect(isTestCatalog({ environment: "staging", baseUrl })).toBe(true);
  expect(
    isTestCatalog({
      environment: "production",
      baseUrl: new URL("https://elumi360.vercel.app"),
    }),
  ).toBe(true);
});
