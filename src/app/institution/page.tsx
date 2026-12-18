"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Building2, CircleDollarSign, Package, ReceiptText, Store, Users } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";

type InstitutionDetails = {
  id: string;
  name: string;
  slug: string;
  status: "PENDING" | "ACTIVE" | "SUSPENDED" | "REJECTED";
  demandeInscription: { sigle: string | null } | null;
  _count: {
    agencies: number;
    agents: number;
    savers: number;
    products: number;
    savingsAccounts: number;
    transactions: number;
  };
  transactions: Array<{
    id: string;
    reference: string;
    type: "DEPOSIT" | "WITHDRAWAL";
    amount: string;
    status: "CONFIRMED" | "REJECTED";
    operationDate: string;
  }>;
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function InstitutionDashboardPage() {
  const [institution, setInstitution] = useState<InstitutionDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${apiBaseUrl}/institution/me`, { credentials: "include" })
      .then(async (response) => {
        const body = await response.json().catch(() => null) as { data?: InstitutionDetails; error?: { message?: string } } | null;
        if (!active) return;
        if (!response.ok || !body?.data) {
          setError(body?.error?.message ?? "Impossible de charger le tableau de bord.");
          setLoading(false);
          return;
        }
        setInstitution(body.data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Impossible de joindre l'API.");
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const cards = institution ? [
    { label: "Agences", value: institution._count.agencies, icon: Store, href: "/institution/agences" },
    { label: "Agents collecteurs", value: institution._count.agents, icon: Users, href: "/institution/agents" },
    { label: "Epargnants", value: institution._count.savers, icon: Building2, href: "/institution" },
    { label: "Comptes d'epargne", value: institution._count.savingsAccounts, icon: CircleDollarSign, href: "/institution" },
    { label: "Operations", value: institution._count.transactions, icon: ReceiptText, href: "/institution" },
  ] : [];

  return (
    <ProtectedSpace roleCode="RESPONSABLE_IMF">
      <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
        <Container>
          {loading ? (
            <p className="text-sm text-slate-500">Chargement du tableau de bord...</p>
          ) : error ? (
            <div role="alert" className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-5 text-sm text-[var(--danger-dark)]">{error}</div>
          ) : institution ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[var(--brand)]">Tableau de bord</p>
                  <h1 className="mt-1 text-2xl font-bold text-slate-900">{institution.name}</h1>
                  <p className="mt-1 text-sm text-slate-500">{institution.demandeInscription?.sigle ?? institution.slug}</p>
                </div>
                <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${institution.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                  {institution.status === "ACTIVE" ? "Institution active" : institution.status}
                </span>
              </div>

              {institution.status === "SUSPENDED" && (
                <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  Cette institution est suspendue. Les operations metier sont temporairement indisponibles.
                </div>
              )}

              <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {cards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link key={card.label} href={card.href} className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-[var(--brand-tint)] hover:shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-500">{card.label}</p>
                          <p className="mt-3 text-3xl font-bold text-slate-900">{card.value}</p>
                        </div>
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                          <Icon size={20} strokeWidth={1.8} />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_0.6fr]">
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Dernieres operations</h2>
                      <p className="mt-1 text-xs text-slate-500">Activites les plus recentes de l&apos;institution</p>
                    </div>
                    <ReceiptText size={20} className="text-slate-400" />
                  </div>
                  {institution.transactions.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {institution.transactions.map((transaction) => (
                        <div key={transaction.id} className="grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-4 sm:grid-cols-[1fr_100px_100px]">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-800">{transaction.reference}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {new Date(transaction.operationDate).toLocaleString("fr-FR")}
                            </p>
                          </div>
                          <span className={`hidden rounded-full px-2 py-1 text-center text-xs font-bold sm:block ${transaction.type === "DEPOSIT" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                            {transaction.type === "DEPOSIT" ? "Depot" : "Retrait"}
                          </span>
                          <p className="text-right text-sm font-bold text-slate-900">
                            {Number(transaction.amount).toLocaleString("fr-FR")} FCFA
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="px-5 py-10 text-center">
                      <Package size={28} className="mx-auto text-slate-300" />
                      <p className="mt-3 text-sm font-semibold text-slate-500">Aucune operation recente.</p>
                    </div>
                  )}
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="text-base font-bold text-slate-900">Acces rapides</h2>
                  <div className="mt-4 space-y-2">
                    <Link href="/institution/informations" className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700 hover:border-[var(--brand-tint)] hover:text-[var(--brand)]">
                      <Building2 size={18} /> Informations generales
                    </Link>
                    <Link href="/institution/agences" className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700 hover:border-[var(--brand-tint)] hover:text-[var(--brand)]">
                      <Store size={18} /> Gerer les agences
                    </Link>
                    <Link href="/institution/agents" className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700 hover:border-[var(--brand-tint)] hover:text-[var(--brand)]">
                      <Users size={18} /> Gerer les agents
                    </Link>
                  </div>
                </section>
              </div>
            </>
          ) : null}
        </Container>
      </main>
    </ProtectedSpace>
  );
}
