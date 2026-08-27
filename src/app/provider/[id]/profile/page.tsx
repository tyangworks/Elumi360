import { ProviderModulePage } from "@/modules/providers/components/provider-module-page";
import { ProviderProfileModule } from "../modules";

export default async function ProviderProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return ProviderModulePage({
    id,
    title: (messages) => messages.providerNavProfile,
    children: ({ provider, messages }) =>
      provider ? (
        <ProviderProfileModule provider={provider} messages={messages} />
      ) : null,
  });
}
