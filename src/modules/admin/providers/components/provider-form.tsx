"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  changeProviderStatus,
  createProvider,
  updateProvider,
} from "../actions";
import type { AdminProviderActionState } from "../types";

export function ProviderForm({
  provider,
  messages,
}: {
  provider?: { id: string; updated_at: string; [key: string]: unknown };
  messages: Record<string, string>;
}) {
  const router = useRouter();
  const [state, setState] = useState<AdminProviderActionState>({
    status: "idle",
  });
  const submit = async (formData: FormData) => {
    const payload = Object.fromEntries(formData.entries());
    const result = provider
      ? await updateProvider(provider.id, payload, provider.updated_at)
      : await createProvider(payload);
    setState(result);
    if (result.status === "success" && !provider) router.push("/admin");
  };
  const value = (key: string) =>
    typeof provider?.[key] === "string" ? String(provider[key]) : "";
  return (
    <form
      action={submit}
      className="border-border bg-surface grid gap-4 rounded-2xl border p-5 sm:grid-cols-2"
    >
      <label className="grid gap-1 text-sm">
        Slug
        <input
          required
          name="slug"
          defaultValue={value("slug")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Name
        <input
          required
          name="name"
          defaultValue={value("name")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Alternate name
        <input
          name="alternate_name"
          defaultValue={value("alternate_name")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Simplified Chinese name
        <input
          name="name_zh"
          defaultValue={value("name_zh")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Category
        <input
          name="category"
          defaultValue={value("category")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Locality
        <input
          name="locality"
          defaultValue={value("locality")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Chinese category
        <input
          name="category_zh"
          defaultValue={value("category_zh")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Region
        <input
          name="region"
          defaultValue={value("region")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Description
        <textarea
          name="description"
          defaultValue={value("description")}
          className="border-border min-h-24 rounded-md border px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Simplified Chinese description
        <textarea
          name="description_zh"
          defaultValue={value("description_zh")}
          className="border-border min-h-24 rounded-md border px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Website
        <input
          name="website_url"
          type="url"
          defaultValue={value("website_url")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Public email
        <input
          name="public_email"
          type="email"
          defaultValue={value("public_email")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Service area
        <input
          name="service_area"
          defaultValue={value("service_area")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Public phone
        <input
          name="public_phone"
          defaultValue={value("public_phone")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Public address
        <input
          name="public_address"
          defaultValue={value("public_address")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Activity types (comma separated)
        <input
          name="activity_types"
          defaultValue={
            Array.isArray(provider?.activity_types)
              ? provider.activity_types.join(", ")
              : ""
          }
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Minimum audience age
        <input
          name="audience_age_min"
          type="number"
          min="0"
          max="125"
          defaultValue={
            typeof provider?.audience_age_min === "number"
              ? provider.audience_age_min
              : ""
          }
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Maximum audience age
        <input
          name="audience_age_max"
          type="number"
          min="0"
          max="125"
          defaultValue={
            typeof provider?.audience_age_max === "number"
              ? provider.audience_age_max
              : ""
          }
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Social links JSON (allowlisted keys)
        <input
          name="social_links"
          defaultValue={
            provider?.social_links && typeof provider.social_links === "object"
              ? JSON.stringify(provider.social_links)
              : ""
          }
          placeholder='{"instagram":"https://example.com"}'
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Logo URL
        <input
          name="logo_url"
          type="url"
          defaultValue={value("logo_url")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Cover image URL
        <input
          name="cover_image_url"
          type="url"
          defaultValue={value("cover_image_url")}
          className="border-border min-h-10 rounded-md border px-3"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button
          className="bg-accent min-h-10 rounded-md px-4 font-semibold text-white"
          type="submit"
        >
          {provider ? messages.adminProviderSave : messages.adminProviderCreate}
        </button>
        {state.status === "conflict" ? (
          <p role="alert">{messages.adminProviderConflict}</p>
        ) : state.status === "error" ? (
          <p role="alert">{messages.adminOperationFailed}</p>
        ) : null}
      </div>
    </form>
  );
}

export function ProviderStatusButton({
  provider,
  messages,
}: {
  provider: { id: string; status: "active" | "inactive"; updated_at: string };
  messages: Record<string, string>;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<AdminProviderActionState>({
    status: "idle",
  });
  return (
    <>
      <button
        className="border-border rounded-md border px-3 py-2 text-sm"
        type="button"
        onClick={async () => {
          if (!confirming) {
            setConfirming(true);
            return;
          }
          setPending(true);
          const result = await changeProviderStatus(
            provider.id,
            provider.status === "active" ? "inactive" : "active",
            provider.updated_at,
          );
          setState(result);
          setPending(false);
          setConfirming(false);
          if (result.status === "success") router.refresh();
        }}
        disabled={pending}
      >
        {provider.status === "active"
          ? messages.adminProviderDeactivate
          : messages.adminProviderActivate}
        {state.status === "conflict"
          ? ` — ${messages.adminProviderConflict}`
          : ""}
      </button>
      {confirming ? (
        <p className="text-muted mt-2 max-w-sm text-sm" role="alert">
          {messages.adminProviderLifecycleImpact}
        </p>
      ) : null}
    </>
  );
}
