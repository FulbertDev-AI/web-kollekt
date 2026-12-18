"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Container } from "@/components/ui/Container";

type Agent = {
  id: string;
  matricule: string;
  address: string | null;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  createdAt: string;
  institution: { id: string; name: string; slug: string; status: string };
  agence: { id: string; name: string; code: string; isActive: boolean } | null;
  user: { id: string; email: string; firstName: string; lastName: string; phone: string | null; status: string; lastLoginAt?: string | null };
  transactions?: Array<{ id: string; reference: string; type: string; amount: string; status: string }>;
};

type Option = { id: string; name: string };
const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function AdminAgentsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [agenceId, setAgenceId] = useState("");
  const [status, setStatus] = useState("");
  const [institutions, setInstitutions] = useState<Option[]>([]);
  const [agencies, setAgencies] = useState<Option[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selected, setSelected] = useState<Agent | null>(null);

  async function request(path: string) {
    return fetch(`${apiBaseUrl}${path}`, { credentials: "include" });
  }

  async function loadList(nextSearch = search, nextInstitution = institutionId, nextAgency = agenceId, nextStatus = status) {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextInstitution) params.set("institutionId", nextInstitution);
    if (nextAgency) params.set("agenceId", nextAgency);
    if (nextStatus) params.set("status", nextStatus);
    const response = await request(`/agents${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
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
        const [institutionsResponse, agenciesResponse, agentsResponse] = await Promise.all([
          request("/institutions?limit=100"),
          request("/agencies?limit=100"),
          request("/agents"),
        ]);
        if (institutionsResponse.ok) {
          const institutionsBody = await institutionsResponse.json() as { data?: { items: Option[] } };
          if (active) setInstitutions(institutionsBody.data?.items ?? []);
        }
        if (agenciesResponse.ok) {
          const agenciesBody = await agenciesResponse.json() as { data?: { items: Option[] } };
          if (active) setAgencies(agenciesBody.data?.items ?? []);
        }
        if (agentsResponse.ok) {
          const agentsBody = await agentsResponse.json() as { data?: { items: Agent[] } };
          if (active) setAgents(agentsBody.data?.items ?? []);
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
    const response = await request(`/agents/${id}`);
    const body = await response.json().catch(() => null) as { data?: Agent; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) {
      setError(body?.error?.message ?? "Agent introuvable.");
      return;
    }
    setSelected(body.data);
  }

  return (
    <>
      <main className="min-h-[70vh] bg-[var(--canvas)] py-10 sm:py-14">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--brand)]">Administration centrale</p>
              <h1 className="mt-1 text-3xl font-bold text-[var(--text-strong)]">Agents collecteurs</h1>
            </div>
          </div>

          {!authorized ? (
            <p className="mt-8 text-sm text-[var(--text-secondary)]">Verification de la session...</p>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <section className="rounded-xl border border-[var(--border)] bg-white">
                <div className="grid gap-3 border-b border-[var(--border)] p-4 md:grid-cols-2 xl:grid-cols-4">
                  <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(search, institutionId, agenceId, status); }} placeholder="Nom, telephone ou identifiant" className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm" />
                  <select value={institutionId} onChange={(event) => { setInstitutionId(event.target.value); void loadList(search, event.target.value, agenceId, status); }} className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm">
                    <option value="">Toutes les institutions</option>
                    {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}
                  </select>
                  <select value={agenceId} onChange={(event) => { setAgenceId(event.target.value); void loadList(search, institutionId, event.target.value, status); }} className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm">
                    <option value="">Toutes les agences</option>
                    {agencies.map((agency) => <option key={agency.id} value={agency.id}>{agency.name}</option>)}
                  </select>
                  <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(search, institutionId, agenceId, event.target.value); }} className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm">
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
                            <p className="mt-1 text-sm text-[var(--text-secondary)]">{agent.matricule} · {agent.institution.name} · {agent.agence?.name ?? "Sans agence"}</p>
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
                {selected ? (
                  <>
                    <h2 className="text-xl font-bold text-[var(--text-strong)]">{selected.user.firstName} {selected.user.lastName}</h2>
                    <p className="mt-1 text-sm text-[var(--brand)]">{selected.institution.name}</p>
                    <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                      <p><strong>Matricule :</strong> {selected.matricule}</p>
                      <p><strong>Statut :</strong> {selected.status}</p>
                      <p><strong>E-mail :</strong> {selected.user.email}</p>
                      <p><strong>Telephone :</strong> {selected.user.phone ?? "-"}</p>
                      <p><strong>Adresse :</strong> {selected.address ?? "-"}</p>
                      <p><strong>Agence :</strong> {selected.agence?.name ?? "-"}</p>
                      <p><strong>Code agence :</strong> {selected.agence?.code ?? "-"}</p>
                      <p><strong>Creation :</strong> {new Date(selected.createdAt).toLocaleString("fr-FR")}</p>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">Selectionnez un agent pour afficher ses details.</p>
                )}
                {error && <p role="alert" className="mt-5 text-sm text-[var(--danger-dark)]">{error}</p>}
              </section>
            </div>
          )}
        </Container>
      </main>
    </>
  );
}
