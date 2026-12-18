"use client";

import { useEffect, useState } from "react";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { Container } from "@/components/ui/Container";
import { Search, ReceiptText, Printer } from "lucide-react";
import { getAuthContext } from "@/lib/auth";
import {
  getLocalDeposits,
  syncPendingDeposits,
  type LocalDeposit,
} from "@/lib/offlineDeposits";

type Deposit = {
  id: string;
  reference: string;
  amount: string;
  type?: "DEPOSIT" | "WITHDRAWAL";
  balanceBefore?: string;
  balanceAfter?: string;
  status: "CONFIRMED" | "REJECTED";
  operationDate: string;
  compteEpargne: {
    accountNumber: string;
    epargnant: { firstName: string; lastName: string; clientCode: string };
    produit: { name: string; code: string };
  };
  institution?: { name: string; logoUrl: string | null };
  agent?: { user: { firstName: string; lastName: string } };
};

type DepositSummary = { confirmedCount: number; confirmedAmount: string; pendingSyncCount: number };
const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function DepositHistoryPage() {
  const [items, setItems] = useState<Deposit[]>([]);
  const [selected, setSelected] = useState<Deposit | null>(null);
  const [summary, setSummary] = useState<DepositSummary | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [localDeposits, setLocalDeposits] = useState<LocalDeposit[]>([]);
  const [syncing, setSyncing] = useState(false);

  async function loadList() {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("status", status);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    const query = params.size ? `?${params.toString()}` : "";
    const [depositResponse, withdrawalResponse] = await Promise.all([
      fetch(`${apiBaseUrl}/collecte/depots${query}`, { credentials: "include" }).catch(() => null),
      fetch(`${apiBaseUrl}/collecte/retraits${query}`, { credentials: "include" }).catch(() => null),
    ]);
    if (!depositResponse || !withdrawalResponse) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const depositBody = await depositResponse.json().catch(() => null) as { data?: { items: Deposit[]; summary: DepositSummary }; error?: { message?: string } } | null;
    const withdrawalBody = await withdrawalResponse.json().catch(() => null) as { data?: { items: Deposit[] }; error?: { message?: string } } | null;
    if (!depositResponse.ok || !withdrawalResponse.ok) {
      setError(depositBody?.error?.message ?? withdrawalBody?.error?.message ?? "Historique inaccessible.");
      setLoading(false);
      return;
    }
    const merged = [
      ...(depositBody?.data?.items ?? []).map((item) => ({ ...item, type: "DEPOSIT" as const })),
      ...(withdrawalBody?.data?.items ?? []).map((item) => ({ ...item, type: "WITHDRAWAL" as const })),
    ].sort((a, b) => b.operationDate.localeCompare(a.operationDate));
    setItems(merged);
    setSummary(depositBody?.data?.summary ?? null);
    setLoading(false);
  }

  async function loadLocalDeposits() {
    const context = await getAuthContext();
    if (!context?.userId || !context.institutionId) return;
    const items = await getLocalDeposits(context.userId, context.institutionId);
    setLocalDeposits(items);
  }

  async function synchronize() {
    const context = await getAuthContext();
    if (!context?.userId || !context.institutionId) return;
    setSyncing(true);
    await syncPendingDeposits(context.userId, context.institutionId);
    await loadLocalDeposits();
    await loadList();
    setSyncing(false);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${apiBaseUrl}/collecte/depots`, { credentials: "include" }),
      fetch(`${apiBaseUrl}/collecte/retraits`, { credentials: "include" }),
    ])
      .then(async ([depositResponse, withdrawalResponse]) => {
        const depositBody = await depositResponse.json().catch(() => null) as
          | { data?: { items: Deposit[]; summary: DepositSummary }; error?: { message?: string } }
          | null;
        const withdrawalBody = await withdrawalResponse.json().catch(() => null) as
          | { data?: { items: Deposit[] }; error?: { message?: string } }
          | null;
        if (!active) return;
        if (!depositResponse.ok || !withdrawalResponse.ok) {
          setError(depositBody?.error?.message ?? withdrawalBody?.error?.message ?? "Historique inaccessible.");
        }
        else {
          const merged = [
            ...(depositBody?.data?.items ?? []).map((item) => ({ ...item, type: "DEPOSIT" as const })),
            ...(withdrawalBody?.data?.items ?? []).map((item) => ({ ...item, type: "WITHDRAWAL" as const })),
          ].sort((a, b) => b.operationDate.localeCompare(a.operationDate));
          setItems(merged);
          setSummary(depositBody?.data?.summary ?? null);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Impossible de joindre l'API.");
        setLoading(false);
      });
    window.setTimeout(() => void loadLocalDeposits(), 0);
    return () => { active = false; };
  }, []);

  async function openDetails(id: string, type: "DEPOSIT" | "WITHDRAWAL") {
    setError("");
    const response = await fetch(
      `${apiBaseUrl}/collecte/${type === "DEPOSIT" ? "depots" : "retraits"}/${id}`,
      { credentials: "include" },
    );
    const body = await response.json().catch(() => null) as { data?: Deposit; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) setError(body?.error?.message ?? "Depot introuvable.");
    else setSelected(body.data);
  }

  return (
    <ProtectedSpace roleCode="AGENT_COLLECTEUR">
      <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
        <Container>
          <div>
            <p className="text-sm font-bold text-[var(--brand)]">Mes operations</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Historique des opérations</h1>
          </div>
          {summary && (
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Depots confirmes</p><p className="mt-2 text-2xl font-bold">{summary.confirmedCount}</p></div>
              <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Montant confirme</p><p className="mt-2 text-xl font-bold">{Number(summary.confirmedAmount).toLocaleString("fr-FR")} FCFA</p></div>
              <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-5 sm:col-span-1"><p className="text-sm text-slate-500">En attente de synchronisation</p><p className="mt-2 text-2xl font-bold">{summary.pendingSyncCount}</p></div>
            </div>
          )}

          {localDeposits.length > 0 && (
            <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Depots locaux</h2>
                  <p className="mt-1 text-xs text-slate-500">Operations conservees sur cet appareil</p>
                </div>
                <button type="button" onClick={() => void synchronize()} disabled={syncing} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 disabled:opacity-50">
                  {syncing ? "Synchronisation..." : "Relancer la synchronisation"}
                </button>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {localDeposits.map((deposit) => (
                  <div key={deposit.id} className="grid gap-2 py-3 text-sm sm:grid-cols-[1fr_130px_130px]">
                    <div>
                      <p className="font-bold text-slate-900">{deposit.saverName}</p>
                      <p className="mt-1 text-xs text-slate-500">{deposit.accountNumber} · {new Date(deposit.createdAt).toLocaleString("fr-FR")}</p>
                    </div>
                    <p className="font-bold text-[var(--brand)]">{deposit.amount.toLocaleString("fr-FR")} FCFA</p>
                    <div className="sm:text-right">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        deposit.status === "SYNCED"
                          ? "bg-emerald-50 text-emerald-700"
                          : deposit.status === "REJECTED"
                            ? "bg-red-50 text-red-700"
                            : deposit.status === "SYNC_ERROR"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-700"
                      }`}>
                        {deposit.status === "PENDING_SYNC"
                          ? "En attente"
                          : deposit.status === "SYNC_ERROR"
                            ? "Erreur temporaire"
                            : deposit.status === "SYNCED"
                              ? "Synchronise"
                              : "Rejete"}
                      </span>
                      {deposit.syncError && <p className="mt-2 text-xs text-red-700">{deposit.syncError}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.92fr]">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative lg:col-span-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(); }} placeholder="Reference" className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" /></div>
                <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">Tous les statuts</option><option value="CONFIRMED">Confirme</option><option value="REJECTED">Rejete</option></select>
                <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="h-10 rounded-lg border border-slate-200 px-3 text-sm" />
                <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="h-10 rounded-lg border border-slate-200 px-3 text-sm" />
              </div>
              {loading ? <p className="px-5 py-10 text-sm text-slate-500">Chargement...</p> : items.length === 0 ? (
                <div className="px-5 py-12 text-center"><ReceiptText size={28} className="mx-auto text-slate-300" /><p className="mt-3 text-sm text-slate-500">Aucun depot trouve.</p></div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <button type="button" key={item.id} onClick={() => void openDetails(item.id, item.type ?? "DEPOSIT")} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><ReceiptText size={18} /></div>
                      <div className="min-w-0 flex-1"><p className="text-sm font-bold text-slate-900">{item.reference}</p>                      <p className="mt-1 text-xs text-slate-500">{item.type === "WITHDRAWAL" ? "Retrait" : "Depot"} · {item.compteEpargne.accountNumber} · {item.compteEpargne.epargnant.firstName} {item.compteEpargne.epargnant.lastName}</p></div>
                      <div className="text-right"><p className="text-sm font-bold text-[var(--brand)]">{Number(item.amount).toLocaleString("fr-FR")} FCFA</p><p className="mt-1 text-xs text-slate-500">{item.status}</p></div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              {selected ? (
                <>
                  <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{selected.type === "WITHDRAWAL" ? "Justificatif de retrait" : "Preuve de depot"}</p><h2 className="mt-1 text-xl font-bold text-slate-900">{selected.reference}</h2></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">CONFIRME</span></div>
                  <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                    <div><dt className="text-slate-400">Epargnant</dt><dd className="mt-1 font-bold">{selected.compteEpargne.epargnant.firstName} {selected.compteEpargne.epargnant.lastName}</dd></div>
                    <div><dt className="text-slate-400">Compte</dt><dd className="mt-1 font-bold">{selected.compteEpargne.accountNumber}</dd></div>
                    <div><dt className="text-slate-400">Produit</dt><dd className="mt-1 font-bold">{selected.compteEpargne.produit.name}</dd></div>
                    <div><dt className="text-slate-400">Montant</dt><dd className="mt-1 font-bold text-[var(--brand)]">{Number(selected.amount).toLocaleString("fr-FR")} FCFA</dd></div>
                    <div className="sm:col-span-2"><dt className="text-slate-400">Date et heure</dt><dd className="mt-1 font-bold">{new Date(selected.operationDate).toLocaleString("fr-FR")}</dd></div>
                  </dl>
                  <button type="button" onClick={() => window.print()} className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700"><Printer size={17} /> Imprimer</button>
                </>
              ) : <p className="text-sm text-slate-500">Selectionnez un depot pour voir sa preuve.</p>}
              {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
            </section>
          </div>
        </Container>
      </main>
    </ProtectedSpace>
  );
}
