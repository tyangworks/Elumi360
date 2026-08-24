import { describe, expect, it } from "vitest";
import { parseProgramPayload } from "../types";

function form(values: Record<string, string>) {
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) result.set(key, value);
  return result;
}

describe("Program payload boundaries", () => {
  it("requires both localized titles and normalizes slugs", () => {
    const parsed = parseProgramPayload(
      form({
        activity_category_id: "cat",
        slug: " Intro-Class ",
        title_en: "Intro",
        title_zh: "入门",
      }),
    );
    expect(parsed?.slug).toBe("intro-class");
    expect(
      parseProgramPayload(
        form({ activity_category_id: "cat", slug: "intro", title_en: "Intro" }),
      ),
    ).toBeNull();
  });
  it("rejects an inverted age range", () => {
    expect(
      parseProgramPayload(
        form({
          activity_category_id: "cat",
          slug: "intro",
          title_en: "Intro",
          title_zh: "入门",
          age_min: "12",
          age_max: "8",
        }),
      ),
    ).toBeNull();
  });
  it("does not require an operator to enter a stable slug", () => {
    const parsed = parseProgramPayload(
      form({
        activity_category_id: "cat",
        title_en: "Intro",
        title_zh: "入门",
      }),
    );
    expect(parsed?.slug).toBeNull();
  });
  it("accepts only bounded HTTPS media URLs", () => {
    const valid = form({
      activity_category_id: "cat",
      slug: "intro",
      title_en: "Intro",
      title_zh: "入门",
      media: "https://cdn.example.test/intro.jpg",
    });
    expect(parseProgramPayload(valid)?.media).toEqual([
      { url: "https://cdn.example.test/intro.jpg" },
    ]);
    const invalid = form({
      activity_category_id: "cat",
      slug: "intro",
      title_en: "Intro",
      title_zh: "入门",
      media: "http://unsafe.example.test/intro.jpg",
    });
    expect(parseProgramPayload(invalid)).toBeNull();
  });
});
