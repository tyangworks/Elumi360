import { describe, expect, it } from "vitest";

import { buildRuntimeIdentity } from "../runtime-identity";

describe("runtime identity", () => {
  it("includes the request port so stale 3000 and 3100 servers differ", () => {
    const current = buildRuntimeIdentity({
      url: "http://localhost:3100/api/runtime-identity",
      environment: "local",
      configuredPort: 3100,
      runtimeId: "task-054-candidate",
    });
    const stale = buildRuntimeIdentity({
      url: "http://localhost:3000/api/runtime-identity",
      environment: "local",
      configuredPort: 3000,
      runtimeId: "old-candidate",
    });

    expect(current.requestPort).toBe("3100");
    expect(current).not.toEqual(stale);
  });

  it("does not require or expose a secret when no candidate id is configured", () => {
    expect(
      buildRuntimeIdentity({
        url: "http://localhost:3100/api/runtime-identity",
        environment: "test",
        configuredPort: 3100,
      }),
    ).toEqual({
      service: "elumi360",
      environment: "test",
      requestPort: "3100",
      configuredPort: 3100,
      runtimeId: null,
    });
  });
});
