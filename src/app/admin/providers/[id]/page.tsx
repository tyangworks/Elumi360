import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import {
  getAdminProviderById,
  getAdminProviderMemberships,
} from "@/modules/admin/providers/server";
import {
  ProviderForm,
  ProviderStatusButton,
} from "@/modules/admin/providers/components/provider-form";
import { getAdminLocations } from "@/modules/locations/server";
import { AdminLocationList } from "@/modules/locations/components/admin-location-list";
import { getAdminPrograms } from "@/modules/programs/server";
import { getAdminSessions } from "@/modules/sessions/server";
import { getAdminOccurrences } from "@/modules/occurrences/server";
import { getAdminInventory } from "@/modules/inventory/server";
export default async function AdminProviderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const claims = await getVerifiedAuthClaims();
  if (!claims)
    redirect(
      `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath(`/admin/providers/${(await params).id}`, "/account"))}`,
    );
  if (!(await hasCurrentPlatformRole("admin"))) notFound();
  const { locale, messages } = await getRequestMessages();
  const id = (await params).id;
  const provider = await getAdminProviderById(id);
  if (!provider) notFound();
  const memberships = await getAdminProviderMemberships(id);
  const locations = await getAdminLocations(id);
  const programs = await getAdminPrograms(id);
  const sessions = await getAdminSessions(id);
  const occurrences = await getAdminOccurrences(id);
  const inventory = await getAdminInventory(id);
  return (
    <AppShell authenticated isAdmin locale={locale} messages={messages}>
      <section className="mx-auto w-full max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl font-medium">{messages.adminProviderEdit}</h1>
          <ProviderStatusButton provider={provider} messages={messages} />
        </header>
        <Link
          className="text-accent inline-block font-semibold underline"
          href={`/admin/commissions?provider=${provider.id}`}
        >
          {locale === "zh" ? "机构佣金与体验期" : "Provider commission & trial"}
        </Link>
        <ProviderForm provider={provider} messages={messages} />
        <AdminLocationList
          providerId={id}
          locations={locations.locations}
          error={locations.error}
          messages={messages}
        />
        <section
          className="border-border bg-surface rounded-2xl border p-5"
          aria-labelledby="admin-programs-title"
        >
          <h2 id="admin-programs-title" className="text-xl font-semibold">
            {locale === "zh" ? "项目检查" : "Program inspection"}
          </h2>
          {programs.error ? (
            <p className="text-danger mt-3" role="alert">
              {messages.adminOperationFailed}
            </p>
          ) : programs.programs.length === 0 ? (
            <p className="text-muted mt-3">
              {locale === "zh" ? "暂无项目。" : "No programs."}
            </p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {programs.programs.map((program) => (
                <li
                  className="border-border rounded-md border p-3 text-sm"
                  key={program.id}
                >
                  <span className="font-semibold">
                    {locale === "zh" ? program.title_zh : program.title_en}
                  </span>{" "}
                  · {program.status}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section
          className="border-border bg-surface rounded-2xl border p-5"
          aria-labelledby="admin-inventory-title"
        >
          <h2 id="admin-inventory-title" className="text-xl font-semibold">
            {locale === "zh" ? "名额检查" : "Inventory inspection"}
          </h2>
          {inventory.error ? (
            <p className="text-danger mt-3" role="alert">
              {messages.adminOperationFailed}
            </p>
          ) : inventory.inventory.length === 0 ? (
            <p className="text-muted mt-3">
              {locale === "zh" ? "暂无名额数据。" : "No inventory records."}
            </p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {inventory.inventory.map((item) => (
                <li
                  className="border-border rounded-md border p-3 text-sm"
                  key={item.id}
                >
                  {locale === "zh" ? "总名额" : "Capacity"}: {item.capacity} ·{" "}
                  {locale === "zh" ? "剩余" : "Remaining"}:{" "}
                  {item.capacity -
                    item.held_count -
                    item.reserved_count -
                    item.confirmed_count}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section
          className="border-border bg-surface rounded-2xl border p-5"
          aria-labelledby="admin-occurrences-title"
        >
          <h2 id="admin-occurrences-title" className="text-xl font-semibold">
            {locale === "zh" ? "活动日期检查" : "Occurrence inspection"}
          </h2>
          {occurrences.error ? (
            <p className="text-danger mt-3" role="alert">
              {messages.adminOperationFailed}
            </p>
          ) : occurrences.occurrences.length === 0 ? (
            <p className="text-muted mt-3">
              {locale === "zh" ? "暂无活动日期。" : "No occurrences."}
            </p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {occurrences.occurrences.map((occurrence) => (
                <li
                  className="border-border rounded-md border p-3 text-sm"
                  key={occurrence.id}
                >
                  {new Date(occurrence.starts_at).toLocaleString(locale)} ·{" "}
                  {occurrence.timezone} · {occurrence.status} ·{" "}
                  {occurrence.provenance}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section
          className="border-border bg-surface rounded-2xl border p-5"
          aria-labelledby="admin-sessions-title"
        >
          <h2 id="admin-sessions-title" className="text-xl font-semibold">
            {locale === "zh" ? "场次检查" : "Session inspection"}
          </h2>
          {sessions.error ? (
            <p className="text-danger mt-3" role="alert">
              {messages.adminOperationFailed}
            </p>
          ) : sessions.sessions.length === 0 ? (
            <p className="text-muted mt-3">
              {locale === "zh" ? "暂无场次。" : "No sessions."}
            </p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {sessions.sessions.map((session) => (
                <li
                  className="border-border rounded-md border p-3 text-sm"
                  key={session.id}
                >
                  <span className="font-semibold">
                    {locale === "zh" ? session.title_zh : session.title_en}
                  </span>{" "}
                  · {session.status}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section
          className="border-border bg-surface rounded-2xl border p-5"
          aria-labelledby="provider-memberships-title"
        >
          <h2 id="provider-memberships-title" className="text-xl font-semibold">
            {messages.adminProviderMemberships}
          </h2>
          {memberships.error ? (
            <p className="text-danger" role="alert">
              {messages.adminOperationFailed}
            </p>
          ) : memberships.memberships.length === 0 ? (
            <p className="text-muted">{messages.adminNoMemberships}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {memberships.memberships.map((membership) => (
                <li
                  className="border-border rounded-md border p-3 text-sm"
                  key={`${membership.provider_id}-${membership.profile_id}`}
                >
                  <span className="font-semibold">
                    {membership.display_name ?? membership.profile_id}
                  </span>{" "}
                  · {membership.role} · {membership.status}
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </AppShell>
  );
}
