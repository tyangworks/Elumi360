"use client";
import {
  AddressAssist,
  addressTokens,
} from "@/components/shared/address-assist";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ManagedProvider } from "./portal";
import {
  createManagedProvider,
  updateManagedProvider,
  updateManagedProviderTaxonomy,
} from "./portal-actions";
import type { ProviderTaxonomyOptions } from "./portal-server";
import type { Messages } from "@/lib/i18n/messages";

function resultMessage(status: string, messages: Messages) {
  if (status === "conflict") return messages.providerPortalConflict;
  if (status === "invalid") return messages.providerInvalidProfile;
  if (status === "taxonomy_error") return messages.providerTaxonomySaveError;
  return messages.providerPortalSaveError;
}

export function ProviderPortalForm({
  provider,
  campuses = [],
  messages,
  taxonomy,
}: {
  provider?: ManagedProvider;
  campuses?: readonly {
    name: string;
    id: string;
    city: string | null;
    region: string | null;
    is_default: boolean;
  }[];
  messages: Messages;
  taxonomy?: ProviderTaxonomyOptions;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string>("");
  const [pending, startTransition] = useTransition();
  const [created, setCreated] = useState("");
  if (created)
    return (
      <div className="dashboard-card space-y-3 p-5">
        <p role="alert">{messages.providerTaxonomySaveError}</p>
        <Link
          className="text-accent underline"
          href={"/provider/" + created + "/profile"}
        >
          {messages.providerNavProfile} →
        </Link>
      </div>
    );
  const value = (key: keyof ManagedProvider) =>
    provider?.[key] == null ? "" : String(provider[key]);
  return (
    <form
      className="border-border bg-surface grid gap-4 rounded-2xl border p-5 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const formData = new FormData(event.currentTarget);
        if (
          !provider &&
          !String(formData.get("initial_location_name") ?? "").trim() &&
          Array.from(formData.entries()).some(
            ([k, v]) => k.startsWith("initial_location_") && String(v).trim(),
          )
        ) {
          const field = event.currentTarget.querySelector<HTMLInputElement>(
            "[name=initial_location_name]",
          );
          if (field) {
            field.setCustomValidity(messages.providerLocationName);
            field.reportValidity();
            field.focus();
          }
          return;
        }
        setStatus("");
        startTransition(async () => {
          try {
            const result = provider
              ? await updateManagedProvider(
                  provider.id,
                  provider.updated_at,
                  formData,
                )
              : await createManagedProvider(formData);
            setStatus(result.status);
            if (result.status === "taxonomy_error") setCreated(result.id);
            if (result.status === "success")
              router.push(
                "/provider/" + ("id" in result ? result.id : provider?.id),
              );
          } catch {
            setStatus("error");
          }
        });
      }}
    >
      {provider ? (
        <label className="grid gap-1 text-sm">
          {messages.providerPortalSlug}
          <input
            readOnly
            defaultValue={value("slug")}
            className="border-border bg-surface-muted min-h-10 rounded-md border px-3"
          />
          <span className="text-muted text-xs">
            {messages.providerPortalSlugManaged}
          </span>
        </label>
      ) : null}
      <label className="grid gap-1 text-sm">
        {messages.providerPortalName}
        <input
          required
          name="name"
          autoComplete="organization"
          defaultValue={value("name")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerPortalNameZh}
        <input
          name="name_zh"
          defaultValue={value("name_zh")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerPortalCategory}
        {taxonomy?.categories.length ? (
          <select
            name="category"
            defaultValue={value("category")}
            className="border-border min-h-10 rounded-md border px-3"
          >
            <option value="">{messages.providerCategoryPlaceholder}</option>
            {provider?.category &&
            !taxonomy.categories.some(
              (item) => item.name_en === provider.category,
            ) ? (
              <option value={provider.category}>{provider.category}</option>
            ) : null}
            {taxonomy.categories.map((item) => (
              <option key={item.id} value={item.name_en}>
                {item.name_en} / {item.name_zh}
              </option>
            ))}
          </select>
        ) : (
          <input
            name="category"
            defaultValue={value("category")}
            className="border-border min-h-10 rounded-md border px-3"
          />
        )}
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerPortalCategory} (简体中文)
        <input
          className="border-border min-h-10 rounded-md border px-3"
          name="category_zh"
          defaultValue={value("category_zh")}
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        {messages.providerDescription}
        <textarea
          name="description"
          defaultValue={value("description")}
          className="border-border min-h-24 rounded-md border px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        {messages.providerPortalDescriptionZh}
        <textarea
          name="description_zh"
          defaultValue={value("description_zh")}
          className="border-border min-h-24 rounded-md border px-3 py-2"
        />
      </label>
      {!provider ? (
        <button
          type="button"
          className="text-accent text-left text-sm underline sm:col-span-2"
          onClick={(e) => {
            const fields = e.currentTarget.form?.elements;
            for (const [src, dst] of [
              ["initial_location_city", "locality"],
              ["initial_location_region", "region"],
              ["name", "initial_location_name"],
              ["locality", "initial_location_city"],
              ["region", "initial_location_region"],
            ]) {
              const input = fields?.namedItem(src),
                output = fields?.namedItem(dst);
              if (
                input instanceof HTMLInputElement &&
                output instanceof HTMLInputElement &&
                !output.value.trim() &&
                input.value.trim()
              ) {
                output.value = input.value.trim();
                output.dispatchEvent(new Event("input", { bubbles: true }));
              }
            }
          }}
        >
          {messages.addressLocale === "zh"
            ? "用机构与首个校区资料互补空白名称和地区"
            : messages.addressLocale === "fr"
              ? "Compléter les champs vides depuis le premier lieu"
              : "Fill missing campus name and sync empty city and region fields"}
        </button>
      ) : null}
      {provider && campuses.length ? (
        <div className="grid gap-2 sm:col-span-2">
          <label className="grid gap-1 text-sm">
            {messages.addressLocale === "zh"
              ? "选择校区补全机构资料"
              : messages.addressLocale === "fr"
                ? "Compléter depuis un lieu"
                : "Use a campus to complete the profile"}
            <select
              className="border-border bg-surface min-h-10 rounded border p-2"
              name="campus_source"
              defaultValue={
                campuses.find((c) => c.is_default)?.id ?? campuses[0].id
              }
            >
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.city}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="text-accent text-left text-sm underline"
            onClick={(e) => {
              const fields = e.currentTarget.form?.elements;
              const source = fields?.namedItem("campus_source");
              const chosen = campuses.find(
                (c) =>
                  source instanceof HTMLSelectElement && source.value === c.id,
              );
              for (const [key, val] of [
                ["locality", chosen?.city],
                ["region", chosen?.region],
              ] as const) {
                const output = fields?.namedItem(key);
                if (
                  output instanceof HTMLInputElement &&
                  val &&
                  !output.value.trim()
                )
                  output.value = val;
              }
            }}
          >
            {messages.addressLocale === "zh"
              ? "仅补全空白城市和省份"
              : messages.addressLocale === "fr"
                ? "Compléter les champs vides"
                : "Fill empty city and region"}
          </button>
        </div>
      ) : null}
      <AddressAssist messages={messages} locality />
      <label className="grid gap-1 text-sm">
        {messages.providerLocality}
        <input
          autoComplete="section-org address-level2"
          name="locality"
          defaultValue={value("locality")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerRegion}
        <input
          autoComplete="section-org address-level1"
          name="region"
          defaultValue={value("region")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerServiceAreaLabel}
        <input
          name="service_area"
          defaultValue={value("service_area")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerWebsite}
        <input
          type="url"
          name="website_url"
          autoComplete="url"
          onBlur={(e) => {
            const v = e.target.value.trim();
            if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(v))
              e.target.value = "https://" + v;
          }}
          defaultValue={value("website_url")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerEmail}
        <input
          type="email"
          autoComplete="work email"
          name="public_email"
          defaultValue={value("public_email")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerPhone}
        <input
          autoComplete="work tel"
          name="public_phone"
          defaultValue={value("public_phone")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      {!provider ? (
        <label className="grid gap-1 text-sm sm:col-span-2">
          {messages.providerActivitiesLabel}
          {taxonomy?.categories.length ? (
            <select
              multiple
              name="activity_category_ids"

              className="border-border min-h-24 rounded-md border px-3 py-2"
            >
              {taxonomy.categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name_en} / {item.name_zh}
                </option>
              ))}
            </select>
          ) : (
            <input
              name="activity_types"

              className="border-border min-h-10 rounded-md border px-3"
            />
          )}
        </label>
      ) : null}
      <label className="grid gap-1 text-sm">
        {messages.providerMinAge}
        <input
          type="number"
          min="0"
          max="125"
          name="audience_age_min"
          defaultValue={value("audience_age_min")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerMaxAge}
        <input
          type="number"
          min="0"
          max="125"
          name="audience_age_max"
          defaultValue={value("audience_age_max")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        {messages.providerSocialLinks}
        <input
          name="social_links"
          defaultValue={
            provider?.social_links ? JSON.stringify(provider.social_links) : ""
          }
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerLogo}
        <input
          type="url"
          name="logo_url"
          defaultValue={value("logo_url")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerCover}
        <input
          type="url"
          name="cover_image_url"
          defaultValue={value("cover_image_url")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      {!provider ? (
        <>
          {taxonomy ? (
            <fieldset className="border-border grid gap-4 rounded-xl border p-4 sm:col-span-2 sm:grid-cols-2">
              <legend className="px-1 text-sm font-semibold">
                {messages.providerType}
              </legend>
              <label className="grid gap-1 text-sm">
                {messages.providerType}
                <select
                  multiple
                  name="provider_type_ids"
                  className="border-border min-h-24 rounded-md border px-3 py-2"
                >
                  {taxonomy.providerTypes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name_en} / {item.name_zh}
                    </option>
                  ))}
                </select>
              </label>
            </fieldset>
          ) : null}
          <fieldset
            onInput={(e) =>
              e.currentTarget
                .querySelector<HTMLInputElement>("[name=initial_location_name]")
                ?.setCustomValidity("")
            }
            className="border-border grid gap-4 rounded-xl border p-4 sm:col-span-2 sm:grid-cols-2"
          >
            <legend className="px-1 text-sm font-semibold">
              {messages.providerInitialLocation}
            </legend>
            <label className="grid gap-1 text-sm sm:col-span-2">
              {messages.providerLocationName}
              <input
                name="initial_location_name"
                maxLength={200}
                onInput={(e) => e.currentTarget.setCustomValidity("")}
                className="border-border min-h-10 rounded-md border px-3"
              />
            </label>
            <button
              type="button"
              className="text-accent min-h-10 text-left text-sm underline sm:col-span-2"
              onClick={(e) => {
                const form = e.currentTarget.form;
                for (const [source, target] of [
                  ["locality", "city"],
                  ["region", "region"],
                ]) {
                  const from = form?.elements.namedItem(source);
                  const to = form?.elements.namedItem(
                    "initial_location_" + target,
                  );
                  if (
                    from instanceof HTMLInputElement &&
                    to instanceof HTMLInputElement &&
                    !to.value.trim()
                  )
                    to.value = from.value;
                }
              }}
            >
              {messages.addressLocale === "zh"
                ? "从机构资料补全空白城市和省份"
                : messages.addressLocale === "fr"
                  ? "Compléter la ville et la région depuis la fiche"
                  : "Fill missing city and region from organization"}
            </button>
            <AddressAssist messages={messages} prefix="initial_location_" />
            <label className="grid gap-1 text-sm sm:col-span-2">
              {messages.providerLocationAddressLine1}
              <input
                autoComplete={"section-site " + addressTokens.address_line1}
                name="initial_location_address_line1"
                className="border-border min-h-10 rounded-md border px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              {messages.providerLocationCity}
              <input
                autoComplete={"section-site " + addressTokens.city}
                name="initial_location_city"
                className="border-border min-h-10 rounded-md border px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              {messages.providerLocationRegion}
              <input
                autoComplete={"section-site " + addressTokens.region}
                name="initial_location_region"
                className="border-border min-h-10 rounded-md border px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              {messages.providerLocationPostalCode}
              <input
                autoComplete={"section-site " + addressTokens.postal_code}
                name="initial_location_postal_code"
                className="border-border min-h-10 rounded-md border px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              {messages.providerLocationCountry}
              <input
                autoComplete={"section-site " + addressTokens.country}
                name="initial_location_country"
                className="border-border min-h-10 rounded-md border px-3"
              />
            </label>
          </fieldset>
        </>
      ) : null}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button
          className="bg-accent min-h-10 rounded-md px-4 font-semibold text-white"
          type="submit"
          disabled={pending}
        >
          {pending ? messages.providerSaving : messages.providerPortalSave}
        </button>
        {status && status !== "success" ? (
          <p role="alert" className="text-danger">
            {status === "conflict"
              ? messages.providerPortalConflict
              : resultMessage(status, messages)}
          </p>
        ) : null}
      </div>
    </form>
  );
}

