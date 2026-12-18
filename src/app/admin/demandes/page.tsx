"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { logout } from "@/lib/auth";
import { Container } from "@/components/ui/Container";

type Registration = {
  id: string;
  denomination: string;
  sigle: string | null;
  adresse: string;
  ville: string;
  pays: string | null;
  emailContact: string;
  telephoneContact: string;
  nomResponsable: string;
  fonctionResponsable: string | null;
  siteWeb: string | null;
  message: string | null;
  statut: "PENDING" | "APPROVED" | "REJECTED";
  dateDecision: string | null;
  motifRejet: string | null;
  createdAt: string;
  institution: { id: string; name: string; slug: string; status: string } | null;
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api")
  .replace(/\/$/, "");

export default function AdminRegistrationsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [selected, setSelected] = useState<Registration | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  async function request(path: string, options: RequestInit = {}) {
    return fetch(`${apiBaseUrl}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
    });
  }

  useEffect(() => {
    let active = true;

    fetch(`${apiBaseUrl}/auth/me`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) {
          if (active) router.replace("/connexion");
          return;
        }

        const body = await response.json() as {
          data?: { platformRole?: string };
        };

        if (body.data?.platformRole !== "SUPER_ADMIN") {
          if (active) router.replace("/institution");
          return;
        }

        if (active) {
          setAuthorized(true);
          const listResponse = await request("/registrations").catch(() => null);
          if (listResponse?.ok) {
            const listBody = await listResponse.json().catch(() => null) as
              | { data?: { items: Registration[] } }
              | null;
            if (active) setRegistrations(listBody?.data?.items ?? []);
          }
        }
      })
      .catch(() => {
        if (active) router.replace("/connexion");
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function loadList(nextStatus = status) {
    setLoading(true);
    setError("");

    const query = nextStatus ? `?status=${encodeURIComponent(nextStatus)}` : "";
    const response = await request(`/registrations${query}`).catch(() => null);

    if (!response) {
      setError("Impossible de joindre l'API.");
      setLoading(false);
      return;
    }

    const body = await response.json().catch(() => null) as
      | { data?: { items: Registration[] }; error?: { message?: string } }
      | null;

    if (!response.ok) {
      setError(body?.error?.message ?? "Acces admin refuse.");
      setAuthorized(false);
      setLoading(false);
      return;
    }

    setAuthorized(true);
    setRegistrations(body?.data?.items ?? []);
    setLoading(false);
  }

  async function openDetails(id: string) {
    setError("");
    const response = await request(`/registrations/${id}`);
    const body = await response.json().catch(() => null) as
      | { data?: Registration; error?: { message?: string } }
      | null;

    if (!response.ok || !body?.data) {
      setError(body?.error?.message ?? "Demande introuvable.");
      return;
    }

    setSelected(body.data);
  }

  async function approve() {
    if (!selected) return;
    setLoading(true);
    setError("");

    const response = await request(`/registrations/${selected.id}/approve`, {
      method: "POST",
      body: "{}",
    });
    const body = await response.json().catch(() => null) as
      | { data?: unknown; error?: { message?: string } }
      | null;

    if (!response.ok) {
      setError(body?.error?.message ?? "Approbation impossible.");
      setLoading(false);
      return;
    }

    await loadList(status);
    setSelected(null);
    setLoading(false);
  }

  async function reject() {
    if (!selected) return;
    setLoading(true);
    setError("");

    const response = await request(`/registrations/${selected.id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason: rejectReason }),
    });
    const body = await response.json().catch(() => null) as
      | { data?: unknown; error?: { message?: string } }
      | null;

    if (!response.ok) {
      setError(body?.error?.message ?? "Rejet impossible.");
      setLoading(false);
      return;
    }

    await loadList(status);
    setSelected(null);
    setRejectReason("");
    setLoading(false);
  }

  async function disconnect() {
    await logout();
    router.replace("/connexion");
  }

  return (
    <>
      <main className="min-h-[70vh] bg-[var(--canvas)] py-10 sm:py-14">
        <Container>
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-3xl font-bold text-[var(--text-strong)]">Demandes d&apos;inscription</h1>
            {authorized && (
              <button type="button" onClick={() => void disconnect()} className="rounded-lg border border-[var(--border-input)] bg-white px-4 py-2.5 text-sm font-bold text-[var(--brand)]">
                Se deconnecter
              </button>
            )}
          </div>

          {!authorized ? (
            <p className="mt-8 text-sm text-[var(--text-secondary)]">Verification de la session...</p>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="rounded-xl border border-[var(--border)] bg-white">
                <div className="flex items-center gap-3 border-b border-[var(--border)] p-4">
                  <select
                    value={status}
                    onChange={(event) => {
                      setStatus(event.target.value);
                      void loadList(event.target.value);
                    }}
                    className="h-10 rounded-lg border border-[var(--border-input)] px-3 text-sm"
                  >
                    <option value="">Tous les statuts</option>
                    <option value="PENDING">En attente</option>
                    <option value="APPROVED">Approuvees</option>
                    <option value="REJECTED">Rejetees</option>
                  </select>
                </div>

                <div className="divide-y divide-[var(--border)]">
                  {registrations.map((registration) => (
                    <button
                      type="button"
                      key={registration.id}
                      onClick={() => void openDetails(registration.id)}
                      className="block w-full px-4 py-4 text-left hover:bg-[var(--surface-subtle)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-[var(--text-strong)]">{registration.denomination}</p>
                          <p className="mt-1 text-sm text-[var(--text-secondary)]">{registration.emailContact}</p>
                        </div>
                        <span className="text-xs font-bold text-[var(--text-muted)]">{registration.statut}</span>
                      </div>
                    </button>
                  ))}
                  {registrations.length === 0 && (
                    <p className="px-4 py-8 text-sm text-[var(--text-muted)]">Aucune demande trouvee.</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-white p-6">
                {selected ? (
                  <>
                    <h2 className="text-xl font-bold text-[var(--text-strong)]">{selected.denomination}</h2>
                    <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                      <p><strong>Sigle :</strong> {selected.sigle ?? "-"}</p>
                      <p><strong>Statut :</strong> {selected.statut}</p>
                      <p><strong>Responsable :</strong> {selected.nomResponsable}</p>
                      <p><strong>Fonction :</strong> {selected.fonctionResponsable ?? "-"}</p>
                      <p><strong>E-mail :</strong> {selected.emailContact}</p>
                      <p><strong>Telephone :</strong> {selected.telephoneContact}</p>
                      <p><strong>Adresse :</strong> {selected.adresse}</p>
                      <p><strong>Ville/pays :</strong> {selected.ville}, {selected.pays ?? "-"}</p>
                      <p className="sm:col-span-2"><strong>Site web :</strong> {selected.siteWeb ?? "-"}</p>
                      <p className="sm:col-span-2"><strong>Message :</strong> {selected.message ?? "-"}</p>
                      {selected.motifRejet && <p className="sm:col-span-2"><strong>Motif du rejet :</strong> {selected.motifRejet}</p>}
                      {selected.institution && <p className="sm:col-span-2"><strong>Institution creee :</strong> {selected.institution.name} ({selected.institution.slug})</p>}
                    </div>

                    {selected.statut === "PENDING" && (
                      <div className="mt-6 border-t border-[var(--border)] pt-5">
                        <button type="button" onClick={() => void approve()} disabled={loading} className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
                          Approuver
                        </button>
                        <label className="mt-5 block text-sm font-bold text-[var(--text-primary)]">
                          Motif du rejet
                          <textarea value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-[var(--border-input)] px-3 py-2 font-normal" />
                        </label>
                        <button type="button" onClick={() => void reject()} disabled={loading || rejectReason.trim().length < 10} className="mt-3 rounded-lg border border-[var(--danger-border)] px-4 py-2.5 text-sm font-bold text-[var(--danger-dark)] disabled:cursor-not-allowed disabled:opacity-50">
                          Rejeter
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">Selectionnez une demande pour afficher ses details.</p>
                )}
                {error && <p role="alert" className="mt-5 text-sm text-[var(--danger-dark)]">{error}</p>}
              </div>
            </div>
          )}
        </Container>
      </main>
    </>
  );
}
