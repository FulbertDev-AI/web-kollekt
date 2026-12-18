import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { OfflineDepositSync } from "@/components/collecte/OfflineDepositSync";

export default function CollecteLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell profile="agent" title="Espace de collecte">
      <OfflineDepositSync />
      {children}
    </AppShell>
  );
}
