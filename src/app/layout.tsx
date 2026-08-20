import type { Metadata } from "next";

import { appConfig } from "@/config/app";
import { getRequestMessages } from "@/lib/i18n/server";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { messages } = await getRequestMessages();
  return { title: appConfig.APP_NAME, description: messages.tagline };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { locale } = await getRequestMessages();
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
