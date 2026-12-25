import { describe, expect, it } from "vitest";
import {
  coordsForLocality,
  formatDistanceKm,
  googleMapsEmbedUrl,
  googleMapsSearchUrl,
  haversineDistanceKm,
} from "../geo";

describe("discovery geo & Google Maps helpers", () => {
  it("resolves known GTA localities case-insensitively", () => {
    expect(coordsForLocality("North York")).toEqual({
      lat: 43.7615,
      lng: -79.4111,
    });
    expect(coordsForLocality("markham")).toEqual({
      lat: 43.8561,
      lng: -79.337,
    });
    expect(coordsForLocality("Unknown City")).toBeNull();
  });

  it("computes realistic Toronto-to-North York distance in km", () => {
    const downtown = coordsForLocality("Toronto")!;
    const northYork = coordsForLocality("North York")!;
    const km = haversineDistanceKm(downtown, northYork);
    expect(km).toBeGreaterThan(10);
    expect(km).toBeLessThan(15);
    expect(formatDistanceKm(km, "zh")).toContain("公里");
    expect(formatDistanceKm(3.46, "en")).toBe("3.5 km");
  });

  it("builds safe encoded Google Maps search and embed URLs", () => {
    expect(googleMapsSearchUrl("Maple Arts Studio Toronto")).toContain(
      "https://www.google.com/maps/search/?api=1&query=",
    );
    expect(googleMapsEmbedUrl("Toronto ON")).toContain(
      "https://maps.google.com/maps?q=",
    );
  });
});
