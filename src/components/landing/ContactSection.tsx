"use client";

import { FormEvent, useState } from "react";
import { Send } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function ContactSection() {
  const [sent, setSent] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <section id="contact" className="scroll-mt-20 border-t border-[var(--border)] bg-[var(--surface-cool)] py-14 sm:py-16 lg:py-20">
      <Container className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr]">
        <div>
          <SectionHeading title="Échangeons sur les besoins de votre institution." description="Présentez-nous votre contexte et les objectifs de digitalisation de votre institution. Les coordonnées officielles seront ajoutées lorsqu'elles seront confirmées." />
        </div>
        <form onSubmit={submit} className="rounded-xl border border-[var(--border)] bg-white p-6 shadow-[0_10px_30px_rgba(15,46,38,0.05)] sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            {[["Nom et prénom", "name", "text"], ["Fonction", "role", "text"], ["Nom de l'institution", "institution", "text"], ["Adresse e-mail professionnelle", "email", "email"], ["Téléphone", "phone", "tel"]].map(([label, name, type]) => <label key={name} className="text-sm font-bold text-[var(--text-primary)]">{label}<input required name={name} type={type} className="mt-2 h-11 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal outline-none transition-colors focus:border-[var(--brand)]" /></label>)}
            <label className="text-sm font-bold text-[var(--text-primary)] sm:col-span-2">Objet<input required name="subject" className="mt-2 h-11 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal outline-none transition-colors focus:border-[var(--brand)]" /></label>
            <label className="text-sm font-bold text-[var(--text-primary)] sm:col-span-2">Message<textarea required name="message" rows={5} className="mt-2 w-full resize-y rounded-lg border border-[var(--border-input)] px-3 py-3 font-normal outline-none transition-colors focus:border-[var(--brand)]" /></label>
          </div>
          <button type="submit" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--brand)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-dark)]"><Send size={16} /> Envoyer le message</button>
          {sent && <p role="status" className="mt-4 rounded-lg border border-[var(--success-border)] bg-[var(--success-bg)] px-4 py-3 text-sm text-[var(--success-dark)]">Votre formulaire est prêt. Cette interface n&apos;est pas encore reliée à un système d&apos;envoi.</p>}
        </form>
      </Container>
    </section>
  );
}
