"use client";

import { useEffect, useState } from "react";
import { Container } from "@/components/ui/Container";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";

type Agency = { id: string; name: string; code: string; isActive: boolean };
type Agent = {
  id: string;
  matricule: string;
  address: string | null;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  createdAt: string;
  updatedAt: string;
  user: { id: string; email: string; firstName: string; lastName: string; phone: string | null; status: string; lastLoginAt?: string | null };
  agence: Agency | null;
  transactions?: Array<{ id: string; reference: string; type: string; amount: string; status: string; operationDate: string }>;
};
type Form = { firstName: string; lastName: string; phone: string; address: string; matricule: string; agenceId: string; email: string };

const emptyForm: Form = { firstName: "", lastName: "", phone: "", address: "", matricule: "", agenceId: "", email: "" };
const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function InstitutionAgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selected, setSelected] = useState<Agent | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [agenceId, setAgenceId] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState<{ email: string; password: string } | null>(null);

  async function request(path: string, options: RequestInit = {}) {
    return fetch(`${apiBaseUrl}${path}`, {
      ...options,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    });
  }

  async function loadList(nextSearch = search, nextAgence = agenceId, nextStatus = status) {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextAgence) params.set("agenceId", nextAgence);
    if (nextStatus) params.set("status", nextStatus);
    const response = await request(`/institution/agents${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: { items: Agent[] }; error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Acces refuse.");
      setLoading(false);
      return;
    }
    setAgents(body?.data?.items ?? []);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${apiBaseUrl}/institution/agents`, { credentials: "include" }),
      fetch(`${apiBaseUrl}/institution/agencies?limit=100`, { credentials: "include" }),
    ]).then(async ([agentsResponse, agenciesResponse]) => {
      if (!active) return;
      const agentsBody = await agentsResponse.json().catch(() => null) as { data?: { items: Agent[] }; error?: { message?: string } } | null;
      const agenciesBody = await agenciesResponse.json().catch(() => null) as { data?: { items: Agency[] } } | null;
      if (!agentsResponse.ok) setError(agentsBody?.error?.message ?? "Acces refuse.");
      else setAgents(agentsBody?.data?.items ?? []);
      if (agenciesResponse.ok) setAgencies(agenciesBody?.data?.items ?? []);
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
    const response = await request(`/institution/agents/${id}`);
    const body = await response.json().catch(() => null) as { data?: Agent; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) {
      setError(body?.error?.message ?? "Agent introuvable.");
      return;
    }
    setSelected(body.data);
  }

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setCreatedCredentials(null);
    setError("");
  }

  function startEdit(agent: Agent) {
    setEditingId(agent.id);
    setForm({
      firstName: agent.user.firstName,
      lastName: agent.user.lastName,
      phone: agent.user.phone ?? "",
      address: agent.address ?? "",
      matricule: agent.matricule,
      agenceId: agent.agence?.id ?? "",
      email: agent.user.email,
    });
    setShowForm(true);
    setCreatedCredentials(null);
    setError("");
  }

  async function saveAgent() {
    setLoading(true);
    setError("");
    const response = await request(editingId ? `/institution/agents/${editingId}` : "/institution/agents", {
      method: editingId ? "PATCH" : "POST",
      body: JSON.stringify(form),
    });
    const body = await response.json().catch(() => null) as {
      data?: { agent?: Agent; temporaryPassword?: string };
      error?: { message?: string };
    } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Enregistrement impossible.");
      setLoading(false);
      return;
    }
    if (!editingId && body?.data?.agent && body.data.temporaryPassword) {
      setCreatedCredentials({
        email: body.data.agent.user.email,
        password: body.data.temporaryPassword,
      });
    }
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    await loadList();
  }

  async function setAgentStatus(agent: Agent, active: boolean) {
    if (!window.confirm(active ? "Confirmer l activation de cet agent ?" : "Confirmer la desactivation de cet agent ?")) return;
    setLoading(true);
    setError("");
    const response = await request(`/institution/agents/${agent.id}/${active ? "activate" : "deactivate"}`, {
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
    await openDetails(agent.id);
  }

  return (
    <ProtectedSpace roleCode="RESPONSABLE_IMF">
      <main className="min-h-[70vh] bg-[var(--canvas)] py-10 sm:py-14">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--brand)]">Espace institution</p>
              <h1 className="mt-1 text-3xl font-bold text-[var(--text-strong)]">Agents collecteurs</h1>
            </div>
            <button type="button" onClick={startCreate} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white">Creer un agent</button>
          </div>

          {createdCredentials && (
            <div className="mt-6 rounded-xl border border-[var(--success-border)] bg-[var(--success-bg)] p-4 text-sm text-[var(--success-dark)]">
              <p className="font-bold">Compte professionnel cree</p>
              <p className="mt-2">E-mail : {createdCredentials.email}</p>
              <p>Mot de passe temporaire : <strong>{createdCredentials.password}</strong></p>
              <p className="mt-1 text-xs">Conservez ce mot de passe : il ne sera plus affiche.</p>
            </div>
          )}

          <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <section className="rounded-xl border border-[var(--border)] bg-white">
              <div className="grid gap-3 border-b border-[var(--border)] p-4 md:grid-cols-3">
                <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(search, agenceId, status); }} placeholder="Nom, telephone ou identifiant" className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm" />
                <select value={agenceId} onChange={(event) => { setAgenceId(event.target.value); void loadList(search, event.target.value, status); }} className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm">
                  <option value="">Toutes les agences</option>
                  {agencies.map((agency) => <option key={agency.id} value={agency.id}>{agency.name}</option>)}
                </select>
                <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(search, agenceId, event.target.value); }} className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm">
                  <option value="">Tous les statuts</option>
                  <option value="ACTIVE">Actif</option>
                  <option value="INACTIVE">Inactif</option>
                  <option value="SUSPENDED">Suspendu</option>
                </select>
              </div>
              {loading ? (
                <p className="px-4 py-8 text-sm text-[var(--text-muted)]">Chargement...</p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {agents.map((agent) => (
                    <button type="button" key={agent.id} onClick={() => void openDetails(agent.id)} className="block w-full px-4 py-4 text-left hover:bg-[var(--surface-subtle)]">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-[var(--text-strong)]">{agent.user.firstName} {agent.user.lastName}</p>
                          <p className="mt-1 text-sm text-[var(--text-secondary)]">{agent.matricule} · {agent.agence?.name ?? "Sans agence"}</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${agent.status === "ACTIVE" ? "bg-[var(--success-bg)] text-[var(--success-dark)]" : "bg-[var(--surface-muted)] text-[var(--text-secondary)]"}`}>{agent.status}</span>
                      </div>
                    </button>
                  ))}
                  {agents.length === 0 && <p className="px-4 py-8 text-sm text-[var(--text-muted)]">Aucun agent trouve.</p>}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[var(--border)] bg-white p-6">
              {showForm ? (
                <>
                  <h2 className="text-xl font-bold text-[var(--text-strong)]">{editingId ? "Modifier l'agent" : "Nouvel agent"}</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {([
                      ["firstName", "Prenom", "text"],
                      ["lastName", "Nom", "text"],
                      ["phone", "Telephone", "tel"],
                      ["matricule", "Identifiant professionnel", "text"],
                      ["email", "E-mail professionnel", "email"],
                      ["address", "Adresse", "text"],
                    ] as const).map(([key, label, type]) => (
                      <label key={key} className="text-sm font-bold text-[var(--text-primary)]">
                        {label}
                        <input type={type} value={form[key]} onChange={(event) => setForm((value) => ({ ...value, [key]: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal" />
                      </label>
                    ))}
                    <label className="text-sm font-bold text-[var(--text-primary)] sm:col-span-2">
                      Agence
                      <select value={form.agenceId} onChange={(event) => setForm((value) => ({ ...value, agenceId: event.target.value }))} className="mt-2 h-10 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal">
                        <option value="">Selectionner une agence</option>
                        {agencies.filter((agency) => agency.isActive).map((agency) => <option key={agency.id} value={agency.id}>{agency.name} ({agency.code})</option>)}
                      </select>
                    </label>
                  </div>
                  <div className="mt-5 flex gap-3">
                    <button type="button" onClick={() => void saveAgent()} disabled={loading || form.firstName.trim().length < 2 || form.lastName.trim().length < 2 || !form.agenceId || form.matricule.trim().length < 2} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{editingId ? "Enregistrer" : "Creer"}</button>
                    <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-[var(--border-input)] px-4 py-2.5 text-sm font-bold">Annuler</button>
                  </div>
                </>
              ) : selected ? (
                <>
                  <h2 className="text-xl font-bold text-[var(--text-strong)]">{selected.user.firstName} {selected.user.lastName}</h2>
                  <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                    <p><strong>Matricule :</strong> {selected.matricule}</p>
                    <p><strong>Statut :</strong> {selected.status}</p>
                    <p><strong>E-mail :</strong> {selected.user.email}</p>
                    <p><strong>Telephone :</strong> {selected.user.phone ?? "-"}</p>
                    <p><strong>Adresse :</strong> {selected.address ?? "-"}</p>
                    <p><strong>Agence :</strong> {selected.agence?.name ?? "-"}</p>
                    <p><strong>Creation :</strong> {new Date(selected.createdAt).toLocaleString("fr-FR")}</p>
                    <p><strong>Derniere connexion :</strong> {selected.user.lastLoginAt ? new Date(selected.user.lastLoginAt).toLocaleString("fr-FR") : "Jamais"}</p>
                  </div>
                  {selected.transactions && (
                    <div className="mt-5 border-t border-[var(--border)] pt-5">
                      <p className="font-bold">Dernieres operations ({selected.transactions.length})</p>
                      {selected.transactions.length === 0 ? (
                        <p className="mt-2 text-sm text-[var(--text-muted)]">Aucune operation.</p>
                      ) : selected.transactions.map((transaction) => (
                        <p key={transaction.id} className="mt-2 text-sm">{transaction.reference} · {transaction.type} · {String(transaction.amount)}</p>
                      ))}
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border)] pt-5">
                    <button type="button" onClick={() => startEdit(selected)} className="rounded-lg border border-[var(--border-input)] px-4 py-2.5 text-sm font-bold text-[var(--brand)]">Modifier</button>
                    <button type="button" onClick={() => void setAgentStatus(selected, selected.status !== "ACTIVE")} className={`rounded-lg px-4 py-2.5 text-sm font-bold ${selected.status === "ACTIVE" ? "border border-[var(--danger-border)] text-[var(--danger-dark)]" : "bg-[var(--brand)] text-white"}`}>
                      {selected.status === "ACTIVE" ? "Desactiver" : "Activer"}
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">Selectionnez un agent pour afficher sa fiche.</p>
              )}
              {error && <p role="alert" className="mt-5 text-sm text-[var(--danger-dark)]">{error}</p>}
            </section>
          </div>
        </Container>
      </main>
    </ProtectedSpace>
  );
}
