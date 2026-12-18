"use client";

import { useEffect, useState } from "react";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { Container } from "@/components/ui/Container";
import { CheckCircle2, Search, Wallet, UserRound } from "lucide-react";
import { getAuthContext } from "@/lib/auth";
import { createIdempotencyKey, saveLocalDeposit, type LocalDeposit } from "@/lib/offlineDeposits";

type Saver = {
  id: string;
  firstName: string;
  lastName: string;
  clientCode: string;
  phone: string;
};

type Account = {
  id: string;
  accountNumber: string;
  balance: string;
  status: "ACTIVE" | "INACTIVE" | "CLOSED" | "BLOCKED";
  epargnant: Saver;
  produit: { id: string; name: string; code: string };
};

type DepositResult = {
  idempotent: boolean;
  transaction: {
    id: string;
    reference: string;
    amount: string;
    status: "CONFIRMED" | "REJECTED";
    operationDate: string;
    syncedAt: string | null;
    compteEpargne: {
      accountNumber: string;
      epargnant: { firstName: string; lastName: string; clientCode: string };
      produit: { name: string; code: string };
    };
  };
  institution: { name: string; logoUrl: string | null };
  agent: { user: { firstName: string; lastName: string } };
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function DepositPage() {
  const [search, setSearch] = useState("");
  const [savers, setSavers] = useState<Saver[]>([]);
  const [selectedSaver, setSelectedSaver] = useState<Saver | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DepositResult | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => newIdempotencyKey());
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [localDeposit, setLocalDeposit] = useState<LocalDeposit | null>(null);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  function newIdempotencyKey() {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
    return `DEP-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  async function searchSavers() {
    if (!search.trim()) return;
    setLoading(true);
    setError("");
    setSelectedSaver(null);
    setSelectedAccount(null);
    setAccounts([]);
    const response = await fetch(`${apiBaseUrl}/collecte/epargnants?search=${encodeURIComponent(search.trim())}`, { credentials: "include" }).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: { items: Saver[] }; error?: { message?: string } } | null;
    if (!response.ok) setError(body?.error?.message ?? "Recherche impossible.");
    else setSavers(body?.data?.items ?? []);
    setLoading(false);
  }

  async function selectSaver(saver: Saver) {
    setSelectedSaver(saver);
    setSelectedAccount(null);
    setResult(null);
    setLoading(true);
    setError("");
    const response = await fetch(`${apiBaseUrl}/collecte/comptes?search=${encodeURIComponent(saver.clientCode)}`, { credentials: "include" }).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: { items: Account[] }; error?: { message?: string } } | null;
    if (!response.ok) setError(body?.error?.message ?? "Impossible de charger les comptes.");
    else setAccounts((body?.data?.items ?? []).filter((account) => account.status === "ACTIVE"));
    setLoading(false);
  }

  async function confirmDeposit() {
    if (!selectedAccount) return;
    const numericAmount = Number(amount);
    if (!Number.isInteger(numericAmount) || numericAmount <= 0) {
      setError("Saisissez un montant entier strictement positif.");
      return;
    }
    if (!window.confirm(`Confirmer le depot de ${numericAmount.toLocaleString("fr-FR")} FCFA sur le compte ${selectedAccount.accountNumber} ?`)) return;

    setLoading(true);
    setError("");

    if (!navigator.onLine) {
      const context = await getAuthContext();
      if (!context?.userId || !context.institutionId) {
        setError("Votre session ne permet pas d'enregistrer ce depot hors ligne.");
        setLoading(false);
        return;
      }
      const local: LocalDeposit = {
        id: createIdempotencyKey(),
        agentId: context.userId,
        institutionId: context.institutionId,
        accountId: selectedAccount.id,
        accountNumber: selectedAccount.accountNumber,
        saverName: `${selectedSaver?.firstName ?? ""} ${selectedSaver?.lastName ?? ""}`.trim(),
        productName: selectedAccount.produit.name,
        amount: numericAmount,
        createdAt: new Date().toISOString(),
        idempotencyKey,
        status: "PENDING_SYNC",
        attempts: 0,
      };
      try {
        await saveLocalDeposit(local);
        setLocalDeposit(local);
        setLoading(false);
      } catch {
        setError("Le depot n'a pas pu etre conserve localement.");
        setLoading(false);
      }
      return;
    }
    const response = await fetch(`${apiBaseUrl}/collecte/depots`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId: selectedAccount.id, amount: numericAmount, idempotencyKey }),
    }).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: DepositResult; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) {
      setError(body?.error?.message ?? "Depot impossible.");
      setLoading(false);
      return;
    }
    setResult(body.data);
    setLoading(false);
  }

  function resetDeposit() {
    setSelectedSaver(null);
    setSelectedAccount(null);
    setAccounts([]);
    setAmount("");
    setResult(null);
    setSearch("");
    setSavers([]);
    setLocalDeposit(null);
    setIdempotencyKey(newIdempotencyKey());
  }

  return (
    <ProtectedSpace roleCode="AGENT_COLLECTEUR">
      <main className="min-h-[calc(100vh-76px)] py-6 sm:py-10">
        <Container>
          <div>
            <p className="text-sm font-bold text-[var(--brand)]">Enregistrement terrain</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Nouveau depot</h1>
            <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${online ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
              {online ? "Connexion disponible" : "Hors ligne"}
            </span>
          </div>

          {localDeposit ? (
            <section className="mx-auto mt-7 max-w-2xl rounded-2xl border border-amber-200 bg-white p-5 sm:p-8">
              <div className="text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-50 text-amber-700"><Wallet size={28} /></div>
                <p className="mt-4 text-lg font-bold text-slate-900">Depot en attente de synchronisation</p>
                <p className="mt-2 text-sm text-slate-500">Cette operation n&apos;est pas un depot confirme. Elle sera envoyee automatiquement au retour de la connexion.</p>
              </div>
              <dl className="mt-6 grid gap-4 rounded-xl border border-slate-200 p-5 text-sm sm:grid-cols-2">
                <div><dt className="text-slate-400">Epargnant</dt><dd className="mt-1 font-bold">{localDeposit.saverName}</dd></div>
                <div><dt className="text-slate-400">Compte</dt><dd className="mt-1 font-bold">{localDeposit.accountNumber}</dd></div>
                <div><dt className="text-slate-400">Produit</dt><dd className="mt-1 font-bold">{localDeposit.productName}</dd></div>
                <div><dt className="text-slate-400">Montant</dt><dd className="mt-1 font-bold text-[var(--brand)]">{localDeposit.amount.toLocaleString("fr-FR")} FCFA</dd></div>
                <div><dt className="text-slate-400">Saisie locale</dt><dd className="mt-1 font-bold">{new Date(localDeposit.createdAt).toLocaleString("fr-FR")}</dd></div>
                <div><dt className="text-slate-400">Statut</dt><dd className="mt-1 font-bold text-amber-700">PENDING_SYNC</dd></div>
              </dl>
              <button type="button" onClick={resetDeposit} className="mt-5 h-12 w-full rounded-lg bg-[var(--brand)] text-sm font-bold text-white">Nouveau depot</button>
            </section>
          ) : result ? (
            <section className="mx-auto mt-7 max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
              <div className="text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-700"><CheckCircle2 size={28} /></div>
                <p className="mt-4 text-lg font-bold text-slate-900">Depot confirme</p>
                <p className="mt-1 text-sm text-slate-500">Reference {result.transaction.reference}</p>
              </div>
              <div className="mt-6 rounded-xl border border-slate-200 p-5" id="deposit-proof">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-bold text-[var(--brand)]">KOLLEKT</p>
                    <p className="mt-1 font-bold text-slate-900">{result.institution.name}</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">CONFIRME</span>
                </div>
                <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                  <div><dt className="text-slate-400">Reference operation</dt><dd className="mt-1 font-bold">{result.transaction.reference}</dd></div>
                  <div><dt className="text-slate-400">Compte</dt><dd className="mt-1 font-bold">{result.transaction.compteEpargne.accountNumber}</dd></div>
                  <div><dt className="text-slate-400">Epargnant</dt><dd className="mt-1 font-bold">{result.transaction.compteEpargne.epargnant.firstName} {result.transaction.compteEpargne.epargnant.lastName}</dd></div>
                  <div><dt className="text-slate-400">Produit</dt><dd className="mt-1 font-bold">{result.transaction.compteEpargne.produit.name}</dd></div>
                  <div><dt className="text-slate-400">Montant</dt><dd className="mt-1 text-lg font-bold text-[var(--brand)]">{Number(result.transaction.amount).toLocaleString("fr-FR")} FCFA</dd></div>
                  <div><dt className="text-slate-400">Date et heure</dt><dd className="mt-1 font-bold">{new Date(result.transaction.operationDate).toLocaleString("fr-FR")}</dd></div>
                  <div className="sm:col-span-2"><dt className="text-slate-400">Agent collecteur</dt><dd className="mt-1 font-bold">{result.agent.user.firstName} {result.agent.user.lastName}</dd></div>
                </dl>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => window.print()} className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700">Imprimer la preuve</button>
                <button type="button" onClick={resetDeposit} className="rounded-lg bg-[var(--brand)] px-4 py-3 text-sm font-bold text-white">Nouveau depot</button>
              </div>
            </section>
          ) : (
            <div className="mt-7 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">1. Epargnant</p>
                <div className="mt-3 flex gap-2">
                  <div className="relative flex-1">
                    <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void searchSavers(); }} placeholder="Nom, telephone ou reference" className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" />
                  </div>
                  <button type="button" onClick={() => void searchSavers()} className="rounded-lg bg-slate-100 px-4 text-sm font-bold text-slate-700">Rechercher</button>
                </div>
                <div className="mt-4 space-y-2">
                  {savers.map((saver) => (
                    <button type="button" key={saver.id} onClick={() => void selectSaver(saver)} className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left ${selectedSaver?.id === saver.id ? "border-[var(--brand)] bg-[var(--brand-soft)]" : "border-slate-200"}`}>
                      <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600"><UserRound size={17} /></div>
                      <div><p className="text-sm font-bold text-slate-900">{saver.firstName} {saver.lastName}</p><p className="mt-1 text-xs text-slate-500">{saver.clientCode} · {saver.phone}</p></div>
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">2. Compte et montant</p>
                {selectedSaver ? (
                  <>
                    <p className="mt-4 text-sm font-bold text-slate-900">{selectedSaver.firstName} {selectedSaver.lastName}</p>
                    <div className="mt-3 space-y-2">
                      {accounts.map((account) => (
                        <button type="button" key={account.id} onClick={() => { setSelectedAccount(account); setResult(null); setIdempotencyKey(newIdempotencyKey()); }} className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left ${selectedAccount?.id === account.id ? "border-[var(--brand)] bg-[var(--brand-soft)]" : "border-slate-200"}`}>
                          <Wallet size={18} className="text-[var(--brand)]" />
                          <div className="min-w-0 flex-1"><p className="text-sm font-bold">{account.accountNumber}</p><p className="mt-1 text-xs text-slate-500">{account.produit.name}</p></div>
                          <p className="text-sm font-bold">{Number(account.balance).toLocaleString("fr-FR")} FCFA</p>
                        </button>
                      ))}
                      {accounts.length === 0 && <p className="rounded-lg bg-slate-50 px-3 py-4 text-sm text-slate-500">Aucun compte actif disponible.</p>}
                    </div>
                    {selectedAccount && (
                      <div className="mt-5 border-t border-slate-100 pt-5">
                        <label className="block text-sm font-bold text-slate-700">Montant du depot (FCFA)<input type="number" inputMode="numeric" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" className="mt-2 h-14 w-full rounded-lg border border-slate-200 px-4 text-xl font-bold" /></label>
                        <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm">
                          <p><strong>Epargnant :</strong> {selectedSaver.firstName} {selectedSaver.lastName}</p>
                          <p className="mt-2"><strong>Compte :</strong> {selectedAccount.accountNumber}</p>
                          <p className="mt-2"><strong>Produit :</strong> {selectedAccount.produit.name}</p>
                          <p className="mt-2"><strong>Montant :</strong> {amount && Number.isInteger(Number(amount)) && Number(amount) > 0 ? `${Number(amount).toLocaleString("fr-FR")} FCFA` : "-"}</p>
                        </div>
                        <button type="button" onClick={() => void confirmDeposit()} disabled={loading || !Number.isInteger(Number(amount)) || Number(amount) <= 0} className="mt-5 h-12 w-full rounded-lg bg-[var(--brand)] text-sm font-bold text-white disabled:opacity-50">Verifier et confirmer</button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">Recherchez puis selectionnez un epargnant pour continuer.</p>
                )}
              </section>
            </div>
          )}
          {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        </Container>
      </main>
    </ProtectedSpace>
  );
}
