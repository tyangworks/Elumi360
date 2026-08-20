import type { ReactNode } from "react";

import { AppShell } from "@/components/shared/app-shell";

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <AppShell authenticated>{children}</AppShell>;
}
