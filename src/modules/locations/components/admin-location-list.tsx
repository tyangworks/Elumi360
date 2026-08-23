import type { Messages } from "@/lib/i18n/messages";
import Link from "next/link";
import type { LocationRow } from "../types";
import { changeAdminLocationStatus } from "../actions";

export function AdminLocationList({
  providerId,
  locations,
  error,
  messages,
}: {
  providerId: string;
  locations: readonly LocationRow[];
  error: boolean;
  messages: Messages;
}) {
  return (
    <section
      className="border-border bg-surface rounded-2xl border p-5"
      aria-labelledby="admin-locations-title"
    >
      <h2 id="admin-locations-title" className="text-xl font-semibold">
        {messages.adminProviderLocations}
      </h2>
      {error ? (
        <div className="mt-3 space-y-2" role="alert">
          <p className="text-danger">{messages.providerLocationLoadError}</p>
          <Link className="underline" href={`/admin/providers/${providerId}`}>
            {messages.tryAgain}
          </Link>
        </div>
      ) : locations.length === 0 ? (
        <p className="text-muted mt-3">{messages.providerLocationsEmpty}</p>
      ) : (
        <ul className="mt-3 grid gap-3">
          {locations.map((location) => (
            <li
              className="border-border rounded-md border p-3"
              key={location.id}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{location.name}</h3>
                  <p className="text-muted text-sm">
                    {[location.city, location.region, location.country]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </p>
                  <p className="text-muted text-xs">
                    {messages.adminLocationStatus}: {location.status} ·{" "}
                    {location.id}
                  </p>
                </div>
                <form
                  action={async () => {
                    "use server";
                    await changeAdminLocationStatus(
                      location.id,
                      providerId,
                      location.updated_at,
                      location.status === "active" ? "inactive" : "active",
                    );
                  }}
                >
                  <button className="underline" type="submit">
                    {location.status === "active"
                      ? messages.providerLocationDeactivate
                      : messages.providerLocationActivate}
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
