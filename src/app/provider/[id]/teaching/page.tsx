import { ProviderModulePage } from "@/modules/providers/components/provider-module-page";
import { TeachingBoard } from "@/modules/teaching/board";
export default async function TeachingOperations({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return ProviderModulePage({
    id,
    title: (m) =>
      m.addressLocale === "zh"
        ? "教师排班与签到"
        : m.addressLocale === "fr"
          ? "Enseignants et présences"
          : "Teachers & attendance",
    children: ({ locale }) => <TeachingBoard provider={id} locale={locale} />,
  });
}
