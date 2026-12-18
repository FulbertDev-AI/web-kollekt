"use client";

import { useEffect, useState } from "react";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { Container } from "@/components/ui/Container";
import { Plus, Search, UserRound } from "lucide-react";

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
  savingsAccounts?: Array<{ id: string; accountNumber: string; balance: string; status: string }>;
  notifications?: Array<{ id: string; title: string }>;
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function AgentSaversPage() {
  const [savers, setSavers] = useState<Saver[]>([]);
  const [selected, setSelected] = useState<Saver | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", phone: "", address: "", city: "", clientCode: "" });

  async function loadList(term = search) {
    setLoading(true);
    setError("");
    const query = term.trim() ? `?search=${encodeURIComponent(term.trim())}` : "";
    const response = await fetch(`${apiBaseUrl}/collecte/epargnants${query}`, { credentials: "include" }).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: { items: Saver[] }; error?: { message?: string } } | null;
    if (!response.ok) setError(body?.error?.message ?? "Acces refuse.");
    else setSavers(body?.data?.items ?? []);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch(`${apiBaseUrl}/collecte/epargnants`, { credentials: "include" })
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
    const response = await fetch(`${apiBaseUrl}/collecte/epargnants/${id}`, { credentials: "include" });
    const body = await response.json().catch(() => null) as { data?: Saver; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) setError(body?.error?.message ?? "Epargnant introuvable.");
    else setSelected(body.data);
  }

  async function createSaver() {
    setLoading(true);
    setError("");
    const response = await fetch(`${apiBaseUrl}/collecte/epargnants`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Enregistrement impossible.");
      setLoading(false);
      return;
    }
    setShowForm(false);
    setForm({ firstName: "", lastName: "", phone: "", address: "", city: "", clientCode: "" });
    await loadList();
  }

  return (
    <ProtectedSpace roleCode="AGENT_COLLECTEUR">
      <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--brand)]">Espace collecte</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">Epargnants</h1>
              <p className="mt-2 text-sm text-slate-500">Identifiez rapidement les epargnants de votre institution.</p>
            </div>
            <button type="button" onClick={() => setShowForm(true)} className="flex items-center gap-2 rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white"><Plus size={17} /> Nouvel epargnant</button>
          </div>

          {showForm && (
            <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold text-slate-900">Creer un epargnant</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {([
                  ["firstName", "Prenom"],
                  ["lastName", "Nom"],
                  ["phone", "Telephone"],
                  ["city", "Ville"],
                  ["address", "Adresse (facultative)"],
                  ["clientCode", "Reference (facultative)"],
                ] as const).map(([key, label]) => (
                  <label key={key} className="text-sm font-bold text-slate-700">{label}<input value={form[key]} onChange={(event) => setForm((value) => ({ ...value, [key]: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal" /></label>
                ))}
              </div>
              <div className="mt-5 flex gap-3">
                <button type="button" onClick={() => void createSaver()} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white">Enregistrer</button>
                <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold">Annuler</button>
              </div>
            </section>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="relative border-b border-slate-100 p-4">
                <Search size={17} className="absolute left-7 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(search); }} placeholder="Nom, telephone ou reference" className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" />
              </div>
              {loading ? <p className="px-5 py-10 text-sm text-slate-500">Chargement...</p> : savers.length === 0 ? <p className="px-5 py-10 text-sm text-slate-500">Aucun epargnant trouve.</p> : (
                <div className="divide-y divide-slate-100">
                  {savers.map((saver) => (
                    <button type="button" key={saver.id} onClick={() => void openDetails(saver.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
                      <div className="grid h-10 w-10 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]"><UserRound size={18} /></div>
                      <div className="min-w-0 flex-1"><p className="font-bold text-slate-900">{saver.firstName} {saver.lastName}</p><p className="mt-1 text-xs text-slate-500">{saver.clientCode} · {saver.phone}</p></div>
                      <span className="text-xs font-bold text-slate-500">{saver.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              {selected ? (
                <>
                  <h2 className="text-lg font-bold text-slate-900">{selected.firstName} {selected.lastName}</h2>
                  <p className="mt-1 text-sm font-bold text-[var(--brand)]">{selected.clientCode}</p>
                  <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                    <div><dt className="text-slate-400">Telephone</dt><dd className="mt-1 font-bold">{selected.phone}</dd></div>
                    <div><dt className="text-slate-400">Statut</dt><dd className="mt-1 font-bold">{selected.status}</dd></div>
                    <div><dt className="text-slate-400">Ville</dt><dd className="mt-1 font-bold">{selected.city ?? "-"}</dd></div>
                    <div><dt className="text-slate-400">Adresse</dt><dd className="mt-1 font-bold">{selected.address ?? "-"}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-slate-400">Date d&apos;inscription</dt><dd className="mt-1 font-bold">{new Date(selected.createdAt).toLocaleString("fr-FR")}</dd></div>
                  </dl>
                  {selected.savingsAccounts && <p className="mt-5 border-t border-slate-100 pt-5 text-sm font-bold">Comptes disponibles : {selected.savingsAccounts.length}</p>}
                </>
              ) : <p className="text-sm text-slate-500">Selectionnez un epargnant pour afficher sa fiche.</p>}
              {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
            </section>
          </div>
        </Container>
      </main>
    </ProtectedSpace>
  );
}
