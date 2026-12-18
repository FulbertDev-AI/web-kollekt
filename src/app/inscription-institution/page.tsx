"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { postRegistration } from "@/lib/api";

export default function InscriptionInstitutionPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setFieldErrors({});

    const form = new FormData(event.currentTarget);
    const result = await postRegistration({
      institutionName: String(form.get("institutionName") ?? ""),
      institutionAcronym: String(form.get("institutionAcronym") ?? ""),
      address: String(form.get("address") ?? ""),
      city: String(form.get("city") ?? ""),
      country: String(form.get("country") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      responsibleFirstName: String(form.get("responsibleFirstName") ?? ""),
      responsibleLastName: String(form.get("responsibleLastName") ?? ""),
      position: String(form.get("position") ?? ""),
      website: String(form.get("website") ?? ""),
      message: String(form.get("message") ?? ""),
    });

    setLoading(false);

    if (!result.ok) {
      setError(result.message);
      setFieldErrors(Object.fromEntries(result.issues.map((issue) => [issue.field, issue.message])));
      return;
    }

    setSubmitted(true);
  }

  return (
    <>
      <Header />
      <main className="bg-[var(--canvas)] py-12 sm:py-16">
        <Container>
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand)]"><ArrowLeft size={16} /> Retour à l&apos;accueil</Link>
          <div className="mx-auto mt-8 max-w-4xl">
            {submitted ? (
              <div className="rounded-2xl border border-[var(--success-border)] bg-white p-8 text-center shadow-[0_12px_40px_rgba(15,46,38,0.07)] sm:p-12">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--success-bg)] text-[var(--success-dark)]"><CheckCircle2 size={28} /></div>
                <h1 className="mt-6 text-3xl font-bold text-[var(--text-strong)]">Demande enregistrée</h1>
                <p className="mx-auto mt-4 max-w-xl leading-7 text-[var(--text-secondary)]">Votre demande a été enregistrée avec le statut en attente. Elle sera examinée par l&apos;administration générale de KOLLEKT.</p>
                <Link href="/" className="mt-7 inline-flex rounded-lg bg-[var(--brand)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-dark)]">Retourner à l&apos;accueil</Link>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-[0_12px_40px_rgba(15,46,38,0.07)]">
                <div className="border-b border-[var(--border)] px-6 py-8 sm:px-10">
                  <h1 className="mt-3 text-3xl font-bold text-[var(--text-strong)]">Inscrire mon institution</h1>
                  <p className="mt-3 max-w-2xl leading-7 text-[var(--text-secondary)]">Cette demande constitue une prise de contact préalable à l&apos;étude d&apos;une installation dédiée à votre institution.</p>
                </div>
                <form onSubmit={submit} className="grid gap-5 px-6 py-8 sm:grid-cols-2 sm:px-10">
                  {[
                    ["Nom officiel de l'institution", "institutionName", "text", true],
                    ["Sigle de l'institution", "institutionAcronym", "text", false],
                    ["Adresse", "address", "text", true],
                    ["Nom du responsable", "responsibleLastName", "text", true],
                    ["Prénom du responsable", "responsibleFirstName", "text", true],
                    ["Fonction du demandeur", "position", "text", true],
                    ["Adresse e-mail professionnelle", "email", "email", true],
                    ["Numéro de téléphone", "phone", "tel", true],
                    ["Ville", "city", "text", true],
                    ["Pays", "country", "text", true],
                    ["Site web (facultatif)", "website", "url", false],
                  ].map(([label, name, type, required]) => (
                    <label key={String(name)} className="text-sm font-bold text-[var(--text-primary)]">{String(label)}
                      <input required={Boolean(required)} name={String(name)} type={String(type)} aria-invalid={Boolean(fieldErrors[String(name)])} className="mt-2 h-11 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal outline-none focus:border-[var(--brand)]" />
                      {fieldErrors[String(name)] && <span className="mt-1 block text-xs font-normal text-[var(--danger-dark)]">{fieldErrors[String(name)]}</span>}
                    </label>
                  ))}
                  <label className="text-sm font-bold text-[var(--text-primary)] sm:col-span-2">Message complémentaire<textarea name="message" rows={5} className="mt-2 w-full resize-y rounded-lg border border-[var(--border-input)] px-3 py-3 font-normal outline-none focus:border-[var(--brand)]" /></label>
                  {error && <p role="alert" className="sm:col-span-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-dark)]">{error}</p>}
                  <div className="sm:col-span-2">
                    <button disabled={loading} type="submit" className="inline-flex min-w-52 items-center justify-center rounded-lg bg-[var(--brand)] px-5 py-3.5 text-sm font-bold text-white hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-70">
                      {loading ? "Envoi en cours..." : "Envoyer ma demande"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
