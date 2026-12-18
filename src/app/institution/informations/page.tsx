"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Container } from "@/components/ui/Container";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";

type InstitutionDetails = {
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
  demandeInscription: {
    sigle: string | null;
    nomResponsable: string;
    fonctionResponsable: string | null;
  } | null;
  memberships: Array<{
    user: { id: string; email: string; firstName: string; lastName: string };
    role: { code: string; name: string };
  }>;
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

export default function InstitutionInformationsPage() {
  const [institution, setInstitution] = useState<InstitutionDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${apiBaseUrl}/institution/me`, { credentials: "include" })
      .then(async (response) => {
        const body = await response.json().catch(() => null) as { data?: InstitutionDetails; error?: { message?: string } } | null;
        if (!active) return;
        if (!response.ok || !body?.data) {
          setError(body?.error?.message ?? "Impossible de charger les informations.");
          setLoading(false);
          return;
        }
        setInstitution(body.data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Impossible de joindre l'API.");
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <ProtectedSpace roleCode="RESPONSABLE_IMF">
      <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
        <Container>
          {loading ? (
            <p className="text-sm text-slate-500">Chargement des informations generales...</p>
          ) : error ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>
          ) : institution ? (
            <>
              <div>
                <p className="text-sm font-bold text-[var(--brand)]">Mon institution</p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Informations generales</h1>
              </div>

              <section className="mt-7 rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 pb-6">
                  {institution.logoUrl ? (
                    <Image src={institution.logoUrl} alt={`Logo ${institution.name}`} width={72} height={72} className="h-[72px] w-[72px] rounded-xl border border-slate-200 object-contain" unoptimized />
                  ) : (
                    <div className="grid h-[72px] w-[72px] place-items-center rounded-xl bg-[var(--brand-soft)] text-xl font-bold text-[var(--brand)]">
                      {(institution.demandeInscription?.sigle ?? institution.name.slice(0, 2)).slice(0, 3)}
                    </div>
                  )}
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{institution.name}</h2>
                    <p className="mt-1 text-sm text-slate-500">{institution.demandeInscription?.sigle ?? institution.slug}</p>
                    <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${institution.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {institution.status}
                    </span>
                  </div>
                </div>

                <dl className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  <div><dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Denomination</dt><dd className="mt-2 text-sm font-bold text-slate-800">{institution.name}</dd></div>
                  <div><dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Sigle</dt><dd className="mt-2 text-sm font-bold text-slate-800">{institution.demandeInscription?.sigle ?? "-"}</dd></div>
                  <div><dt className="text-xs font-bold uppercase tracking-wide text-slate-400">E-mail</dt><dd className="mt-2 text-sm font-bold text-slate-800">{institution.email}</dd></div>
                  <div><dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Telephone</dt><dd className="mt-2 text-sm font-bold text-slate-800">{institution.phone ?? "-"}</dd></div>
                  <div><dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Adresse</dt><dd className="mt-2 text-sm font-bold text-slate-800">{institution.address ?? "-"}</dd></div>
                  <div><dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Ville</dt><dd className="mt-2 text-sm font-bold text-slate-800">{institution.city ?? "-"}</dd></div>
                  <div className="sm:col-span-2 xl:col-span-3"><dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Date de creation</dt><dd className="mt-2 text-sm font-bold text-slate-800">{new Date(institution.createdAt).toLocaleString("fr-FR")}</dd></div>
                </dl>
              </section>

              <section className="mt-5 rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-slate-900">Responsable de l&apos;institution</h2>
                {institution.demandeInscription ? (
                  <div className="mt-4 rounded-lg bg-slate-50 p-4">
                    <p className="font-bold text-slate-800">{institution.demandeInscription.nomResponsable}</p>
                    <p className="mt-1 text-sm text-slate-500">{institution.demandeInscription.fonctionResponsable ?? "Fonction non renseignee"}</p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">Responsable non renseigne.</p>
                )}
                {institution.memberships.map((membership) => (
                  <div key={membership.user.id} className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm">
                    <div>
                      <p className="font-bold text-slate-800">{membership.user.firstName} {membership.user.lastName}</p>
                      <p className="mt-1 text-slate-500">{membership.user.email}</p>
                    </div>
                    <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-bold text-[var(--brand)]">{membership.role.name}</span>
                  </div>
                ))}
              </section>
            </>
          ) : null}
        </Container>
      </main>
    </ProtectedSpace>
  );
}
