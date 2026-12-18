"use client";

import { useEffect, useState } from "react";
import { Container } from "@/components/ui/Container";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";

type Agency = {
  id: string;
  name: string;
  code: string;
  address: string | null;
  city: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  institution?: { id: string; name: string; slug: string; status: string };
  agents?: Array<{
    id: string;
    matricule: string;
    status: string;
    user: { firstName: string; lastName: string; email: string; phone: string | null };
  }>;
  _count?: { agents: number };
};

type AgencyForm = {
  name: string;
  code: string;
  address: string;
  city: string;
  phone: string;
};

const emptyForm: AgencyForm = { name: "", code: "", address: "", city: "", phone: "" };
const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function InstitutionAgenciesPage() {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selected, setSelected] = useState<Agency | null>(null);
  const [form, setForm] = useState<AgencyForm>(emptyForm);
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
    const response = await request(`/institution/agencies${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: { items: Agency[] }; error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Acces refuse.");
      setLoading(false);
      return;
    }
    setAgencies(body?.data?.items ?? []);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch(`${apiBaseUrl}/institution/agencies`, { credentials: "include" })
      .then(async (response) => {
        const body = await response.json().catch(() => null) as
          | { data?: { items: Agency[] }; error?: { message?: string } }
          | null;
        if (!active) return;
        if (!response.ok) {
          setError(body?.error?.message ?? "Acces refuse.");
        } else {
          setAgencies(body?.data?.items ?? []);
        }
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
    const response = await request(`/institution/agencies/${id}`);
    const body = await response.json().catch(() => null) as { data?: Agency; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) {
      setError(body?.error?.message ?? "Agence introuvable.");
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

  function startEdit(agency: Agency) {
    setEditingId(agency.id);
    setForm({
      name: agency.name,
      code: agency.code,
      address: agency.address ?? "",
      city: agency.city ?? "",
      phone: agency.phone ?? "",
    });
    setShowForm(true);
    setError("");
  }

  async function saveAgency() {
    setLoading(true);
    setError("");
    const response = await request(
      editingId ? `/institution/agencies/${editingId}` : "/institution/agencies",
      {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(form),
      },
    );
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

  async function setAgencyStatus(agency: Agency, active: boolean) {
    if (!window.confirm(active ? "Confirmer l activation de cette agence ?" : "Confirmer la desactivation de cette agence ?")) return;
    setLoading(true);
    setError("");
    const response = await request(`/institution/agencies/${agency.id}/${active ? "activate" : "deactivate"}`, {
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
    await openDetails(agency.id);
  }

  return (
    <ProtectedSpace roleCode="RESPONSABLE_IMF">
      <main className="min-h-[70vh] bg-[var(--canvas)] py-10 sm:py-14">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--brand)]">Espace institution</p>
              <h1 className="mt-1 text-3xl font-bold text-[var(--text-strong)]">Agences</h1>
            </div>
            <button type="button" onClick={startCreate} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white">
              Creer une agence
            </button>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <section className="rounded-xl border border-[var(--border)] bg-white">
              <div className="grid gap-3 border-b border-[var(--border)] p-4 sm:grid-cols-[1fr_150px]">
                <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(search, status); }} placeholder="Nom, code ou ville" className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm" />
                <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(search, event.target.value); }} className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm">
                  <option value="">Tous les statuts</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
              {loading ? (
                <p className="px-4 py-8 text-sm text-[var(--text-muted)]">Chargement...</p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {agencies.map((agency) => (
                    <button type="button" key={agency.id} onClick={() => void openDetails(agency.id)} className="block w-full px-4 py-4 text-left hover:bg-[var(--surface-subtle)]">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-[var(--text-strong)]">{agency.name}</p>
                          <p className="mt-1 text-sm text-[var(--text-secondary)]">{agency.code} · {agency.city ?? "Ville non renseignee"}</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${agency.isActive ? "bg-[var(--success-bg)] text-[var(--success-dark)]" : "bg-[var(--surface-muted)] text-[var(--text-secondary)]"}`}>{agency.isActive ? "ACTIVE" : "INACTIVE"}</span>
                      </div>
                    </button>
                  ))}
                  {agencies.length === 0 && <p className="px-4 py-8 text-sm text-[var(--text-muted)]">Aucune agence trouvee.</p>}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[var(--border)] bg-white p-6">
              {showForm ? (
                <>
                  <h2 className="text-xl font-bold text-[var(--text-strong)]">{editingId ? "Modifier l'agence" : "Nouvelle agence"}</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {([
                      ["name", "Nom", "text"],
                      ["code", "Code", "text"],
                      ["address", "Adresse", "text"],
                      ["city", "Ville", "text"],
                      ["phone", "Telephone", "tel"],
                    ] as const).map(([key, label, type]) => (
                      <label key={key} className="text-sm font-bold text-[var(--text-primary)]">
                        {label}
                        <input type={type} value={form[key]} onChange={(event) => setForm((value) => ({ ...value, [key]: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal" />
                      </label>
                    ))}
                  </div>
                  <div className="mt-5 flex gap-3">
                    <button type="button" onClick={() => void saveAgency()} disabled={loading || form.name.trim().length < 2 || form.code.trim().length < 2} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{editingId ? "Enregistrer" : "Creer"}</button>
                    <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-[var(--border-input)] px-4 py-2.5 text-sm font-bold">Annuler</button>
                  </div>
                </>
              ) : selected ? (
                <>
                  <h2 className="text-xl font-bold text-[var(--text-strong)]">{selected.name}</h2>
                  <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                    <p><strong>Code :</strong> {selected.code}</p>
                    <p><strong>Statut :</strong> {selected.isActive ? "Active" : "Inactive"}</p>
                    <p><strong>Adresse :</strong> {selected.address ?? "-"}</p>
                    <p><strong>Ville :</strong> {selected.city ?? "-"}</p>
                    <p><strong>Telephone :</strong> {selected.phone ?? "-"}</p>
                    <p><strong>Creation :</strong> {new Date(selected.createdAt).toLocaleString("fr-FR")}</p>
                  </div>
                  {selected.agents && (
                    <div className="mt-5 border-t border-[var(--border)] pt-5">
                      <p className="font-bold">Agents affectes ({selected.agents.length})</p>
                      {selected.agents.length === 0 ? (
                        <p className="mt-2 text-sm text-[var(--text-muted)]">Aucun agent affecte.</p>
                      ) : selected.agents.map((agent) => (
                        <p key={agent.id} className="mt-2 text-sm">{agent.user.firstName} {agent.user.lastName} · {agent.matricule} · {agent.status}</p>
                      ))}
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border)] pt-5">
                    <button type="button" onClick={() => startEdit(selected)} className="rounded-lg border border-[var(--border-input)] px-4 py-2.5 text-sm font-bold text-[var(--brand)]">Modifier</button>
                    <button type="button" onClick={() => void setAgencyStatus(selected, !selected.isActive)} className={`rounded-lg px-4 py-2.5 text-sm font-bold ${selected.isActive ? "border border-[var(--danger-border)] text-[var(--danger-dark)]" : "bg-[var(--brand)] text-white"}`}>
                      {selected.isActive ? "Desactiver" : "Activer"}
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">Selectionnez une agence pour afficher ses details.</p>
              )}
              {error && <p role="alert" className="mt-5 text-sm text-[var(--danger-dark)]">{error}</p>}
            </section>
          </div>
        </Container>
      </main>
    </ProtectedSpace>
  );
}
