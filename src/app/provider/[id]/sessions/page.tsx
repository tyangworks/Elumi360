import { ProviderModulePage } from "@/modules/providers/components/provider-module-page";
import { ProviderSessionsModule } from "../modules";

export default async function ProviderSessionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return ProviderModulePage({
    id,
    title: (messages) => messages.providerNavSessions,
    children: ({ locale, messages }) => (
      <ProviderSessionsModule
        providerId={id}
        locale={locale}
        messages={messages}
      />
    ),
  });
}
