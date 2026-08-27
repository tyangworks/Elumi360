import { ProviderModulePage } from "@/modules/providers/components/provider-module-page";
import { ProviderLocationsModule } from "../modules";

export default async function ProviderLocationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return ProviderModulePage({
    id,
    title: (messages) => messages.providerNavLocations,
    children: ({ messages }) => (
      <ProviderLocationsModule providerId={id} messages={messages} />
    ),
  });
}
