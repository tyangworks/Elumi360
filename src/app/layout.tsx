import { isTestCatalog } from "@/config/catalog";
import { serverEnv } from "@/config/env/server";
import type { Metadata } from "next";

import { appConfig } from "@/config/app";
import { getRequestMessages } from "@/lib/i18n/server";
import "./globals.css";

const testing = isTestCatalog(serverEnv);
export const metadata: Metadata = {
  title: appConfig.APP_NAME,
  ...(testing ? { robots: { index: false, follow: false } } : {}),
};
const notice = {
  en: "Test site · Includes sample classes. Do not send money or enter real child details.",
  zh: "内测站点 · 含示例课程，请勿转账或填写真实儿童资料。",
  fr: "Site de test · Activités de démonstration. Aucun virement ni renseignement réel sur les enfants.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { locale } = await getRequestMessages();
  return (
    <html lang={locale}>
      <body>
        {testing && (
          <aside className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-950">
            {notice[locale]}
          </aside>
        )}
        {children}
      </body>
    </html>
  );
}
