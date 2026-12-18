import { Building2, FolderKanban, ClipboardCheck, RefreshCw, Smartphone } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const steps = [
  { icon: Building2, title: "Informations organisées", text: "L'institution crée et gère les informations de ses épargnants." },
  { icon: FolderKanban, title: "Comptes structurés", text: "Elle organise les comptes et les produits d'épargne." },
  { icon: ClipboardCheck, title: "Opérations enregistrées", text: "Les opérations sont saisies par les utilisateurs habilités." },
  { icon: RefreshCw, title: "Soldes actualisés", text: "Les soldes et historiques sont mis à jour après validation." },
  { icon: Smartphone, title: "Information accessible", text: "L'épargnant consulte son épargne depuis son espace." },
];

export function WorkflowSection() {
  return (
    <section className="border-y border-[var(--border)] bg-[var(--canvas)] py-20 sm:py-24">
      <Container>
        <SectionHeading title="De l'enregistrement au suivi, vos opérations mieux organisées." centered />
        <div className="mt-12 grid gap-4 md:grid-cols-5">
          {steps.map(({icon:Icon,title,text},index)=>(
            <article key={title} className="relative rounded-xl border border-[var(--border)] bg-white p-5">
              <div className="flex items-center justify-between"><div className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Icon size={20}/></div><span className="text-xs font-bold text-[var(--text-subtle)]">0{index+1}</span></div>
              <h3 className="mt-5 text-sm font-bold text-[var(--text-strong)]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{text}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
