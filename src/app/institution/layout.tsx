import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

export default function InstitutionLayout({ children }: { children: ReactNode }) {
  return <AppShell profile="institution" title="Espace institutionnel">{children}</AppShell>;
}
