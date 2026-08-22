"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  createAliasAction,
  createCategoryAction,
  createProviderTypeAction,
  deprecateTaxonomyAction,
  assignProviderTaxonomyAction,
} from "@/modules/taxonomy/actions";

type Messages = Record<string, string>;

function Feedback({
  result,
  messages,
}: {
  result: string | null;
  messages: Messages;
}) {
  if (!result) return null;
  const key = `adminTaxonomyAction${result[0].toUpperCase()}${result.slice(1)}`;
  return (
    <p
      className="text-muted text-sm"
      role={result === "success" ? "status" : "alert"}
    >
      {messages[key] ?? messages.adminTaxonomyActionError}
    </p>
  );
}

export function TaxonomyCreateForm({
  kind,
  title,
  messages,
  includeParent = false,
  parentOptions = [],
  categoryOptions = [],
  typeOptions = [],
}: {
  kind: "category" | "type" | "alias";
  title: string;
  messages: Messages;
  includeParent?: boolean;
  parentOptions?: readonly { id: string; name: string; slug: string }[];
  categoryOptions?: readonly { id: string; name: string; slug: string }[];
  typeOptions?: readonly { id: string; name: string; code: string }[];
}) {
  const [result, setResult] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  return (
    <form
      className="border-border bg-surface grid gap-3 rounded-xl border p-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        const data = new FormData(event.currentTarget);
        const next =
          kind === "category"
            ? await createCategoryAction(data)
            : kind === "type"
              ? await createProviderTypeAction(data)
              : await createAliasAction(data);
        setResult(next);
        setPending(false);
        if (next === "success") event.currentTarget.reset();
        if (next === "success") router.refresh();
      }}
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      {kind === "alias" ? (
        <>
          <label className="grid gap-1 text-sm">
            {messages.adminTaxonomyAlias}
            <input
              required
              name="alias"
              maxLength={200}
              className="border-border min-h-10 rounded-md border px-3"
            />
          </label>
          <label className="grid gap-1 text-sm">
            {messages.adminTaxonomyCategoryTarget}
            <select
              name="activity_category_id"
              className="border-border min-h-10 rounded-md border px-3"
              defaultValue=""
            >
              <option value="">{messages.adminTaxonomyTarget}</option>
              {categoryOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.slug}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            {messages.adminTaxonomyTypeTarget}
            <select
              name="provider_type_id"
              className="border-border min-h-10 rounded-md border px-3"
              defaultValue=""
            >
              <option value="">{messages.adminTaxonomyTarget}</option>
              {typeOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.code}
                </option>
              ))}
            </select>
          </label>
          <p className="text-muted text-xs">
            {messages.adminTaxonomyTargetHelp}
          </p>
        </>
      ) : (
        <>
          <label className="grid gap-1 text-sm">
            {messages.adminTaxonomyCode}
            <input
              required
              name="code"
              maxLength={80}
              pattern="[a-z0-9]+(?:_[a-z0-9]+)*"
              className="border-border min-h-10 rounded-md border px-3"
            />
          </label>
          <label className="grid gap-1 text-sm">
            {messages.adminTaxonomySlug}
            <input
              required
              name="slug"
              maxLength={120}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              className="border-border min-h-10 rounded-md border px-3"
            />
          </label>
          <label className="grid gap-1 text-sm">
            {messages.adminTaxonomyNameEn}
            <input
              required
              name="name_en"
              maxLength={200}
              className="border-border min-h-10 rounded-md border px-3"
            />
          </label>
          <label className="grid gap-1 text-sm">
            {messages.adminTaxonomyNameZh}
            <input
              required
              name="name_zh"
              maxLength={200}
              className="border-border min-h-10 rounded-md border px-3"
            />
          </label>
          {includeParent ? (
            <>
              <label className="grid gap-1 text-sm">
                {messages.adminTaxonomyParent}
                <select
                  name="parent_id"
                  className="border-border min-h-10 rounded-md border px-3"
                  defaultValue=""
                >
                  <option value="">{messages.adminTaxonomyTarget}</option>
                  {parentOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.slug}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                {messages.adminTaxonomySortOrder}
                <input
                  name="sort_order"
                  type="number"
                  defaultValue="0"
                  className="border-border min-h-10 rounded-md border px-3"
                />
              </label>
            </>
          ) : null}
        </>
      )}
      <button
        disabled={pending}
        className="bg-accent min-h-10 rounded-md px-4 font-semibold text-white disabled:opacity-60"
        type="submit"
      >
        {pending ? messages.adminTaxonomyPending : title}
      </button>
      <Feedback result={result} messages={messages} />
    </form>
  );
}

