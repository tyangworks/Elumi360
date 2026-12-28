"use client";
import { useState } from "react";
import type { Messages } from "@/lib/i18n/messages";

export const addressTokens = {
  address_line1: "address-line1",
  address_line2: "address-line2",
  city: "address-level2",
  region: "address-level1",
  postal_code: "postal-code",
  country: "country-name",
} as const;
export function AddressAssist({
  messages,
  prefix = "",
  locality = false,
}: {
  messages: Messages;
  prefix?: string;
  locality?: boolean;
}) {
  const t = (en: string, zh: string, fr: string) =>
    messages.addressLocale === "zh"
      ? zh
      : messages.addressLocale === "fr"
        ? fr
        : en;
  const [pending, busy] = useState(false);
  const [note, notify] = useState("");
  const [suggestion, set] = useState<Record<string, string>>({});
  const fail = () => {
    busy(false);
    notify(
      t(
        "Location unavailable. Enter the address manually.",
        "定位不可用，请手动填写地址。",
        "Localisation indisponible. Saisissez votre adresse.",
      ),
    );
  };
  function locate() {
    set({});
    notify("");
    busy(true);
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const url = new URL(
            "https://api.bigdatacloud.net/data/reverse-geocode-client",
          );
          url.searchParams.set("latitude", String(coords.latitude));
          url.searchParams.set("longitude", String(coords.longitude));
          url.searchParams.set("localityLanguage", "en");
          const res = await fetch(url, {
            referrerPolicy: "no-referrer",
            credentials: "omit",
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
          });
          if (!res.ok) return fail();
          const data = await res.json();
          const city = data.city || data.locality;
          if (typeof city !== "string" || !city.trim()) return fail();
          const found: Record<string, string> = {
            [locality ? "locality" : "city"]: city,
            region: data.principalSubdivision,
          };
          if (!locality) {
            found.country = data.countryName;
            found.postal_code = data.postcode;
          }
          set(
            Object.fromEntries(
              Object.entries(found).filter(
                ([key, val]) =>
                  typeof val === "string" &&
                  val.trim() &&
                  val.length <= (key === "postal_code" ? 20 : 80),
              ),
            ),
          );
          busy(false);
        } catch {
          fail();
        }
      },
      fail,
      { timeout: 10000 },
    );
  }
  return (
    <div className="bg-surface-muted space-y-2 rounded-xl p-3 text-sm sm:col-span-2">
      <p className="text-muted text-xs">
        {t(
          "Using location shares your coordinates and IP with BigDataCloud for a city suggestion. Enter street and unit separately.",
          "点击定位将向 BigDataCloud 发送当前位置坐标和 IP，用于建议城市和地区。街道及门牌请另填。",
          "La localisation transmet vos coordonnées et IP à BigDataCloud pour suggérer une ville. Ajoutez la rue et le numéro.",
        )}
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={locate}
        className="text-accent min-h-10 font-semibold"
      >
        {pending
          ? "…"
          : t("Use current location", "使用当前位置", "Utiliser ma position")}
      </button>
      {Object.keys(suggestion).length > 0 ? (
        <div className="space-y-2">
          <p role="status">{Object.values(suggestion).join(", ")}</p>
          <button
            className="text-accent min-h-10 underline"
            type="button"
            onClick={(e) => {
              const form = e.currentTarget.form;
              for (const [key, value] of Object.entries(suggestion)) {
                const field = form?.elements.namedItem(prefix + key);
                if (field instanceof HTMLInputElement) {
                  field.value = value;
                  field.dispatchEvent(new Event("input", { bubbles: true }));
                }
              }
              set({});
              notify(
                t(
                  "Check the fields before saving.",
                  "已填入，请核对后保存。",
                  "Vérifiez avant de sauvegarder.",
                ),
              );
            }}
          >
            {t(
              "Apply suggested values",
              "使用建议值替换对应字段",
              "Appliquer les valeurs proposées",
            )}
          </button>
        </div>
      ) : null}
      {note ? <p role="status">{note}</p> : null}
    </div>
  );
}
