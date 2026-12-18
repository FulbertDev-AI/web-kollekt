import { Building2, Smartphone, UserRound } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const interfaces = [
  {
    icon: UserRound,
    title: "KOLLEKT Épargnant",
    text: "Un espace simple pour consulter ses informations personnelles, ses comptes, ses soldes et l'historique de ses opérations.",
    features: ["Informations personnelles", "Comptes d'épargne", "Suivi des opérations", "Historique des transactions"],
  },
  {
    icon: Smartphone,
    title: "KOLLEKT Agent",
    text: "Une application web progressive conçue pour les agents collecteurs, y compris dans les zones à faible connectivité.",
    features: ["Information des épargnants", "Enregistrement des dépôts", "Gestion des tournées", "Collecte hors connexion"],
  },
  {
    icon: Building2,
    title: "KOLLEKT Admin",
    text: "Un espace de gestion pour organiser les agences, les utilisateurs, les agents et superviser les opérations.",
    features: ["Gestion des agences", "Gestion des utilisateurs", "Produits d'épargne", "Tableaux de bord et rapports"],
  },
];

export function InterfacesSection() {
  return (
    <section id="interfaces" className="scroll-mt-20 py-14 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading
          title="Trois espaces, une vision unifiée."
          description="Chaque utilisateur dispose d'un environnement adapté à ses responsabilités, avec les données de son institution."
          centered
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {interfaces.map(({ icon: Icon, title, text, features }, index) => (
            <article key={title} className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
              <div className="border-b border-[var(--border)] bg-[var(--surface-cool)] p-5">
                <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
                  <Icon size={20} />
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div className="h-2 w-20 rounded bg-[var(--brand-tint)]" />
                    <div className="h-7 w-7 rounded-full bg-[var(--brand-soft)]" />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {index === 0 ? (
                      <>
                        <div className="h-16 rounded-md bg-[var(--brand)] p-3"><div className="h-1.5 w-12 rounded bg-white/70" /><div className="mt-3 h-3 w-20 rounded bg-white" /></div>
                        <div className="h-16 rounded-md border border-[var(--border)] p-3"><div className="h-2 w-10 rounded bg-[var(--border)]" /><div className="mt-3 h-2 w-full rounded bg-[var(--border-muted)]" /></div>
                      </>
                    ) : index === 1 ? (
                      <>
                        <div className="h-16 rounded-md border border-[var(--border)] p-3"><div className="h-2 w-12 rounded bg-[var(--brand-tint)]" /><div className="mt-3 h-2 w-full rounded bg-[var(--border)]" /></div>
                        <div className="h-16 rounded-md bg-[var(--brand-dark)] p-3"><div className="h-2 w-12 rounded bg-white/60" /><div className="mt-3 h-2 w-16 rounded bg-white" /></div>
                      </>
                    ) : (
                      <>
                        <div className="h-16 rounded-md border border-[var(--border)] p-3"><div className="h-2 w-10 rounded bg-[var(--goal)]" /><div className="mt-3 h-2 w-full rounded bg-[var(--border)]" /></div>
                        <div className="h-16 rounded-md border border-[var(--border)] p-3"><div className="h-2 w-12 rounded bg-[var(--brand-tint)]" /><div className="mt-3 h-2 w-14 rounded bg-[var(--border)]" /></div>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-[var(--text-strong)]">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">{text}</p>
                <ul className="mt-5 grid gap-2 text-sm text-[var(--text-secondary)]">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--goal)]" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
