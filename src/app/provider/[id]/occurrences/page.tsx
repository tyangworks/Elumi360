import { ProviderModulePage } from "@/modules/providers/components/provider-module-page";
import { ProviderOccurrencesModule } from "../modules";

export default async function ProviderOccurrencesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return ProviderModulePage({
    id,
    title: (messages) => messages.providerNavOccurrences,
    children: ({ locale, messages }) => (
      <ProviderOccurrencesModule
        providerId={id}
        locale={locale}
        messages={messages}
      />
    ),
  });
}
