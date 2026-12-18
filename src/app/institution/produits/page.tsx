"use client";

import { useEffect, useState } from "react";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { Container } from "@/components/ui/Container";
import { Package, Plus, Search, SlidersHorizontal, Landmark } from "lucide-react";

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
  updatedAt: string;
  _count?: { savingsAccounts: number };
  savingsAccounts?: Array<{
    id: string;
    accountNumber: string;
    balance: string;
    status: string;
    epargnant: { firstName: string; lastName: string; clientCode: string };
  }>;
};

type ProductForm = {
  name: string;
  code: string;
  category: "DAILY" | "WEEKLY" | "MONTHLY" | "FREE";
  frequency: "DAILY" | "WEEKLY" | "MONTHLY" | "FLEXIBLE";
  minAmount: string;
  maxAmount: string;
  description: string;
};

const emptyForm: ProductForm = {
  name: "",
  code: "",
  category: "DAILY",
  frequency: "DAILY",
  minAmount: "",
  maxAmount: "",
  description: "",
};

const categoryLabels = { DAILY: "Journalier", WEEKLY: "Hebdomadaire", MONTHLY: "Mensuel", FREE: "Libre" };
const frequencyLabels = { DAILY: "Quotidienne", WEEKLY: "Hebdomadaire", MONTHLY: "Mensuelle", FLEXIBLE: "Libre" };
const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function InstitutionProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function request(path: string, options: RequestInit = {}) {
    return fetch(`${apiBaseUrl}${path}`, {
      ...options,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    });
  }

  async function loadList(nextSearch = search, nextCategory = category, nextStatus = status) {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextCategory) params.set("category", nextCategory);
    if (nextStatus) params.set("status", nextStatus);
    const response = await request(`/institution/produits${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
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
    fetch(`${apiBaseUrl}/institution/produits`, { credentials: "include" })
      .then(async (response) => {
        const body = await response.json().catch(() => null) as { data?: { items: Product[] }; error?: { message?: string } } | null;
        if (!active) return;
        if (!response.ok) setError(body?.error?.message ?? "Acces refuse.");
        else setProducts(body?.data?.items ?? []);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Impossible de joindre l'API.");
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function openDetails(id: string) {
    setError("");
    const response = await request(`/institution/produits/${id}`);
    const body = await response.json().catch(() => null) as { data?: Product; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) setError(body?.error?.message ?? "Produit introuvable.");
    else setSelected(body.data);
  }

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      code: product.code,
      category: product.category,
      frequency: product.frequency,
      minAmount: product.minAmount ?? "",
      maxAmount: product.maxAmount ?? "",
      description: product.description ?? "",
    });
    setShowForm(true);
  }

  async function saveProduct() {
    setLoading(true);
    setError("");
    const response = await request(editingId ? `/institution/produits/${editingId}` : "/institution/produits", {
      method: editingId ? "PATCH" : "POST",
      body: JSON.stringify({
        ...form,
        minAmount: form.minAmount === "" ? undefined : Number(form.minAmount),
        maxAmount: form.maxAmount === "" ? undefined : Number(form.maxAmount),
      }),
    });
    const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Enregistrement impossible.");
      setLoading(false);
      return;
    }
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    await loadList();
  }

  async function setProductStatus(product: Product, active: boolean) {
    if (!window.confirm(active ? "Confirmer l activation de ce produit ?" : "Confirmer la suspension de ce produit ?")) return;
    setLoading(true);
    setError("");
    const response = await request(`/institution/produits/${product.id}/${active ? "activate" : "suspend"}`, {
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
    await openDetails(product.id);
  }

  const activeCount = products.filter((product) => product.status === "ACTIVE").length;
  const suspendedCount = products.filter((product) => product.status === "INACTIVE").length;

  return (
    <ProtectedSpace roleCode="RESPONSABLE_IMF">
      <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--brand)]">Gestion de l&apos;epargne</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">Produits d&apos;epargne</h1>
              <p className="mt-2 text-sm text-slate-500">Definissez les offres d&apos;epargne disponibles pour vos epargnants.</p>
            </div>
            <button type="button" onClick={startCreate} className="flex items-center gap-2 rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white shadow-sm">
              <Plus size={17} /> Nouveau produit
            </button>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              ["Produits totaux", products.length],
              ["Produits actifs", activeCount],
              ["Produits suspendus", suspendedCount],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></div>
                  <span className="h-3 w-3 rounded-full bg-[var(--brand-tint)]" />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.92fr]">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-[1fr_150px_150px]">
                <div className="relative">
                  <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(search, category, status); }} placeholder="Nom ou code produit" className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" />
                </div>
                <select value={category} onChange={(event) => { setCategory(event.target.value); void loadList(search, event.target.value, status); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">
                  <option value="">Tous les types</option>
                  <option value="DAILY">Journalier</option>
                  <option value="WEEKLY">Hebdomadaire</option>
                  <option value="MONTHLY">Mensuel</option>
                  <option value="FREE">Libre</option>
                </select>
                <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(search, category, event.target.value); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">
                  <option value="">Tous les statuts</option>
                  <option value="ACTIVE">Actif</option>
                  <option value="INACTIVE">Suspendu</option>
                  <option value="ARCHIVED">Archive</option>
                </select>
              </div>

              {loading ? (
                <p className="px-5 py-10 text-sm text-slate-500">Chargement...</p>
              ) : products.length === 0 ? (
                <div className="px-5 py-12 text-center"><Package size={28} className="mx-auto text-slate-300" /><p className="mt-3 text-sm text-slate-500">Aucun produit d&apos;epargne trouve.</p></div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <button type="button" key={product.id} onClick={() => void openDetails(product.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-slate-50">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Landmark size={20} /></div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{product.name}</p>
                        <p className="mt-1 text-xs text-slate-500">{product.code} · {categoryLabels[product.category]} · {product._count?.savingsAccounts ?? 0} compte(s)</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${product.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{product.status === "INACTIVE" ? "Suspendu" : product.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              {showForm ? (
                <>
                  <h2 className="text-lg font-bold text-slate-900">{editingId ? "Modifier le produit" : "Nouveau produit d&apos;epargne"}</h2>
                  <div className="mt-5">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Informations principales</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <label className="text-sm font-bold text-slate-700">Nom du produit<input value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                      <label className="text-sm font-bold text-slate-700">Code interne<input value={form.code} onChange={(event) => setForm((value) => ({ ...value, code: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                    </div>
                    <p className="mt-6 text-xs font-bold uppercase tracking-wide text-slate-400">Caracteristiques</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <label className="text-sm font-bold text-slate-700">Type<select value={form.category} onChange={(event) => setForm((value) => ({ ...value, category: event.target.value as ProductForm["category"] }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal"><option value="DAILY">Journalier</option><option value="WEEKLY">Hebdomadaire</option><option value="MONTHLY">Mensuel</option><option value="FREE">Libre</option></select></label>
                      <label className="text-sm font-bold text-slate-700">Periodicite<select value={form.frequency} onChange={(event) => setForm((value) => ({ ...value, frequency: event.target.value as ProductForm["frequency"] }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal"><option value="DAILY">Quotidienne</option><option value="WEEKLY">Hebdomadaire</option><option value="MONTHLY">Mensuelle</option><option value="FLEXIBLE">Libre</option></select></label>
                      <label className="text-sm font-bold text-slate-700">Montant minimum (facultatif)<input type="number" min="0" value={form.minAmount} onChange={(event) => setForm((value) => ({ ...value, minAmount: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                      <label className="text-sm font-bold text-slate-700">Montant maximum (facultatif)<input type="number" min="0" value={form.maxAmount} onChange={(event) => setForm((value) => ({ ...value, maxAmount: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                      <label className="text-sm font-bold text-slate-700 sm:col-span-2">Description<textarea rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 font-normal" /></label>
                    </div>
                  </div>
                  <div className="mt-6 flex gap-3 border-t border-slate-100 pt-5">
                    <button type="button" onClick={() => void saveProduct()} disabled={loading || form.name.trim().length < 2 || form.code.trim().length < 2} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{editingId ? "Enregistrer" : "Creer le produit"}</button>
                    <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Annuler</button>
                  </div>
                </>
              ) : selected ? (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Produit d&apos;epargne</p><h2 className="mt-1 text-xl font-bold text-slate-900">{selected.name}</h2><p className="mt-1 text-sm font-bold text-[var(--brand)]">{selected.code}</p></div>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${selected.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{selected.status === "INACTIVE" ? "Suspendu" : selected.status}</span>
                  </div>
                  <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Type</dt><dd className="mt-1 font-bold">{categoryLabels[selected.category]}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Periodicite</dt><dd className="mt-1 font-bold">{frequencyLabels[selected.frequency]}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Montant minimum</dt><dd className="mt-1 font-bold">{selected.minAmount ? `${Number(selected.minAmount).toLocaleString("fr-FR")} FCFA` : "Non defini"}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4"><dt className="text-slate-400">Montant maximum</dt><dd className="mt-1 font-bold">{selected.maxAmount ? `${Number(selected.maxAmount).toLocaleString("fr-FR")} FCFA` : "Non defini"}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4 sm:col-span-2"><dt className="text-slate-400">Description</dt><dd className="mt-1 font-bold">{selected.description ?? "Aucune description."}</dd></div>
                    <div className="rounded-lg border border-slate-100 p-4 sm:col-span-2"><dt className="text-slate-400">Comptes associes</dt><dd className="mt-1 font-bold">{selected._count?.savingsAccounts ?? selected.savingsAccounts?.length ?? 0}</dd></div>
                  </dl>
                  {selected.savingsAccounts && selected.savingsAccounts.length > 0 && (
                    <div className="mt-5 border-t border-slate-100 pt-5">
                      <p className="text-sm font-bold text-slate-900">Comptes recents</p>
                      {selected.savingsAccounts.map((account) => (
                        <p key={account.id} className="mt-2 text-sm text-slate-600">{account.accountNumber} · {account.epargnant.firstName} {account.epargnant.lastName}</p>
                      ))}
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                    <button type="button" onClick={() => startEdit(selected)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-[var(--brand)]">Modifier</button>
                    <button type="button" onClick={() => void setProductStatus(selected, selected.status !== "ACTIVE")} className={`rounded-lg px-4 py-2.5 text-sm font-bold ${selected.status === "ACTIVE" ? "border border-amber-200 text-amber-700" : "bg-[var(--brand)] text-white"}`}>{selected.status === "ACTIVE" ? "Suspendre" : "Activer"}</button>
                  </div>
                </>
              ) : (
                <div className="grid min-h-64 place-items-center text-center"><div><SlidersHorizontal size={28} className="mx-auto text-slate-300" /><p className="mt-3 text-sm text-slate-500">Selectionnez un produit pour consulter sa fiche.</p></div></div>
              )}
              {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
            </section>
          </div>
        </Container>
      </main>
    </ProtectedSpace>
  );
}
