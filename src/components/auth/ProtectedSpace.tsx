"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getAuthContext } from "@/lib/auth";

export function ProtectedSpace({
  children,
  platformRole,
  roleCode,
}: {
  children: ReactNode;
  platformRole?: "SUPER_ADMIN" | "SUPPORT";
  roleCode?: "RESPONSABLE_IMF" | "AGENT_COLLECTEUR" | "EPARGNANT";
}) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let active = true;

    getAuthContext().then((context) => {
      if (!active) return;

      if (!context) {
        router.replace("/connexion");
        return;
      }

      const platformAllowed =
        !platformRole || context.platformRole === platformRole;
      const roleAllowed =
        !roleCode || context.roleCodes.includes(roleCode);

      if (!platformAllowed || !roleAllowed) {
        router.replace(context.platformRole === "SUPER_ADMIN"
          ? "/administration"
          : "/connexion");
        return;
      }

      setAllowed(true);
    });

    return () => {
      active = false;
    };
  }, [platformRole, roleCode, router]);

  if (!allowed) {
    return (
      <main className="grid min-h-[60vh] place-items-center text-sm text-[var(--text-secondary)]">
        Verification de la session...
      </main>
    );
  }

  return <>{children}</>;
}