export function ProviderTaxonomyForm({
  providerId,
  taxonomy,
  messages,
}: {
  providerId: string;
  taxonomy: {
    options: ProviderTaxonomyOptions;
    assigned: {
      providerTypeIds: readonly string[];
      categoryIds: readonly string[];
    };
  };
  messages: Messages;
}) {
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <form
      className="border-border bg-surface grid gap-4 rounded-2xl border p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const formData = new FormData(event.currentTarget);
        setStatus("");
        startTransition(async () => {
          try {
            const result = await updateManagedProviderTaxonomy(formData);
            setStatus(result.status);
            if (result.status === "success") router.refresh();
          } catch {
            setStatus("error");
          }
        });
      }}
    >
      <input type="hidden" name="provider_id" value={providerId} />
      <h2 className="text-xl font-semibold">
        {messages.providerType} &amp; {messages.providerActivityCategory}
      </h2>
      <label className="grid gap-1 text-sm">
        {messages.providerType}
        <select
          multiple
          name="provider_type_ids"
          defaultValue={[...taxonomy.assigned.providerTypeIds]}
          className="border-border min-h-24 rounded-md border px-3 py-2"
        >
          {taxonomy.options.providerTypes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name_en} / {item.name_zh}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        {messages.providerActivityCategory}
        <select
          multiple
          name="activity_category_ids"
          defaultValue={[...taxonomy.assigned.categoryIds]}
          className="border-border min-h-24 rounded-md border px-3 py-2"
        >
          {taxonomy.options.categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name_en} / {item.name_zh}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-3">
        <button
          disabled={pending}
          className="bg-accent min-h-10 rounded-md px-4 font-semibold text-white"
          type="submit"
        >
          {pending
            ? messages.providerTaxonomySaving
            : messages.providerPortalSave}
        </button>
        {status === "success" ? (
          <p role="status">{messages.providerActivityCategory} ✓</p>
        ) : null}
        {status && status !== "success" ? (
          <p role="alert" className="text-danger">
            {status === "forbidden"
              ? messages.adminAuthorizationRequired
              : messages.providerRetry}
          </p>
        ) : null}
      </div>
    </form>
  );
}
