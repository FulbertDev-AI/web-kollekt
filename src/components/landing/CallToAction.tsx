import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { Container } from "@/components/ui/Container";

export function CallToAction() {
  return (
    <section className="py-14 sm:py-16 lg:py-20">
      <Container>
        <div className="rounded-2xl border border-[var(--brand-tint)] bg-[var(--brand-soft)] px-6 py-12 text-center sm:px-10 lg:py-16">
          <h2 className="mx-auto max-w-3xl text-3xl font-bold leading-tight text-[var(--text-strong)] sm:text-4xl">Votre institution est-elle prête à franchir une nouvelle étape ?</h2>
          <p className="mx-auto mt-5 max-w-2xl leading-7 text-[var(--text-secondary)]">Découvrez comment KOLLEKT peut accompagner votre institution dans la digitalisation de ses opérations de collecte et améliorer le suivi de ses activités.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/inscription-institution" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand)] px-5 py-3.5 text-sm font-bold text-white hover:bg-[var(--brand-dark)]">Inscrire mon institution <ArrowRight size={17}/></Link>
            <Link href="#contact" className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-input)] bg-white px-5 py-3.5 text-sm font-bold text-[var(--brand)]"><Mail size={17}/> Nous contacter</Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
