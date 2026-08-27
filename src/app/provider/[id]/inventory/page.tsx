import { ProviderModulePage } from "@/modules/providers/components/provider-module-page";
import { ProviderInventoryModule } from "../modules";

export default async function ProviderInventoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return ProviderModulePage({
    id,
    title: (messages) => messages.providerNavInventory,
    children: ({ locale, messages }) => (
      <ProviderInventoryModule
        providerId={id}
        locale={locale}
        messages={messages}
      />
    ),
  });
}
