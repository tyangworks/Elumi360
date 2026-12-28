import Link from "next/link";

import type { Messages } from "@/lib/i18n/messages";
import { SectionCard } from "./provider-ui";

type ProviderOption = { id: string; name: string };

export function ProviderContextSwitcher({
  messages,
  providers,
  selectedProviderId,
}: {
  messages: Messages;
  providers: readonly ProviderOption[];
  selectedProviderId?: string;
}) {
  return (
    <SectionCard
      className="rounded-xl p-4"
      aria-labelledby="provider-context-title"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="provider-context-title" className="font-semibold">
            {messages.providerWorkspaceChoose}
          </h2>
          <p className="text-muted mt-1 text-sm">
            {messages.providerWorkspaceAccountDescription}
          </p>
        </div>
        <Link className="text-muted text-sm underline" href="/account">
          {messages.familyCenter}
        </Link>
      </div>
      <form
        key={selectedProviderId ?? "all"}
        className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end"
        action="/provider"
        method="get"
      >
        <label className="grid flex-1 gap-1 text-sm font-semibold">
          {messages.providerNavSelectProvider}
          <select
            className="border-border min-h-11 rounded-md border px-3"
            name="provider"
            defaultValue={selectedProviderId ?? "all"}
          >
            <option value="all">{messages.providerWorkspaceAll}</option>
            {providers.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="bg-accent min-h-11 rounded-md px-4 py-2 font-semibold text-white"
          type="submit"
        >
          {messages.providerWorkspaceSwitch}
        </button>
      </form>
    </SectionCard>
  );
}
