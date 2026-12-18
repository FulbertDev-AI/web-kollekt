import { BarChart3, Building2, UsersRound } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const items = [
  { icon: Building2, title: "Gestion centralisée de l'épargne", text: "Organisez les épargnants, les comptes, les produits d'épargne et les opérations dans un environnement structuré." },
  { icon: BarChart3, title: "Suivi des transactions", text: "Consultez les mouvements financiers, leur historique et les soldes associés aux opérations enregistrées." },
  { icon: UsersRound, title: "Relation avec les épargnants", text: "Proposez à vos clients un accès dédié à leurs informations, comptes et opérations d'épargne." },
];

export function SolutionSection() {
  return (
    <section id="solution" className="scroll-mt-20 py-14 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading title="Une meilleure maîtrise de vos opérations financières." description="KOLLEKT accompagne les institutions dans la digitalisation de leur fonctionnement et la mise à disposition d'informations fiables à leurs équipes comme à leurs épargnants." centered />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {items.map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-xl border border-[var(--border)] bg-white p-7 shadow-[0_8px_30px_rgba(15,46,38,0.04)]">
              <div className="grid h-12 w-12 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Icon size={23} /></div>
              <h3 className="mt-6 text-xl font-bold text-[var(--text-strong)]">{title}</h3>
              <p className="mt-3 leading-7 text-[var(--text-secondary)]">{text}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