export function TaxonomyLifecycleForm({
  kind,
  id,
  updatedAt,
  messages,
  successors,
}: {
  kind: "category" | "type";
  id: string;
  updatedAt: string;
  messages: Messages;
  successors: readonly { id: string; name: string; slugOrCode: string }[];
}) {
  const [result, setResult] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  return (
    <form
      className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!window.confirm(messages.adminTaxonomyMergeConfirm)) return;
        setPending(true);
        const data = new FormData(event.currentTarget);
        const next = await deprecateTaxonomyAction(data);
        setResult(next);
        setPending(false);
        if (next === "success") router.refresh();
      }}
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="expected_updated_at" value={updatedAt} />
      <select
        name="successor_id"
        className="border-border min-h-9 min-w-0 rounded-md border px-2 text-xs"
        required
        defaultValue=""
      >
        <option value="">{messages.adminTaxonomyTarget}</option>
        {successors.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name} · {item.slugOrCode}
          </option>
        ))}
      </select>
      <button
        disabled={pending}
        className="border-border rounded-md border px-2 text-xs disabled:opacity-60"
        type="submit"
      >
        {pending
          ? messages.adminTaxonomyPending
          : messages.adminTaxonomyDeprecate}
      </button>
      <Feedback result={result} messages={messages} />
    </form>
  );
}

export function TaxonomyAssignmentForm({
  messages,
  providers,
  providerTypes,
  categories,
}: {
  messages: Messages;
  providers: readonly {
    id: string;
    slug: string;
    name: string;
  }[];
  providerTypes: readonly { id: string; code: string; name: string }[];
  categories: readonly { id: string; slug: string; name: string }[];
}) {
  const [result, setResult] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  return (
    <form
      className="border-border bg-surface grid gap-3 rounded-xl border p-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        const next = await assignProviderTaxonomyAction(
          new FormData(event.currentTarget),
        );
        setResult(next);
        setPending(false);
        if (next === "success") router.refresh();
      }}
    >
      <h2 className="text-lg font-semibold">
        {messages.adminTaxonomyAssignment}
      </h2>
      <label className="grid gap-1 text-sm">
        {messages.adminTaxonomyProviderId}
        <select
          required
          name="provider_id"
          className="border-border min-h-10 rounded-md border px-3"
          defaultValue=""
        >
          <option value="" disabled>
            {messages.adminTaxonomyTarget}
          </option>
          {providers.map((provider) => (
            <option key={provider.id} value={provider.id}>
              {provider.name} · {provider.slug}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        {messages.adminTaxonomyTypeIds}
        <select
          multiple
          name="provider_type_ids"
          className="border-border min-h-20 rounded-md border px-3"
        >
          {providerTypes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · {item.code}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        {messages.adminTaxonomyCategoryIds}
        <select
          multiple
          name="activity_category_ids"
          className="border-border min-h-20 rounded-md border px-3"
        >
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · {item.slug}
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={pending}
        className="bg-accent min-h-10 rounded-md px-4 font-semibold text-white disabled:opacity-60"
        type="submit"
      >
        {pending
          ? messages.adminTaxonomyPending
          : messages.adminTaxonomyAssignment}
      </button>
      <Feedback result={result} messages={messages} />
    </form>
  );
}
