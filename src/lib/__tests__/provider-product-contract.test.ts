import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("Provider product quality contract", () => {
  it("persists every authorized wave specification before implementation rollover", () => {
    for (const task of [54, 55, 56, 57, 58]) {
      expect(
        existsSync(
          resolve(
            root,
            `specs/phase-00/TASK-${String(task).padStart(3, "0")}.md`,
          ),
        ),
      ).toBe(true);
    }
  });

  it("keeps acceptance gates and Golden Journeys discoverable", () => {
    const blueprint = readFileSync(
      resolve(root, "docs/PROVIDER_PRODUCT_BLUEPRINT.md"),
      "utf8",
    );
    const gates = readFileSync(
      resolve(root, "docs/PRODUCT_ACCEPTANCE_GATES.md"),
      "utf8",
    );

    expect(blueprint).toContain("GJ-1");
    expect(blueprint).toContain("GJ-5");
    expect(gates).toContain("Gate 1 — Repository");
    expect(gates).toContain("Gate 4 — Visual / Interaction");
    expect(`${blueprint}\n${gates}`).not.toMatch(
      /SUPABASE_SERVICE_ROLE_KEY|service_role|password\s*=/iu,
    );
  });
});
