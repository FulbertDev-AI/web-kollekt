import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

export default function AdministrationLayout({ children }: { children: ReactNode }) {
  return <AppShell profile="admin" title="Administration KOLLEKT">{children}</AppShell>;
}
