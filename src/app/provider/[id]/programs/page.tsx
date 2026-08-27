import { ProviderModulePage } from "@/modules/providers/components/provider-module-page";
import { ProviderProgramsModule } from "../modules";

export default async function ProviderProgramsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return ProviderModulePage({
    id,
    title: (messages) => messages.providerNavPrograms,
    children: ({ locale, messages }) => (
      <ProviderProgramsModule
        providerId={id}
        locale={locale}
        messages={messages}
      />
    ),
  });
}
