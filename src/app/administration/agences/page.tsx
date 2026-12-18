"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Container } from "@/components/ui/Container";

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
  institution: { id: string; name: string; slug: string; status: string };
  agents?: Array<{
    id: string;
    matricule: string;
    status: string;
    user: { firstName: string; lastName: string; email: string; phone: string | null };
  }>;
  _count?: { agents: number };
};

type InstitutionOption = { id: string; name: string };

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function AdminAgenciesPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [institutions, setInstitutions] = useState<InstitutionOption[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selected, setSelected] = useState<Agency | null>(null);

  async function request(path: string) {
    return fetch(`${apiBaseUrl}${path}`, { credentials: "include" });
  }

  async function loadList(nextSearch = search, nextStatus = status, nextInstitution = institutionId) {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextStatus) params.set("status", nextStatus);
    if (nextInstitution) params.set("institutionId", nextInstitution);
    const response = await request(`/agencies${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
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
        if (active) {
          setAuthorized(true);
          const institutionsResponse = await request("/institutions?limit=100");
          if (institutionsResponse.ok) {
            const institutionsBody = await institutionsResponse.json() as { data?: { items: InstitutionOption[] } };
            if (active) setInstitutions(institutionsBody.data?.items ?? []);
          }
          const agenciesResponse = await request("/agencies");
          if (agenciesResponse.ok) {
            const agenciesBody = await agenciesResponse.json() as { data?: { items: Agency[] } };
            if (active) setAgencies(agenciesBody.data?.items ?? []);
          }
          if (active) setLoading(false);
        }
      })
      .catch(() => {
        if (active) router.replace("/connexion");
      });
    return () => { active = false; };
  }, [router]);

  async function openDetails(id: string) {
    setError("");
    const response = await request(`/agencies/${id}`);
    const body = await response.json().catch(() => null) as { data?: Agency; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) {
      setError(body?.error?.message ?? "Agence introuvable.");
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
              <h1 className="mt-1 text-3xl font-bold text-[var(--text-strong)]">Agences</h1>
            </div>
          </div>

          {!authorized ? (
            <p className="mt-8 text-sm text-[var(--text-secondary)]">Verification de la session...</p>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <section className="rounded-xl border border-[var(--border)] bg-white">
                <div className="grid gap-3 border-b border-[var(--border)] p-4 md:grid-cols-3">
                  <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(search, status, institutionId); }} placeholder="Nom, code ou ville" className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm" />
                  <select value={institutionId} onChange={(event) => { setInstitutionId(event.target.value); void loadList(search, status, event.target.value); }} className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm">
                    <option value="">Toutes les institutions</option>
                    {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}
                  </select>
                  <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(search, event.target.value, institutionId); }} className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm">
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
                            <p className="mt-1 text-sm text-[var(--text-secondary)]">{agency.code} · {agency.institution.name}</p>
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
                {selected ? (
                  <>
                    <h2 className="text-xl font-bold text-[var(--text-strong)]">{selected.name}</h2>
                    <p className="mt-1 text-sm text-[var(--brand)]">{selected.institution.name}</p>
                    <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                      <p><strong>Code :</strong> {selected.code}</p>
                      <p><strong>Statut :</strong> {selected.isActive ? "Active" : "Inactive"}</p>
                      <p><strong>Adresse :</strong> {selected.address ?? "-"}</p>
                      <p><strong>Ville :</strong> {selected.city ?? "-"}</p>
                      <p><strong>Telephone :</strong> {selected.phone ?? "-"}</p>
                      <p><strong>Institution :</strong> {selected.institution.name}</p>
                      <p><strong>Statut institution :</strong> {selected.institution.status}</p>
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
                  </>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">Selectionnez une agence pour afficher ses details.</p>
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
