"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";

export default function InscriptionInstitutionPage() {
  const [prepared, setPrepared] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPrepared(true);
  }

  return (
    <>
      <Header />
      <main className="bg-[var(--canvas)] py-12 sm:py-16">
        <Container>
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand)]"><ArrowLeft size={16} /> Retour à l&apos;accueil</Link>
          <div className="mx-auto mt-8 max-w-4xl">
            {prepared ? (
              <div className="rounded-2xl border border-[var(--success-border)] bg-white p-8 text-center shadow-[0_12px_40px_rgba(15,46,38,0.07)] sm:p-12">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--success-bg)] text-[var(--success-dark)]"><CheckCircle2 size={28} /></div>
                <h1 className="mt-6 text-3xl font-bold text-[var(--text-strong)]">Demande préparée</h1>
                <p className="mx-auto mt-4 max-w-xl leading-7 text-[var(--text-secondary)]">Cette page a préparé vos informations dans votre navigateur. Aucun envoi ni aucune activation d&apos;institution n&apos;est effectué : un service d&apos;inscription devra être relié avant mise en production.</p>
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
                    ["Sigle de l'institution", "institutionAcronym", "text", true],
                    ["Nom du responsable", "responsibleLastName", "text", true],
                    ["Prénom du responsable", "responsibleFirstName", "text", true],
                    ["Fonction du demandeur", "position", "text", true],
                    ["Adresse e-mail professionnelle", "email", "email", true],
                    ["Numéro de téléphone", "phone", "tel", true],
                    ["Ville", "city", "text", true],
                    ["Pays", "country", "text", true],
                    ["Site web (facultatif)", "website", "url", false],
                  ].map(([label, name, type, required]) => (
                    <label key={String(name)} className="text-sm font-bold text-[var(--text-primary)]">{String(label)}<input required={Boolean(required)} name={String(name)} type={String(type)} className="mt-2 h-11 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal outline-none focus:border-[var(--brand)]" /></label>
                  ))}
                  <label className="text-sm font-bold text-[var(--text-primary)] sm:col-span-2">Message complémentaire<textarea name="message" rows={5} className="mt-2 w-full resize-y rounded-lg border border-[var(--border-input)] px-3 py-3 font-normal outline-none focus:border-[var(--brand)]" /></label>
                  <div className="sm:col-span-2">
                    <button type="submit" className="inline-flex min-w-52 items-center justify-center rounded-lg bg-[var(--brand)] px-5 py-3.5 text-sm font-bold text-white hover:bg-[var(--brand-dark)]">
                      Envoyer ma demande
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
