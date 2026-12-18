"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Search, UserRound } from "lucide-react";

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
  institution: { id: string; name: string; slug: string; status: string };
  savingsAccounts?: Array<{ id: string; accountNumber: string; balance: string; status: string }>;
  notifications?: Array<{ id: string; title: string }>;
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function AdminSaversPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [savers, setSavers] = useState<Saver[]>([]);
  const [selected, setSelected] = useState<Saver | null>(null);
  const [institutions, setInstitutions] = useState<Array<{ id: string; name: string }>>([]);
  const [institutionId, setInstitutionId] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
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
    if (status) params.set("status", status);
    const response = await request(`/epargnants${params.size ? `?${params.toString()}` : ""}`).catch(() => null);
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
        const [institutionsResponse, saversResponse] = await Promise.all([
          request("/institutions?limit=100"),
          request("/epargnants"),
        ]);
        if (institutionsResponse.ok) {
          const institutionsBody = await institutionsResponse.json() as { data?: { items: Array<{ id: string; name: string }> } };
          if (active) setInstitutions(institutionsBody.data?.items ?? []);
        }
        if (saversResponse.ok) {
          const saversBody = await saversResponse.json() as { data?: { items: Saver[] } };
          if (active) setSavers(saversBody.data?.items ?? []);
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
    const response = await request(`/epargnants/${id}`);
    const body = await response.json().catch(() => null) as { data?: Saver; error?: { message?: string } } | null;
    if (!response.ok || !body?.data) setError(body?.error?.message ?? "Epargnant introuvable.");
    else setSelected(body.data);
  }

  return (
    <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
      <Container>
        <div>
          <p className="text-sm font-bold text-[var(--brand)]">Suivi global</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Epargnants</h1>
          <p className="mt-2 text-sm text-slate-500">Consultez les dossiers des epargnants de toutes les institutions.</p>
        </div>

        {!authorized ? (
          <p className="mt-8 text-sm text-slate-500">Verification de la session...</p>
        ) : (
          <div className="mt-7 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-3">
                <div className="relative">
                  <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadList(); }} placeholder="Nom ou reference" className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm" />
                </div>
                <select value={institutionId} onChange={(event) => { setInstitutionId(event.target.value); void loadList(); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">
                  <option value="">Toutes les institutions</option>
                  {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}
                </select>
                <select value={status} onChange={(event) => { setStatus(event.target.value); void loadList(); }} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">
                  <option value="">Tous les statuts</option>
                  <option value="ACTIVE">Actif</option>
                  <option value="INACTIVE">Inactif</option>
                  <option value="BLOCKED">Bloque</option>
                </select>
              </div>
              {loading ? <p className="px-5 py-10 text-sm text-slate-500">Chargement...</p> : savers.length === 0 ? <p className="px-5 py-10 text-sm text-slate-500">Aucun epargnant trouve.</p> : (
                <div className="divide-y divide-slate-100">
                  {savers.map((saver) => (
                    <button type="button" key={saver.id} onClick={() => void openDetails(saver.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
                      <div className="grid h-10 w-10 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]"><UserRound size={18} /></div>
                      <div className="min-w-0 flex-1"><p className="font-bold text-slate-900">{saver.firstName} {saver.lastName}</p><p className="mt-1 truncate text-xs text-slate-500">{saver.clientCode} · {saver.institution.name}</p></div>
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
                  <p className="mt-1 text-sm text-slate-500">{selected.institution.name}</p>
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
        )}
      </Container>
    </main>
  );
}
