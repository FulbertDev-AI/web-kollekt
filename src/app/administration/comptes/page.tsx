"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Search, Wallet } from "lucide-react";

type Account = {
  id: string;
  accountNumber: string;
  balance: string;
  status: "ACTIVE" | "INACTIVE" | "CLOSED" | "BLOCKED";
  openedAt: string;
  institution: { id: string; name: string; slug: string; status: string };
  epargnant: { id: string; firstName: string; lastName: string; clientCode: string; phone?: string };
  produit: { id: string; name: string; code: string; status: string };
  transactions?: Array<{ id: string; reference: string; amount: string }>;
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function AdminAccountsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selected, setSelected] = useState<Account | null>(null);
  const [institutions, setInstitutions] = useState<Array<{ id: string; name: string }>>([]);
  const [products, setProducts] = useState<Array<{ id: string; name: string }>>([]);
  const [search, setSearch] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [produitId, setProduitId] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function request(path: string) {
    return fetch(`${apiBaseUrl}${path}`, { credentials: "include" });
  }

  async function loadList() {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (institutionId) params.set("institutionId", institutionId);
    if (produitId) params.set("produitId", produitId);
    if (status) params.set("status", status);
    const response = await request(`/comptes${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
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
    fetch(`${apiBaseUrl}/auth/me`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) {
          if (active) router.replace("/connexion");
          return;
        }
        const body = await response.json() as { data?: { platformRole?: string } };
        if (body.data?.platformRole !== "SUPER_ADMIN") {
          if (active) router.replace("/institution");
          return;
        }
        if (!active) return;
        setAuthorized(true);
        const [institutionsResponse, productsResponse, accountsResponse] = await Promise.all([
          request("/institutions?limit=100"),
          request("/produits?limit=100"),
          request("/comptes"),
        ]);
        if (institutionsResponse.ok) {
          const data = await institutionsResponse.json() as { data?: { items: Array<{ id: string; name: string }> } };
          if (active) setInstitutions(data.data?.items ?? []);
        }
        if (productsResponse.ok) {
          const data = await productsResponse.json() as { data?: { items: Array<{ id: string; name: string }> } };
          if (active) setProducts(data.data?.items ?? []);
        }
        if (accountsResponse.ok) {
          const data = await accountsResponse.json() as { data?: { items: Account[] } };
          if (active) setAccounts(data.data?.items ?? []);
        }
        if (active) setLoading(false);
      })
      .catch(() => {
        if (active) router.replace("/connexion");
      });
    return () => { active = false; };
  }, [router]);

  async function openDetails(id: string) {
    setError("");
    const response = await request(`/comptes/${id}`);
    const body = await response.json().catch(() => null) as { data?: Account; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) setError(body?.error?.message ?? "Compte introuvable.");
    else setSelected(body.data);
  }

  return (
    <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
      <Container>
        <div>
          <p className="text-sm font-bold text-[var(--brand)]">Suivi global</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Comptes d&apos;epargne</h1>
          <p className="mt-2 text-sm text-slate-500">Vue globale en lecture seule de tous les comptes.</p>
        </div>
        {!authorized ? <p className="mt-8 text-sm text-slate-500">Verification de la session...</p> : (
          <div className="mt-7 grid gap-6 xl:grid-cols-[1fr_0.92fr]">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="relative"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(); }} placeholder="Reference ou epargnant" className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" /></div>
                <select value={institutionId} onChange={(event) => { setInstitutionId(event.target.value); void loadList(); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">Toutes les institutions</option>{institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}</select>
                <select value={produitId} onChange={(event) => { setProduitId(event.target.value); void loadList(); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">Tous les produits</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select>
                <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">Tous les statuts</option><option value="ACTIVE">Actif</option><option value="INACTIVE">Inactif</option><option value="BLOCKED">Suspendu</option><option value="CLOSED">Clos</option></select>
              </div>
              {loading ? <p className="px-5 py-10 text-sm text-slate-500">Chargement...</p> : accounts.length === 0 ? <p className="px-5 py-10 text-sm text-slate-500">Aucun compte trouve.</p> : (
                <div className="divide-y divide-slate-100">
                  {accounts.map((account) => (
                    <button type="button" key={account.id} onClick={() => void openDetails(account.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Wallet size={20} /></div>
                      <div className="min-w-0 flex-1"><p className="font-bold text-slate-900">{account.accountNumber}</p><p className="mt-1 truncate text-xs text-slate-500">{account.epargnant.firstName} {account.epargnant.lastName} · {account.institution.name}</p></div>
                      <div className="text-right"><p className="text-sm font-bold">{Number(account.balance).toLocaleString("fr-FR")} FCFA</p><p className="mt-1 text-xs text-slate-500">{account.status}</p></div>
                    </button>
                  ))}
                </div>
              )}
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              {selected ? (
                <>
                  <h2 className="text-xl font-bold text-slate-900">{selected.accountNumber}</h2>
                  <p className="mt-1 text-sm font-bold text-[var(--brand)]">{selected.institution.name}</p>
                  <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Epargnant</dt><dd className="mt-1 font-bold">{selected.epargnant.firstName} {selected.epargnant.lastName}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Produit</dt><dd className="mt-1 font-bold">{selected.produit.name}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Solde</dt><dd className="mt-1 font-bold">{Number(selected.balance).toLocaleString("fr-FR")} FCFA</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Statut</dt><dd className="mt-1 font-bold">{selected.status}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4 sm:col-span-2"><dt className="text-slate-400">Date d&apos;ouverture</dt><dd className="mt-1 font-bold">{new Date(selected.openedAt).toLocaleString("fr-FR")}</dd></div>
                  </dl>
                </>
              ) : <p className="text-sm text-slate-500">Selectionnez un compte pour consulter sa fiche.</p>}
              {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
            </section>
          </div>
        )}
      </Container>
    </main>
  );
}
