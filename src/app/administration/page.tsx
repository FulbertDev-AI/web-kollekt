"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Store, Users, ClipboardList } from "lucide-react";
import { Container } from "@/components/ui/Container";

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function AdministrationPage() {
  const [counts, setCounts] = useState({ institutions: 0, agencies: 0, agents: 0, requests: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${apiBaseUrl}/institutions?limit=1`, { credentials: "include" }),
      fetch(`${apiBaseUrl}/agencies?limit=1`, { credentials: "include" }),
      fetch(`${apiBaseUrl}/agents?limit=1`, { credentials: "include" }),
      fetch(`${apiBaseUrl}/registrations?limit=1`, { credentials: "include" }),
    ]).then(async (responses) => {
      const bodies = await Promise.all(responses.map((response) =>
        response.ok ? response.json().catch(() => null) : null,
      ));
      if (!active) return;
      setCounts({
        institutions: bodies[0]?.data?.pagination?.total ?? 0,
        agencies: bodies[1]?.data?.pagination?.total ?? 0,
        agents: bodies[2]?.data?.pagination?.total ?? 0,
        requests: bodies[3]?.data?.pagination?.total ?? 0,
      });
      setLoading(false);
    }).catch(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const cards = [
    { label: "Institutions IMF", value: counts.institutions, icon: Building2, href: "/administration/institutions" },
    { label: "Agences", value: counts.agencies, icon: Store, href: "/administration/agences" },
    { label: "Agents collecteurs", value: counts.agents, icon: Users, href: "/administration/agents" },
    { label: "Demandes d'inscription", value: counts.requests, icon: ClipboardList, href: "/administration/demandes" },
  ];

  return (
    <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
      <Container>
        <div>
          <p className="text-sm font-bold text-[var(--brand)]">Administration centrale</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Vue d&apos;ensemble</h1>
          <p className="mt-2 text-sm text-slate-500">Suivez les principaux indicateurs du réseau KOLLEKT.</p>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link key={card.label} href={card.href} className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-[var(--brand-tint)] hover:shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-500">{card.label}</p>
                    <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? "..." : card.value}</p>
                  </div>
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                    <Icon size={20} strokeWidth={1.8} />
                  </div>
                </div>
                <p className="mt-5 text-xs font-bold text-[var(--brand)] opacity-80 group-hover:opacity-100">Voir les détails →</p>
              </Link>
            );
          })}
        </div>
      </Container>
    </main>
  );
}
