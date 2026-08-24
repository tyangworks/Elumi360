"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  createAliasAction,
  createCategoryAction,
  createProviderTypeAction,
  deprecateTaxonomyAction,
  assignProviderTaxonomyAction,
  renameTaxonomyAction,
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
                  {item.name}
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
                  {item.name}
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
                      {item.name}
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

export function TaxonomyCreatePanel({
  messages,
  parentOptions,
  categoryOptions,
  typeOptions,
}: {
  messages: Messages;
  parentOptions: readonly { id: string; name: string; slug: string }[];
  categoryOptions: readonly { id: string; name: string; slug: string }[];
  typeOptions: readonly { id: string; name: string; code: string }[];
}) {
  const [kind, setKind] = useState<"category" | "type" | "alias">("category");
  const title =
    kind === "category"
      ? messages.adminTaxonomyCreateCategory
      : kind === "type"
        ? messages.adminTaxonomyCreateType
        : messages.adminTaxonomyCreateAlias;
  return (
    <section
      className="border-border bg-surface rounded-xl border p-5"
      aria-labelledby="taxonomy-create-title"
    >
      <h2 id="taxonomy-create-title" className="text-xl font-semibold">
        {messages.adminTaxonomyCreateTitle}
      </h2>
      <p className="text-muted mt-1 text-sm">
        {messages.adminTaxonomyCreateDescription}
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist">
        {(
          [
            ["category", messages.adminTaxonomyCreateCategory],
            ["type", messages.adminTaxonomyCreateType],
            ["alias", messages.adminTaxonomyCreateAlias],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={kind === value}
            className={
              kind === value
                ? "bg-accent rounded-md px-3 py-2 text-sm text-white"
                : "border-border rounded-md border px-3 py-2 text-sm"
            }
            onClick={() => setKind(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4">
        <TaxonomyCreateForm
          key={kind}
          kind={kind}
          title={title}
          messages={messages}
          includeParent={kind === "category"}
          parentOptions={parentOptions}
          categoryOptions={categoryOptions}
          typeOptions={typeOptions}
        />
      </div>
    </section>
  );
}

export function TaxonomyRenameForm({
  kind,
  id,
  nameEn,
  nameZh,
  updatedAt,
  messages,
}: {
  kind: "category" | "type";
  id: string;
  nameEn: string;
  nameZh: string;
  updatedAt: string;
  messages: Messages;
}) {
  const [result, setResult] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  return (
    <form
      className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        const next = await renameTaxonomyAction(
          new FormData(event.currentTarget),
        );
        setResult(next);
        setPending(false);
        if (next === "success") router.refresh();
      }}
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="expected_updated_at" value={updatedAt} />
      <label className="grid gap-1 text-xs">
        {messages.adminTaxonomyNameEn}
        <input
          required
          name="name_en"
          defaultValue={nameEn}
          maxLength={200}
          className="border-border min-h-9 rounded-md border px-2"
        />
      </label>
      <label className="grid gap-1 text-xs">
        {messages.adminTaxonomyNameZh}
        <input
          required
          name="name_zh"
          defaultValue={nameZh}
          maxLength={200}
          className="border-border min-h-9 rounded-md border px-2"
        />
      </label>
      <button
        disabled={pending}
        type="submit"
        className="border-border rounded-md border px-3 py-2 text-sm sm:col-span-2"
      >
        {pending ? messages.adminTaxonomyPending : messages.adminTaxonomyRename}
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
            {item.name}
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
              {item.name}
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
              {item.name}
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
