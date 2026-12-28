import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getMessages } from "@/lib/i18n/messages";
import { AddressAssist } from "../address-assist";
import { DirectionsLink } from "../directions-link";

describe("Address assistance", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  it("only applies a suggestion after confirmation, scoped to the selected address", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        city: "Ottawa",
        principalSubdivision: "Ontario",
        countryName: "Canada",
      }),
    });
    vi.stubGlobal("fetch", fetcher);
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: (cb: PositionCallback) =>
          cb({
            coords: { latitude: 45, longitude: -75 },
          } as GeolocationPosition),
      },
    });
    render(
      <form>
        <input aria-label="current" name="city" defaultValue="Toronto" />
        <input
          aria-label="venue"
          name="initial_location_city"
          defaultValue="London"
        />
        <AddressAssist
          prefix="initial_location_"
          messages={getMessages("en")}
        />
      </form>,
    );
    expect(fetcher).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Use current location"));
    const apply = await screen.findByText("Apply suggested values");
    expect(screen.getByLabelText("venue")).toHaveValue("London");
    fireEvent.click(apply);
    expect(screen.getByLabelText("venue")).toHaveValue("Ottawa");
    expect(screen.getByLabelText("current")).toHaveValue("Toronto");
  });
  it("keeps manual entry when permission is denied", () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: (_: unknown, fail: () => void) => fail(),
      },
    });
    render(<AddressAssist messages={getMessages("zh")} />);
    fireEvent.click(screen.getByText("使用当前位置"));
    expect(screen.getByRole("status")).toHaveTextContent("手动");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("only links complete destinations and encodes reserved characters", () => {
    const { rerender } = render(
      <DirectionsLink address={{ city: "Toronto" }} label="Go" />,
    );
    expect(screen.queryByRole("link")).toBeNull();
    rerender(
      <DirectionsLink
        address={{ address_line1: "1 A & B", city: "Toronto" }}
        label="Go"
      />,
    );
    const url = new URL(screen.getByRole("link").getAttribute("href")!);
    expect(url.searchParams.get("destination")).toBe("1 A & B, Toronto");
  });
});
