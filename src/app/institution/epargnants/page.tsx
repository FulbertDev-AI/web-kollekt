"use client";

import { useEffect, useState } from "react";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { Container } from "@/components/ui/Container";
import { Plus, Search, UserRound, Phone, MapPin, CreditCard } from "lucide-react";

type Saver = {
  id: string;
  clientCode: string;
  firstName: string;
  lastName: string;
  phone: string;
  address: string | null;
  city: string | null;
  status: "ACTIVE" | "INACTIVE" | "BLOCKED";
  createdAt: string;
  _count?: { savingsAccounts: number; notifications: number };
  savingsAccounts?: Array<{
    id: string;
    accountNumber: string;
    balance: string;
    status: string;
    openedAt: string;
    produit: { name: string; code: string };
  }>;
  notifications?: Array<{ id: string; title: string; message: string; status: string; createdAt: string }>;
};

type SaverForm = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  clientCode: string;
};

const emptyForm: SaverForm = {
  firstName: "",
  lastName: "",
  phone: "",
  address: "",
  city: "",
  clientCode: "",
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function InstitutionSaversPage() {
  const [savers, setSavers] = useState<Saver[]>([]);
  const [selected, setSelected] = useState<Saver | null>(null);
  const [form, setForm] = useState<SaverForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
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

  async function loadList(nextSearch = search, nextStatus = status) {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextStatus) params.set("status", nextStatus);
    const response = await request(`/institution/epargnants${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: { items: Saver[] }; error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Acces refuse.");
      setLoading(false);
      return;
    }
    setSavers(body?.data?.items ?? []);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch(`${apiBaseUrl}/institution/epargnants`, { credentials: "include" })
      .then(async (response) => {
        const body = await response.json().catch(() => null) as { data?: { items: Saver[] }; error?: { message?: string } } | null;
        if (!active) return;
        if (!response.ok) setError(body?.error?.message ?? "Acces refuse.");
        else setSavers(body?.data?.items ?? []);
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
    const response = await request(`/institution/epargnants/${id}`);
    const body = await response.json().catch(() => null) as { data?: Saver; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) {
      setError(body?.error?.message ?? "Epargnant introuvable.");
      return;
    }
    setSelected(body.data);
  }

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
  }

  function startEdit(saver: Saver) {
    setEditingId(saver.id);
    setForm({
      firstName: saver.firstName,
      lastName: saver.lastName,
      phone: saver.phone,
      address: saver.address ?? "",
      city: saver.city ?? "",
      clientCode: saver.clientCode,
    });
    setShowForm(true);
  }

  async function saveSaver() {
    setLoading(true);
    setError("");
    const response = await request(editingId ? `/institution/epargnants/${editingId}` : "/institution/epargnants", {
      method: editingId ? "PATCH" : "POST",
      body: JSON.stringify(form),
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

  async function setSaverStatus(saver: Saver, active: boolean) {
    if (!window.confirm(active ? "Confirmer l activation de cet epargnant ?" : "Confirmer la desactivation de cet epargnant ?")) return;
    setLoading(true);
    setError("");
    const response = await request(`/institution/epargnants/${saver.id}/${active ? "activate" : "deactivate"}`, {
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
    await openDetails(saver.id);
  }

  const activeCount = savers.filter((saver) => saver.status === "ACTIVE").length;
  const inactiveCount = savers.filter((saver) => saver.status !== "ACTIVE").length;

  return (
    <ProtectedSpace roleCode="RESPONSABLE_IMF">
      <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--brand)]">Gestion des epargnants</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">Epargnants</h1>
              <p className="mt-2 text-sm text-slate-500">Centralisez les informations et suivez les dossiers des epargnants.</p>
            </div>
            <button type="button" onClick={startCreate} className="flex items-center gap-2 rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white shadow-sm">
              <Plus size={17} /> Nouvel epargnant
            </button>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              ["Total charges", savers.length],
              ["Actifs", activeCount],
              ["Autres statuts", inactiveCount],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-sm font-semibold text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[1fr_150px]">
                <div className="relative">
                  <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(search, status); }} placeholder="Nom, telephone ou reference" className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-[var(--brand)]" />
                </div>
                <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(search, event.target.value); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">
                  <option value="">Tous les statuts</option>
                  <option value="ACTIVE">Actif</option>
                  <option value="INACTIVE">Inactif</option>
                  <option value="BLOCKED">Bloque</option>
                </select>
              </div>

              {loading ? (
                <p className="px-5 py-10 text-sm text-slate-500">Chargement...</p>
              ) : savers.length === 0 ? (
                <p className="px-5 py-10 text-sm text-slate-500">Aucun epargnant trouve.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {savers.map((saver) => (
                    <button type="button" key={saver.id} onClick={() => void openDetails(saver.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-slate-50">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                        <UserRound size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{saver.firstName} {saver.lastName}</p>
                        <p className="mt-1 text-xs text-slate-500">{saver.clientCode} · {saver.phone}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${saver.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{saver.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              {showForm ? (
                <>
                  <h2 className="text-lg font-bold text-slate-900">{editingId ? "Modifier l'epargnant" : "Nouvel epargnant"}</h2>
                  <div className="mt-5">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Informations personnelles</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <label className="text-sm font-bold text-slate-700">Prenom<input value={form.firstName} onChange={(event) => setForm((value) => ({ ...value, firstName: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                      <label className="text-sm font-bold text-slate-700">Nom<input value={form.lastName} onChange={(event) => setForm((value) => ({ ...value, lastName: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                    </div>
                    <p className="mt-6 text-xs font-bold uppercase tracking-wide text-slate-400">Coordonnees</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <label className="text-sm font-bold text-slate-700">Telephone<input type="tel" value={form.phone} onChange={(event) => setForm((value) => ({ ...value, phone: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                      <label className="text-sm font-bold text-slate-700">Ville<input value={form.city} onChange={(event) => setForm((value) => ({ ...value, city: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                      <label className="text-sm font-bold text-slate-700 sm:col-span-2">Adresse (facultative)<input value={form.address} onChange={(event) => setForm((value) => ({ ...value, address: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                    </div>
                    <p className="mt-6 text-xs font-bold uppercase tracking-wide text-slate-400">Reference client</p>
                    <label className="mt-3 block text-sm font-bold text-slate-700">Reference (facultative, generation automatique)<input value={form.clientCode} onChange={(event) => setForm((value) => ({ ...value, clientCode: event.target.value }))} placeholder="Laissez vide pour generer" className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                  </div>
                  <div className="mt-6 flex gap-3 border-t border-slate-100 pt-5">
                    <button type="button" onClick={() => void saveSaver()} disabled={loading || form.firstName.trim().length < 2 || form.lastName.trim().length < 2 || form.phone.trim().length < 6} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{editingId ? "Enregistrer" : "Enregistrer l'epargnant"}</button>
                    <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Annuler</button>
                  </div>
                </>
              ) : selected ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]"><UserRound size={22} /></div>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">{selected.firstName} {selected.lastName}</h2>
                        <p className="mt-1 text-sm font-bold text-[var(--brand)]">{selected.clientCode}</p>
                      </div>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${selected.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{selected.status}</span>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-100 p-4"><Phone size={17} className="text-slate-400" /><p className="mt-2 text-xs text-slate-400">Telephone</p><p className="mt-1 text-sm font-bold">{selected.phone}</p></div>
                    <div className="rounded-lg border border-slate-100 p-4"><MapPin size={17} className="text-slate-400" /><p className="mt-2 text-xs text-slate-400">Localite</p><p className="mt-1 text-sm font-bold">{selected.city ?? "-"}</p></div>
                    <div className="rounded-lg border border-slate-100 p-4 sm:col-span-2"><CreditCard size={17} className="text-slate-400" /><p className="mt-2 text-xs text-slate-400">Adresse</p><p className="mt-1 text-sm font-bold">{selected.address ?? "-"}</p></div>
                  </div>

                  {selected.savingsAccounts && (
                    <div className="mt-6 border-t border-slate-100 pt-5">
                      <p className="text-sm font-bold text-slate-900">Comptes ({selected.savingsAccounts.length})</p>
                      {selected.savingsAccounts.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucun compte d&apos;epargne.</p> : selected.savingsAccounts.map((account) => (
                        <div key={account.id} className="mt-2 rounded-lg bg-slate-50 px-4 py-3 text-sm"><strong>{account.accountNumber}</strong> · {account.produit.name}</div>
                      ))}
                    </div>
                  )}

                  {selected.notifications && (
                    <div className="mt-5 border-t border-slate-100 pt-5">
                      <p className="text-sm font-bold text-slate-900">Activite recente ({selected.notifications.length})</p>
                      {selected.notifications.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucune activite disponible.</p> : selected.notifications.map((notification) => (
                        <p key={notification.id} className="mt-2 text-sm text-slate-600">{notification.title}</p>
                      ))}
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                    <button type="button" onClick={() => startEdit(selected)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-[var(--brand)]">Modifier</button>
                    <button type="button" onClick={() => void setSaverStatus(selected, selected.status !== "ACTIVE")} className={`rounded-lg px-4 py-2.5 text-sm font-bold ${selected.status === "ACTIVE" ? "border border-red-200 text-red-700" : "bg-[var(--brand)] text-white"}`}>{selected.status === "ACTIVE" ? "Desactiver" : "Activer"}</button>
                  </div>
                </>
              ) : (
                <div className="grid min-h-64 place-items-center text-center">
                  <div>
                    <UserRound size={28} className="mx-auto text-slate-300" />
                    <p className="mt-3 text-sm text-slate-500">Selectionnez un epargnant pour consulter sa fiche.</p>
                  </div>
                </div>
              )}
              {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
            </section>
          </div>
        </Container>
      </main>
    </ProtectedSpace>
  );
}
