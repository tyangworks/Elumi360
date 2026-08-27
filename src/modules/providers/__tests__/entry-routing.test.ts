import { describe, expect, it } from "vitest";

import { resolveProviderEntryDestination } from "../portal";

describe("Provider entry routing", () => {
  it.each([
    [0, false, "zero"],
    [1, false, "dashboard"],
    [2, false, "workspace"],
    [0, true, "dashboard"],
    [2, true, "dashboard"],
  ] as const)(
    "resolves %s manageable Providers with recent=%s to %s",
    (count, recent, expected) => {
      expect(resolveProviderEntryDestination(count, recent)).toBe(expected);
    },
  );
});
