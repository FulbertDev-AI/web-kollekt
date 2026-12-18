"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Landmark, Package, Search } from "lucide-react";

type Product = {
  id: string;
  name: string;
  code: string;
  category: "DAILY" | "WEEKLY" | "MONTHLY" | "FREE";
  frequency: "DAILY" | "WEEKLY" | "MONTHLY" | "FLEXIBLE";
  minAmount: string | null;
  maxAmount: string | null;
  description: string | null;
  status: "ACTIVE" | "INACTIVE" | "ARCHIVED";
  createdAt: string;
  institution: { id: string; name: string; slug: string; status: string };
  _count?: { savingsAccounts: number };
  savingsAccounts?: Array<{
    id: string;
    accountNumber: string;
    balance: string;
    status: string;
  }>;
};

const categoryLabels = { DAILY: "Journalier", WEEKLY: "Hebdomadaire", MONTHLY: "Mensuel", FREE: "Libre" };
const frequencyLabels = { DAILY: "Quotidienne", WEEKLY: "Hebdomadaire", MONTHLY: "Mensuelle", FLEXIBLE: "Libre" };
const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function AdminProductsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [institutions, setInstitutions] = useState<Array<{ id: string; name: string }>>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [search, setSearch] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [category, setCategory] = useState("");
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
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    const response = await request(`/produits${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: { items: Product[] }; error?: { message?: string } } | null;
    if (!response.ok) setError(body?.error?.message ?? "Acces refuse.");
    else setProducts(body?.data?.items ?? []);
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
        const [institutionsResponse, productsResponse] = await Promise.all([
          request("/institutions?limit=100"),
          request("/produits"),
        ]);
        if (institutionsResponse.ok) {
          const institutionsBody = await institutionsResponse.json() as { data?: { items: Array<{ id: string; name: string }> } };
          if (active) setInstitutions(institutionsBody.data?.items ?? []);
        }
        if (productsResponse.ok) {
          const productsBody = await productsResponse.json() as { data?: { items: Product[] } };
          if (active) setProducts(productsBody.data?.items ?? []);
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
    const response = await request(`/produits/${id}`);
    const body = await response.json().catch(() => null) as { data?: Product; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) setError(body?.error?.message ?? "Produit introuvable.");
    else setSelected(body.data);
  }

  return (
    <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
      <Container>
        <div>
          <p className="text-sm font-bold text-[var(--brand)]">Suivi global</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Produits d&apos;epargne</h1>
          <p className="mt-2 text-sm text-slate-500">Supervisez les offres d&apos;epargne proposees par les institutions.</p>
        </div>

        {!authorized ? (
          <p className="mt-8 text-sm text-slate-500">Verification de la session...</p>
        ) : (
          <div className="mt-7 grid gap-6 xl:grid-cols-[1fr_0.92fr]">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="relative">
                  <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(); }} placeholder="Nom ou code" className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" />
                </div>
                <select value={institutionId} onChange={(event) => { setInstitutionId(event.target.value); void loadList(); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">
                  <option value="">Toutes les institutions</option>
                  {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}
                </select>
                <select value={category} onChange={(event) => { setCategory(event.target.value); void loadList(); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">
                  <option value="">Tous les types</option>
                  <option value="DAILY">Journalier</option>
                  <option value="WEEKLY">Hebdomadaire</option>
                  <option value="MONTHLY">Mensuel</option>
                  <option value="FREE">Libre</option>
                </select>
                <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">
                  <option value="">Tous les statuts</option>
                  <option value="ACTIVE">Actif</option>
                  <option value="INACTIVE">Suspendu</option>
                  <option value="ARCHIVED">Archive</option>
                </select>
              </div>
              {loading ? <p className="px-5 py-10 text-sm text-slate-500">Chargement...</p> : products.length === 0 ? (
                <div className="px-5 py-12 text-center"><Package size={28} className="mx-auto text-slate-300" /><p className="mt-3 text-sm text-slate-500">Aucun produit trouve.</p></div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <button type="button" key={product.id} onClick={() => void openDetails(product.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Landmark size={20} /></div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{product.name}</p>
                        <p className="mt-1 truncate text-xs text-slate-500">{product.code} · {product.institution.name}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${product.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{product.status === "INACTIVE" ? "Suspendu" : product.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              {selected ? (
                <>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Produit d&apos;epargne</p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">{selected.name}</h2>
                  <p className="mt-1 text-sm font-bold text-[var(--brand)]">{selected.code}</p>
                  <p className="mt-2 text-sm text-slate-500">{selected.institution.name}</p>
                  <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Type</dt><dd className="mt-1 font-bold">{categoryLabels[selected.category]}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Periodicite</dt><dd className="mt-1 font-bold">{frequencyLabels[selected.frequency]}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Montant minimum</dt><dd className="mt-1 font-bold">{selected.minAmount ? `${Number(selected.minAmount).toLocaleString("fr-FR")} FCFA` : "Non defini"}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Montant maximum</dt><dd className="mt-1 font-bold">{selected.maxAmount ? `${Number(selected.maxAmount).toLocaleString("fr-FR")} FCFA` : "Non defini"}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4 sm:col-span-2"><dt className="text-slate-400">Description</dt><dd className="mt-1 font-bold">{selected.description ?? "Aucune description."}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Statut</dt><dd className="mt-1 font-bold">{selected.status === "INACTIVE" ? "Suspendu" : selected.status}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Comptes associes</dt><dd className="mt-1 font-bold">{selected._count?.savingsAccounts ?? selected.savingsAccounts?.length ?? 0}</dd></div>
                  </dl>
                </>
              ) : <p className="text-sm text-slate-500">Selectionnez un produit pour consulter sa fiche.</p>}
              {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
            </section>
          </div>
        )}
      </Container>
    </main>
  );
}
