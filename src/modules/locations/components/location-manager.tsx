"use client";

import {
  AddressAssist,
  addressTokens,
} from "@/components/shared/address-assist";
import { DirectionsLink } from "@/components/shared/directions-link";
import { useState, useTransition } from "react";
import Link from "next/link";
import type { Messages } from "@/lib/i18n/messages";
import type { LocationRow } from "../types";
import {
  changeLocationStatus,
  createLocation,
  updateLocation,
} from "../actions";

type Props = {
  providerId: string;
  locations: readonly LocationRow[];
  error: boolean;
  messages: Messages;
};

function LocationFields({
  location,
  messages,
}: {
  location?: LocationRow;
  messages: Messages;
}) {
  const fields = [
    ["address_line1", messages.providerLocationAddressLine1],
    ["address_line2", messages.providerLocationAddressLine2],
    ["city", messages.providerLocationCity],
    ["region", messages.providerLocationRegion],
    ["postal_code", messages.providerLocationPostalCode],
    ["country", messages.providerLocationCountry],
  ] as const;
  return (
    <>
      <label className="grid gap-1 text-sm">
        <span>{messages.providerLocationName}</span>
        <input
          required
          maxLength={200}
          name="name"
          defaultValue={location?.name ?? ""}
          className="border-border rounded-md border p-2"
        />
      </label>
      <p className="text-muted text-xs">{messages.providerLocationNameHelp}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <AddressAssist messages={messages} />
        {fields.map(([key, label]) => (
          <label key={key} className="grid gap-1 text-sm">
            <span>{label}</span>
            <input
              maxLength={120}
              autoComplete={addressTokens[key]}
              name={key}
              defaultValue={location?.[key] ?? ""}
              className="border-border rounded-md border p-2"
            />
          </label>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="is_default"
          defaultChecked={location?.is_default ?? false}
        />
        {messages.providerLocationMakeDefault}
      </label>
      <input
        type="hidden"
        name="sort_order"
        value={location?.sort_order ?? 0}
      />
    </>
  );
}

export function LocationManager({
  providerId,
  locations,
  error,
  messages,
}: Props) {
  const [filter, setFilter] = useState("");
  const visible = locations.filter((l) =>
    [l.name, l.address_line1, l.city, l.region, l.postal_code]
      .join(" ")
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  );
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const submit = (data: FormData, location?: LocationRow) => {
    setFeedback(null);
    startTransition(async () => {
      const result = location
        ? await updateLocation(
            location.id,
            providerId,
            location.updated_at,
            data,
          )
        : await createLocation(providerId, data);
      setFeedback(
        result.status === "success"
          ? messages.providerLocationSaved
          : result.status === "conflict"
            ? messages.providerLocationConflict
            : messages.providerLocationSaveError,
      );
      if (result.status === "success") setEditing(null);
    });
  };
  return (
    <section
      className="border-border bg-surface rounded-2xl border p-5"
      aria-labelledby="provider-locations-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="provider-locations-title" className="text-xl font-semibold">
            {messages.providerLocationManage}
          </h2>
          <p className="text-muted mt-1 text-sm">
            {messages.providerLocations}
          </p>
        </div>
        <button
          type="button"
          className="border-border rounded-md border px-3 py-2 text-sm"
          onClick={() => setEditing("new")}
        >
          {messages.providerLocationCreate}
        </button>
      </div>
      {error ? (
        <div className="mt-4 space-y-2" role="alert">
          <p className="text-danger">{messages.providerLocationLoadError}</p>
          <Link className="underline" href={`/provider/${providerId}`}>
            {messages.tryAgain}
          </Link>
        </div>
      ) : null}
      {locations.length > 1 ? (
        <label className="mt-3 grid gap-1 text-sm">
          {messages.addressLocale === "zh"
            ? "查找校区、城市或邮编"
            : messages.addressLocale === "fr"
              ? "Lieu, ville ou code postal"
              : "Find campus, city or postal code"}
          <input
            className="min-h-10 rounded border px-2"
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <span>
            {visible.length} / {locations.length}
          </span>
        </label>
      ) : null}
      {feedback ? (
        <p className="text-danger mt-3" role="status">
          {feedback}
        </p>
      ) : null}
      {editing === "new" ? (
        <form
          className="border-border mt-4 grid gap-3 rounded-md border p-4"
          action={(form) => submit(form)}
        >
          <LocationFields messages={messages} />
          <button
            disabled={pending}
            className="bg-accent text-on-accent rounded-md px-3 py-2"
            type="submit"
          >
            {messages.providerLocationSave}
          </button>
        </form>
      ) : null}
      {!error && locations.length === 0 ? (
        <p className="text-muted mt-4">{messages.providerLocationsEmpty}</p>
      ) : !error ? (
        <ul className="mt-4 grid gap-3">
          {visible.map((location) => (
            <li
              key={location.id}
              className="border-border rounded-md border p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{location.name}</h3>
                  <p className="text-muted text-sm">
                    {[
                      location.address_line1,
                      location.address_line2,
                      location.city,
                      location.region,
                      location.postal_code,
                      location.country,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <DirectionsLink
                    label={messages.mapDirections}
                    address={location}
                  />
                  <p className="text-muted mt-1 text-xs">
                    {messages.providerLocationStatus}: {location.status}
                    {location.is_default
                      ? ` · ${messages.providerLocationDefault}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="underline"
                    onClick={() =>
                      setEditing(editing === location.id ? null : location.id)
                    }
                  >
                    {messages.providerLocationEdit}
                  </button>
                  <button
                    type="button"
                    className="underline"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await changeLocationStatus(
                          location.id,
                          providerId,
                          location.updated_at,
                          location.status === "active" ? "inactive" : "active",
                        );
                        setFeedback(
                          result.status === "success"
                            ? messages.providerLocationSaved
                            : messages.providerLocationSaveError,
                        );
                      })
                    }
                  >
                    {location.status === "active"
                      ? messages.providerLocationDeactivate
                      : messages.providerLocationActivate}
                  </button>
                </div>
              </div>
              {editing === location.id ? (
                <form
                  className="border-border mt-4 grid gap-3 border-t pt-4"
                  action={(form) => submit(form, location)}
                >
                  <LocationFields location={location} messages={messages} />
                  <button
                    disabled={pending}
                    className="bg-accent text-on-accent rounded-md px-3 py-2"
                    type="submit"
                  >
                    {messages.providerLocationSave}
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
