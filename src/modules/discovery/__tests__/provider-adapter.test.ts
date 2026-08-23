import { describe, expect, it } from "vitest";

import { adaptProvidersToDiscovery } from "../provider-adapter";

describe("Provider discovery adapter", () => {
  it("maps Provider data into a Program-ready, truthful contract", () => {
    const result = adaptProvidersToDiscovery({
      providers: {
        providers: [
          {
            id: "provider-1",
            slug: "maple",
            name: "Maple Arts",
            name_zh: "枫叶艺术",
            description: "Classes",
            description_zh: "课程",
            category: "Arts",
            category_zh: "艺术",
            locality: "Toronto",
          },
        ] as never,
        page: 1,
        hasNextPage: false,
        error: false,
      },
      filters: { categories: ["arts"], localities: ["Toronto"], error: false },
    });

    expect(result.cards[0]).toMatchObject({
      href: "/providers/maple",
      source: "providers",
      titleEn: "Maple Arts",
    });
    expect(result.cards[0].capabilities).toEqual({
      claim: true,
      schedule: false,
      availability: false,
      reviews: false,
      popularity: false,
    });
  });
});
