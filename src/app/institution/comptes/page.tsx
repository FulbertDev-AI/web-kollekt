"use client";

import { useEffect, useState } from "react";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { Container } from "@/components/ui/Container";
import { Plus, Search, Wallet } from "lucide-react";

type Account = {
  id: string;
  accountNumber: string;
  balance: string;
  status: "ACTIVE" | "INACTIVE" | "CLOSED" | "BLOCKED";
  openedAt: string;
  epargnant: { id: string; firstName: string; lastName: string; clientCode: string; phone?: string };
  produit: { id: string; name: string; code: string; status: string };
  institution?: { id: string; name: string; status: string };
  transactions?: Array<{ id: string; reference: string; type: string; amount: string; status: string; operationDate: string }>;
  _count?: { transactions: number };
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function InstitutionAccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selected, setSelected] = useState<Account | null>(null);
  const [savers, setSavers] = useState<Array<{ id: string; firstName: string; lastName: string; clientCode: string }>>([]);
  const [products, setProducts] = useState<Array<{ id: string; name: string; code: string }>>([]);
  const [search, setSearch] = useState("");
  const [produitId, setProduitId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ epargnantId: "", produitId: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function request(path: string, options: RequestInit = {}) {
    return fetch(`${apiBaseUrl}${path}`, {
      ...options,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    });
  }

  async function loadList(nextSearch = search, nextProduit = produitId, nextStatus = statusFilter) {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextProduit) params.set("produitId", nextProduit);
    if (nextStatus) params.set("status", nextStatus);
    const response = await request(`/institution/comptes${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: { items: Account[] }; error?: { message?: string } } | null;
    if (!response.ok) setError(body?.error?.message ?? "Acces refuse.");
    else setAccounts(body?.data?.items ?? []);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${apiBaseUrl}/institution/comptes`, { credentials: "include" }),
      fetch(`${apiBaseUrl}/institution/epargnants?limit=100&status=ACTIVE`, { credentials: "include" }),
      fetch(`${apiBaseUrl}/institution/produits?limit=100&status=ACTIVE`, { credentials: "include" }),
    ]).then(async ([accountsResponse, saversResponse, productsResponse]) => {
      if (!active) return;
      const accountsBody = await accountsResponse.json().catch(() => null) as { data?: { items: Account[] }; error?: { message?: string } } | null;
      const saversBody = await saversResponse.json().catch(() => null) as { data?: { items: Array<{ id: string; firstName: string; lastName: string; clientCode: string }> } } | null;
      const productsBody = await productsResponse.json().catch(() => null) as { data?: { items: Array<{ id: string; name: string; code: string }> } } | null;
      if (!accountsResponse.ok) setError(accountsBody?.error?.message ?? "Acces refuse.");
      else setAccounts(accountsBody?.data?.items ?? []);
      if (saversResponse.ok) setSavers(saversBody?.data?.items ?? []);
      if (productsResponse.ok) setProducts(productsBody?.data?.items ?? []);
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      setError("Impossible de joindre l'API.");
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function openDetails(id: string) {
    setError("");
    const response = await request(`/institution/comptes/${id}`);
    const body = await response.json().catch(() => null) as { data?: Account; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) setError(body?.error?.message ?? "Compte introuvable.");
    else setSelected(body.data);
  }

  async function createAccount() {
    setLoading(true);
    setError("");
    const response = await request("/institution/comptes", {
      method: "POST",
      body: JSON.stringify(form),
    });
    const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Ouverture impossible.");
      setLoading(false);
      return;
    }
    setShowForm(false);
    setForm({ epargnantId: "", produitId: "" });
    await loadList();
  }

  async function setAccountStatus(account: Account, active: boolean) {
    if (!window.confirm(active ? "Confirmer l activation de ce compte ?" : "Confirmer la suspension de ce compte ?")) return;
    setLoading(true);
    setError("");
    const response = await request(`/institution/comptes/${account.id}/${active ? "activate" : "suspend"}`, {
      method: "POST",
      body: "{}",
    });
    const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Changement de statut impossible.");
      setLoading(false);
      return;
    }
    await loadList();
    await openDetails(account.id);
  }

  const activeCount = accounts.filter((account) => account.status === "ACTIVE").length;
  const suspendedCount = accounts.filter((account) => account.status === "BLOCKED").length;

  return (
    <ProtectedSpace roleCode="RESPONSABLE_IMF">
      <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--brand)]">Gestion de l&apos;epargne</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">Comptes d&apos;epargne</h1>
              <p className="mt-2 text-sm text-slate-500">Ouvrez et suivez les comptes des epargnants de votre institution.</p>
            </div>
            <button type="button" onClick={() => setShowForm(true)} className="flex items-center gap-2 rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white">
              <Plus size={17} /> Ouvrir un compte
            </button>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              ["Comptes totaux", accounts.length],
              ["Comptes actifs", activeCount],
              ["Comptes suspendus", suspendedCount],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-sm font-semibold text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
              </div>
            ))}
          </div>

          {showForm && (
            <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold text-slate-900">Ouvrir un nouveau compte</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-bold text-slate-700">Epargnant<select value={form.epargnantId} onChange={(event) => setForm((value) => ({ ...value, epargnantId: event.target.value }))} className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 font-normal"><option value="">Selectionner un epargnant actif</option>{savers.map((saver) => <option key={saver.id} value={saver.id}>{saver.firstName} {saver.lastName} - {saver.clientCode}</option>)}</select></label>
                <label className="text-sm font-bold text-slate-700">Produit d&apos;epargne<select value={form.produitId} onChange={(event) => setForm((value) => ({ ...value, produitId: event.target.value }))} className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 font-normal"><option value="">Selectionner un produit actif</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name} - {product.code}</option>)}</select></label>
              </div>
              <p className="mt-3 text-xs text-slate-500">La reference du compte sera generee automatiquement. Le solde initial sera de 0 FCFA.</p>
              <div className="mt-5 flex gap-3">
                <button type="button" onClick={() => void createAccount()} disabled={loading || !form.epargnantId || !form.produitId} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Ouvrir le compte</button>
                <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold">Annuler</button>
              </div>
            </section>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.92fr]">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-3">
                <div className="relative"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(search, produitId, statusFilter); }} placeholder="Reference ou epargnant" className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" /></div>
                <select value={produitId} onChange={(event) => { setProduitId(event.target.value); void loadList(search, event.target.value, statusFilter); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">Tous les produits</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select>
                <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); void loadList(search, produitId, event.target.value); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">Tous les statuts</option><option value="ACTIVE">Actif</option><option value="INACTIVE">Inactif</option><option value="BLOCKED">Suspendu</option><option value="CLOSED">Clos</option></select>
              </div>
              {loading ? <p className="px-5 py-10 text-sm text-slate-500">Chargement...</p> : accounts.length === 0 ? <div className="px-5 py-12 text-center"><Wallet size={28} className="mx-auto text-slate-300" /><p className="mt-3 text-sm text-slate-500">Aucun compte trouve.</p></div> : (
                <div className="divide-y divide-slate-100">
                  {accounts.map((account) => (
                    <button type="button" key={account.id} onClick={() => void openDetails(account.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Wallet size={20} /></div>
                      <div className="min-w-0 flex-1"><p className="font-bold text-slate-900">{account.accountNumber}</p><p className="mt-1 text-xs text-slate-500">{account.epargnant.firstName} {account.epargnant.lastName} · {account.produit.name}</p></div>
                      <div className="text-right"><p className="text-sm font-bold text-slate-900">{Number(account.balance).toLocaleString("fr-FR")} FCFA</p><p className="mt-1 text-xs text-slate-500">{account.status}</p></div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              {selected ? (
                <>
                  <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Compte d&apos;epargne</p><h2 className="mt-1 text-xl font-bold text-slate-900">{selected.accountNumber}</h2></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${selected.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{selected.status}</span></div>
                  <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Epargnant</dt><dd className="mt-1 font-bold">{selected.epargnant.firstName} {selected.epargnant.lastName}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Produit</dt><dd className="mt-1 font-bold">{selected.produit.name}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Solde</dt><dd className="mt-1 font-bold">{Number(selected.balance).toLocaleString("fr-FR")} FCFA</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Date d&apos;ouverture</dt><dd className="mt-1 font-bold">{new Date(selected.openedAt).toLocaleString("fr-FR")}</dd></div>
                  </dl>
                  {selected.transactions && (
                    <div className="mt-5 border-t border-slate-100 pt-5">
                      <p className="text-sm font-bold text-slate-900">Historique ({selected.transactions.length})</p>
                      {selected.transactions.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucune operation financiere.</p> : selected.transactions.map((transaction) => <p key={transaction.id} className="mt-2 text-sm text-slate-600">{transaction.reference} · {String(transaction.amount)} FCFA</p>)}
                    </div>
                  )}
                  <div className="mt-6 flex gap-3 border-t border-slate-100 pt-5">
                    <button type="button" onClick={() => void setAccountStatus(selected, selected.status !== "ACTIVE")} className={`rounded-lg px-4 py-2.5 text-sm font-bold ${selected.status === "ACTIVE" ? "border border-amber-200 text-amber-700" : "bg-[var(--brand)] text-white"}`}>{selected.status === "ACTIVE" ? "Suspendre" : "Activer"}</button>
                  </div>
                </>
              ) : <div className="grid min-h-64 place-items-center text-center"><div><Wallet size={28} className="mx-auto text-slate-300" /><p className="mt-3 text-sm text-slate-500">Selectionnez un compte pour consulter sa fiche.</p></div></div>}
              {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
            </section>
          </div>
        </Container>
      </main>
    </ProtectedSpace>
  );
}
