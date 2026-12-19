"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowDownCircle, History, ReceiptText, Users, Wallet } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { getAuthContext } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import {
  getPendingLocalDeposits,
  OFFLINE_DEPOSITS_UPDATED_EVENT,
} from "@/lib/offlineDeposits";

type Dashboard = {
  items: Array<{
    id: string;
    reference: string;
    amount: string;
    status: "CONFIRMED" | "REJECTED";
    operationDate: string;
    compteEpargne: {
      accountNumber: string;
      epargnant: { firstName: string; lastName: string; clientCode: string };
    };
  }>;
  summary: { confirmedCount: number; confirmedAmount: string; pendingSyncCount: number };
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function CollecteDashboardPage() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingLocalCount, setPendingLocalCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function refreshPendingCount() {
      const context = await getAuthContext();
      if (!active) return;
      if (
        !context?.userId
        || !context.institutionId
        || !context.roleCodes.includes("AGENT_COLLECTEUR")
      ) {
        setPendingLocalCount(0);
        return;
      }
      try {
        const pending = await getPendingLocalDeposits(context.userId, context.institutionId);
        if (active) setPendingLocalCount(pending.length);
      } catch {
        // IndexedDB indisponible : le compteur reste inchangé.
      }
    }

    void refreshPendingCount();
    const onDepositsUpdated = () => {
      void refreshPendingCount();
    };
    window.addEventListener(OFFLINE_DEPOSITS_UPDATED_EVENT, onDepositsUpdated);
    return () => {
      active = false;
      window.removeEventListener(OFFLINE_DEPOSITS_UPDATED_EVENT, onDepositsUpdated);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`${apiBaseUrl}/collecte/depots/dashboard`, { credentials: "include" })
      .then(async (response) => {
        const body = await response.json().catch(() => null) as { data?: Dashboard; error?: { message?: string } } | null;
        if (!active) return;
        if (!response.ok || !body?.data) {
          setError(body?.error?.message ?? "Impossible de charger le tableau de bord.");
          setLoading(false);
          return;
        }
        setDashboard(body.data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Impossible de joindre l'API.");
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <ProtectedSpace roleCode="AGENT_COLLECTEUR">
      <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
        <Container>
          <div>
            <p className="text-sm font-bold text-[var(--brand)]">Activite terrain</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Tableau de bord</h1>
          </div>

          {loading ? (
            <p className="mt-7 text-sm text-slate-500">Chargement...</p>
          ) : error ? (
            <div role="alert" className="mt-7 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>
          ) : dashboard ? (
            <>
              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                  <ReceiptText size={20} className="text-[var(--brand)]" />
                  <p className="mt-3 text-xs font-semibold text-slate-500 sm:text-sm">Dépôts confirmés</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{dashboard.summary.confirmedCount}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                  <ArrowDownCircle size={20} className="text-[var(--brand)]" />
                  <p className="mt-3 text-xs font-semibold text-slate-500 sm:text-sm">Montant confirmé</p>
                  <p className="mt-1 text-lg font-bold text-slate-900 sm:text-2xl">{formatMoney(dashboard.summary.confirmedAmount)}</p>
                </div>
                <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 sm:col-span-1 sm:p-5">
                  <History size={20} className="text-amber-600" />
                  <p className="mt-3 text-sm font-semibold text-slate-500">Dépôts hors ligne en attente</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{pendingLocalCount}</p>
                  <Link href="/collecte/historique" className="mt-1 inline-block text-xs font-bold text-[var(--brand)]">
                    Voir le suivi
                  </Link>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Link href="/collecte/depot" className="flex min-h-24 flex-col justify-between rounded-xl bg-[var(--brand)] p-4 text-white">
                  <ArrowDownCircle size={21} />
                  <span className="mt-3 text-sm font-bold">Nouveau dépôt</span>
                </Link>
                <Link href="/collecte/retrait" className="flex min-h-24 flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-slate-700">
                  <ArrowDownCircle size={21} className="rotate-180 text-[var(--brand)]" />
                  <span className="mt-3 text-sm font-bold">Effectuer un retrait</span>
                </Link>
                <Link href="/collecte/epargnants" className="flex min-h-24 flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-slate-700">
                  <Users size={21} className="text-[var(--brand)]" />
                  <span className="mt-3 text-sm font-bold">Epargnants</span>
                </Link>
                <Link href="/collecte/comptes" className="flex min-h-24 flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-slate-700">
                  <Wallet size={21} className="text-[var(--brand)]" />
                  <span className="mt-3 text-sm font-bold">Comptes</span>
                </Link>
                <Link href="/collecte/historique" className="flex min-h-24 flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-slate-700">
                  <History size={21} className="text-[var(--brand)]" />
                  <span className="mt-3 text-sm font-bold">Historique</span>
                </Link>
              </div>

              <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Derniers dépôts</h2>
                    <p className="mt-1 text-xs text-slate-500">Opérations confirmées les plus récentes</p>
                  </div>
                  <Link href="/collecte/historique" className="text-xs font-bold text-[var(--brand)]">Voir tout</Link>
                </div>
                {dashboard.items.length === 0 ? (
                  <p className="px-5 py-10 text-center text-sm text-slate-500">Aucun dépôt confirmé.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {dashboard.items.map((item) => (
                      <Link key={item.id} href={`/collecte/historique?id=${encodeURIComponent(item.id)}&type=DEPOSIT`} className="grid grid-cols-[1fr_auto] gap-4 px-5 py-4 sm:grid-cols-[1fr_130px_auto]">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">{item.compteEpargne.epargnant.firstName} {item.compteEpargne.epargnant.lastName}</p>
                          <p className="mt-1 truncate text-xs text-slate-500">{item.reference} · {item.compteEpargne.accountNumber}</p>
                        </div>
                        <p className="hidden text-sm font-bold text-slate-700 sm:block">{formatDate(item.operationDate)}</p>
                        <p className="text-right text-sm font-bold text-[var(--brand)]">+{formatMoney(item.amount)}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : null}
        </Container>
      </main>
    </ProtectedSpace>
  );
}
