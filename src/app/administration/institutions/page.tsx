"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Container } from "@/components/ui/Container";

type Institution = {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  logoUrl: string | null;
  status: "PENDING" | "ACTIVE" | "SUSPENDED" | "REJECTED";
  createdAt: string;
  updatedAt: string;
  demandeInscription?: { sigle: string | null; nomResponsable: string; fonctionResponsable: string | null } | null;
  memberships?: Array<{
    user: { id: string; email: string; firstName: string; lastName: string; phone: string | null };
    role: { code: string; name: string };
  }>;
  auditLogs?: Array<{
    id: string;
    action: string;
    details: unknown;
    createdAt: string;
  }>;
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function InstitutionsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [selected, setSelected] = useState<Institution | null>(null);
  const [reason, setReason] = useState("");
  const [confirmSuspend, setConfirmSuspend] = useState(false);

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
    const response = await request(`/institutions${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }
    const body = await response.json().catch(() => null) as { data?: { items: Institution[] }; error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Acces refuse.");
      setLoading(false);
      return;
    }
    setInstitutions(body?.data?.items ?? []);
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
          const listResponse = await request("/institutions").catch(() => null);
          if (listResponse?.ok) {
            const listBody = await listResponse.json().catch(() => null) as
              | { data?: { items: Institution[] } }
              | null;
            if (active) setInstitutions(listBody?.data?.items ?? []);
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
    const response = await request(`/institutions/${id}`);
    const body = await response.json().catch(() => null) as { data?: Institution; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) {
      setError(body?.error?.message ?? "Institution introuvable.");
      return;
    }
    setSelected(body.data);
  }

  async function activate(id: string) {
    if (!window.confirm("Confirmer l activation de cette institution ?")) return;
    setLoading(true);
    setError("");
    const response = await request(`/institutions/${id}/activate`, { method: "POST", body: "{}" });
    const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Activation impossible.");
      setLoading(false);
      return;
    }
    await loadList();
    await openDetails(id);
    setLoading(false);
  }

  async function suspend(id: string) {
    if (!confirmSuspend) return;
    setLoading(true);
    setError("");
    const response = await request(`/institutions/${id}/suspend`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    if (!response.ok) {
      setError(body?.error?.message ?? "Suspension impossible.");
      setLoading(false);
      return;
    }
    setConfirmSuspend(false);
    setReason("");
    await loadList();
    await openDetails(id);
    setLoading(false);
  }

  return (
    <>
      <main className="min-h-[70vh] bg-[var(--canvas)] py-10 sm:py-14">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--brand)]">Administration centrale</p>
              <h1 className="mt-1 text-3xl font-bold text-[var(--text-strong)]">Institutions</h1>
            </div>
          </div>

          {!authorized ? (
            <p className="mt-8 text-sm text-[var(--text-secondary)]">Verification de la session...</p>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <section className="rounded-xl border border-[var(--border)] bg-white">
                <div className="grid gap-3 border-b border-[var(--border)] p-4 sm:grid-cols-[1fr_170px]">
                  <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(search, status); }} placeholder="Nom, sigle ou e-mail" className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm" />
                  <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(search, event.target.value); }} className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm">
                    <option value="">Tous les statuts</option>
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspendue</option>
                    <option value="PENDING">En attente</option>
                    <option value="REJECTED">Rejetee</option>
                  </select>
                </div>
                {loading ? (
                  <p className="px-4 py-8 text-sm text-[var(--text-muted)]">Chargement...</p>
                ) : (
                  <div className="divide-y divide-[var(--border)]">
                    {institutions.map((institution) => (
                      <button type="button" key={institution.id} onClick={() => void openDetails(institution.id)} className="block w-full px-4 py-4 text-left hover:bg-[var(--surface-subtle)]">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-bold text-[var(--text-strong)]">{institution.name}</p>
                            <p className="mt-1 text-sm text-[var(--text-secondary)]">{institution.demandeInscription?.sigle ?? institution.slug} · {institution.email}</p>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${institution.status === "ACTIVE" ? "bg-[var(--success-bg)] text-[var(--success-dark)]" : institution.status === "SUSPENDED" ? "bg-[var(--danger-bg)] text-[var(--danger-dark)]" : "bg-[var(--surface-muted)] text-[var(--text-secondary)]"}`}>{institution.status}</span>
                        </div>
                      </button>
                    ))}
                    {institutions.length === 0 && <p className="px-4 py-8 text-sm text-[var(--text-muted)]">Aucune institution trouvee.</p>}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-[var(--border)] bg-white p-6">
                {selected ? (
                  <>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-[var(--text-strong)]">{selected.name}</h2>
                        <p className="mt-1 text-sm text-[var(--text-secondary)]">{selected.demandeInscription?.sigle ?? selected.slug}</p>
                      </div>
                      <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-bold text-[var(--brand)]">{selected.status}</span>
                    </div>
                    <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                      <p><strong>E-mail :</strong> {selected.email}</p>
                      <p><strong>Telephone :</strong> {selected.phone ?? "-"}</p>
                      <p><strong>Adresse :</strong> {selected.address ?? "-"}</p>
                      <p><strong>Ville :</strong> {selected.city ?? "-"}</p>
                      <p><strong>Creation :</strong> {new Date(selected.createdAt).toLocaleString("fr-FR")}</p>
                      <p><strong>Derniere mise a jour :</strong> {new Date(selected.updatedAt).toLocaleString("fr-FR")}</p>
                    </div>

                    {selected.demandeInscription && (
                      <div className="mt-5 rounded-lg bg-[var(--surface-subtle)] p-4 text-sm">
                        <p className="font-bold text-[var(--text-strong)]">Responsable</p>
                        <p className="mt-2">{selected.demandeInscription.nomResponsable}</p>
                        <p>{selected.demandeInscription.fonctionResponsable ?? "Fonction non renseignee"}</p>
                      </div>
                    )}
                    {selected.memberships && selected.memberships.length > 0 && (
                      <div className="mt-4 text-sm">
                        <p className="font-bold text-[var(--text-strong)]">Comptes institutionnels</p>
                        {selected.memberships.map((membership) => (
                          <p key={membership.user.id} className="mt-2">{membership.user.firstName} {membership.user.lastName} · {membership.user.email} · {membership.role.name}</p>
                        ))}
                      </div>
                    )}

                    {selected.auditLogs && selected.auditLogs.length > 0 && (
                      <div className="mt-5 border-t border-[var(--border)] pt-5">
                        <p className="font-bold text-[var(--text-strong)]">Historique de statut</p>
                        <div className="mt-3 space-y-2">
                          {selected.auditLogs.map((log) => (
                            <div key={log.id} className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm">
                              <p className="font-bold">{log.action}</p>
                              <p className="text-[var(--text-muted)]">{new Date(log.createdAt).toLocaleString("fr-FR")}</p>
                              {typeof log.details === "object" && log.details !== null && "reason" in log.details && <p className="mt-1">{String((log.details as { reason?: unknown }).reason)}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border)] pt-5">
                      {selected.status !== "ACTIVE" && (
                        <button type="button" onClick={() => void activate(selected.id)} disabled={loading} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">Activer</button>
                      )}
                      {selected.status !== "SUSPENDED" && (
                        <button type="button" onClick={() => { setReason(""); setConfirmSuspend(true); }} disabled={loading} className="rounded-lg border border-[var(--danger-border)] px-4 py-2.5 text-sm font-bold text-[var(--danger-dark)]">Suspendre</button>
                      )}
                    </div>

                    {confirmSuspend && (
                      <div className="mt-5 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4">
                        <p className="font-bold text-[var(--danger-dark)]">Confirmer la suspension</p>
                        <label className="mt-3 block text-sm font-bold">
                          Motif obligatoire
                          <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-[var(--danger-border)] px-3 py-2 font-normal" />
                        </label>
                        <div className="mt-3 flex gap-3">
                          <button type="button" onClick={() => void suspend(selected.id)} disabled={reason.trim().length < 10} className="rounded-lg bg-[var(--danger-dark)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Confirmer la suspension</button>
                          <button type="button" onClick={() => setConfirmSuspend(false)} className="rounded-lg border border-[var(--border-input)] bg-white px-4 py-2 text-sm font-bold">Annuler</button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">Selectionnez une institution pour afficher sa fiche.</p>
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
