"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  coordsForLocality,
  formatDistanceKm,
  googleMapsEmbedUrl,
  googleMapsSearchUrl,
  haversineDistanceKm,
  TORONTO_DEFAULT_COORDS,
  type Coordinates,
} from "../geo";
import type { DiscoveryCard } from "../types";

export function DiscoverNearbyMapView({
  cards,
  locale,
  exploreLabel,
}: {
  cards: readonly DiscoveryCard[];
  locale: string;
  exploreLabel: string;
}) {
  const isZh = locale === "zh";
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(0); // 0 = all
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    cards[0]?.id ?? null,
  );

  function requestNearby() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setUserCoords(TORONTO_DEFAULT_COORDS);
      setGeoStatus(
        isZh
          ? "当前浏览器不支持定位，已默认按多伦多市中心排序。"
          : "Geolocation unavailable; sorted from Downtown Toronto.",
      );
      return;
    }
    setGeoStatus(isZh ? "正在获取您的位置..." : "Detecting your location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGeoStatus(
          isZh ? "已按距您最近距离排序。" : "Sorted by nearest to you.",
        );
      },
      () => {
        setUserCoords(TORONTO_DEFAULT_COORDS);
        setGeoStatus(
          isZh
            ? "未获得定位权限，已默认按多伦多市中心排序。"
            : "Location permission declined; sorted from Downtown Toronto.",
        );
      },
      { enableHighAccuracy: false, timeout: 6000 },
    );
  }

  const enriched = useMemo(() => {
    const withDist = cards.map((card) => {
      const coords = coordsForLocality(card.locality);
      const distanceKm =
        userCoords && coords ? haversineDistanceKm(userCoords, coords) : null;
      return { card, coords, distanceKm };
    });
    const filtered =
      userCoords && radiusKm > 0
        ? withDist.filter(
            (item) => item.distanceKm !== null && item.distanceKm <= radiusKm,
          )
        : withDist;
    if (userCoords) {
      return [...filtered].sort(
        (a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999),
      );
    }
    return filtered;
  }, [cards, userCoords, radiusKm]);

  const activeItem =
    enriched.find((item) => item.card.id === selectedId) ?? enriched[0] ?? null;

  const mapQuery = activeItem
    ? `${isZh ? (activeItem.card.titleZh ?? activeItem.card.titleEn) : activeItem.card.titleEn} ${activeItem.card.locality ?? "Toronto"} Ontario Canada`
    : "Toronto Ontario Canada kids activities";

  return (
    <div className="space-y-4">
      {/* Toolbar: Nearby GPS + Radius + Grid/Map toggle */}
      <div className="dashboard-card flex flex-wrap items-center justify-between gap-3 p-3 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={requestNearby}
            className="bg-accent-soft text-accent hover:bg-accent inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold hover:text-white sm:text-sm"
          >
            <span aria-hidden="true">📍</span>
            <span>{isZh ? "查找附近机构" : "Find Nearby"}</span>
          </button>
          {userCoords ? (
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              aria-label={isZh ? "距离范围" : "Distance radius"}
              className="border-border bg-surface min-h-9 rounded-lg border px-2.5 text-xs font-medium"
            >
              <option value={0}>{isZh ? "不限距离" : "Any distance"}</option>
              <option value={5}>{isZh ? "5 公里内" : "Within 5 km"}</option>
              <option value={10}>{isZh ? "10 公里内" : "Within 10 km"}</option>
              <option value={25}>{isZh ? "25 公里内" : "Within 25 km"}</option>
            </select>
          ) : null}
          {geoStatus ? (
            <span className="text-muted text-xs" role="status">
              {geoStatus}
            </span>
          ) : null}
        </div>

        <div
          className="border-border bg-background inline-flex rounded-lg border p-0.5"
          role="group"
          aria-label={isZh ? "视图切换" : "View mode"}
        >
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-pressed={viewMode === "grid"}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              viewMode === "grid"
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted hover:text-foreground"
            }`}
          >
            {isZh ? "列表" : "List"}
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            aria-pressed={viewMode === "map"}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              viewMode === "map"
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted hover:text-foreground"
            }`}
          >
            {isZh ? "地图" : "Map"}
          </button>
        </div>
      </div>

      {enriched.length === 0 ? (
        <p className="dashboard-card text-muted p-6 text-sm">
          {isZh
            ? "当前距离范围内暂无机构，请扩大搜索半径。"
            : "No providers within this radius. Try expanding the distance."}
        </p>
      ) : viewMode === "map" ? (
        /* Split Dashboard Map View (Desktop split, Mobile stacked) */
        <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
          <ul className="max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
            {enriched.map(({ card, distanceKm }) => {
              const selected = activeItem?.card.id === card.id;
              return (
                <li key={card.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(card.id)}
                    className={`w-full rounded-xl border p-4 text-left ${
                      selected
                        ? "border-accent bg-accent-soft/60 shadow-sm"
                        : "border-border bg-surface hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-foreground font-bold">
                        {isZh ? (card.titleZh ?? card.titleEn) : card.titleEn}
                      </p>
                      {distanceKm !== null ? (
                        <span className="status-pill status-pill-success shrink-0">
                          {formatDistanceKm(distanceKm, locale)}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-muted mt-1 text-xs">
                      {isZh
                        ? (card.categoryZh ?? "")
                        : (card.categoryEn ?? "")}
                      {card.locality ? ` · ${card.locality}` : ""}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="dashboard-card flex flex-col overflow-hidden">
            <iframe
              title={isZh ? "Google 地图视图" : "Google Maps view"}
              src={googleMapsEmbedUrl(mapQuery)}
              className="min-h-[360px] w-full flex-1 border-0 lg:min-h-[440px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            {activeItem ? (
              <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t p-4 text-sm">
                <div>
                  <p className="font-bold">
                    {isZh
                      ? (activeItem.card.titleZh ?? activeItem.card.titleEn)
                      : activeItem.card.titleEn}
                  </p>
                  <p className="text-muted text-xs">
                    {activeItem.card.locality ?? "Toronto, ON"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={googleMapsSearchUrl(mapQuery)}
                    target="_blank"
                    rel="noreferrer"
                    className="border-border hover:bg-surface-muted inline-flex min-h-9 items-center rounded-lg border px-3 text-xs font-semibold"
                  >
                    {isZh ? "在 Google 地图导航 ↗" : "Directions in Google Maps ↗"}
                  </a>
                  <Link
                    href={activeItem.card.href}
                    className="bg-accent hover:bg-accent-strong inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold text-white"
                  >
                    {exploreLabel} →
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        /* Grid Card View with Distance + Map Link */
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {enriched.map(({ card, distanceKm }) => (
            <div
              key={card.id}
              className="dashboard-card-hover flex h-full flex-col p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="status-pill status-pill-neutral">
                  {isZh
                    ? (card.categoryZh ?? "")
                    : (card.categoryEn ?? "")}
                </span>
                <div className="flex items-center gap-1.5">
                  {distanceKm !== null ? (
                    <span className="status-pill status-pill-success">
                      {formatDistanceKm(distanceKm, locale)}
                    </span>
                  ) : card.locality ? (
                    <span className="text-muted text-xs">{card.locality}</span>
                  ) : null}
                </div>
              </div>
              <Link href={card.href} className="mt-3 block">
                <h3 className="text-foreground hover:text-accent text-lg font-bold">
                  {isZh ? (card.titleZh ?? card.titleEn) : card.titleEn}
                </h3>
              </Link>
              {(
                isZh
                  ? (card.descriptionZh ?? card.descriptionEn)
                  : card.descriptionEn
              ) ? (
                <p className="text-muted mt-2 line-clamp-2 text-sm leading-6">
                  {isZh
                    ? (card.descriptionZh ?? card.descriptionEn)
                    : card.descriptionEn}
                </p>
              ) : null}
              <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs font-semibold">
                <Link href={card.href} className="text-accent hover:underline">
                  {exploreLabel} →
                </Link>
                <a
                  href={googleMapsSearchUrl(
                    `${card.titleEn} ${card.locality ?? "Toronto"} Ontario`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted hover:text-foreground"
                >
                  📍 {isZh ? "地图" : "Map"} ↗
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
