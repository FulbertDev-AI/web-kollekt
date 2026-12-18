import { CloudOff, History, ChartNoAxesCombined, Building2, UsersRound, ServerCog } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const benefits = [
  { icon: CloudOff, title: "Collecte hors connexion", text: "Les agents peuvent enregistrer les opérations sans Internet, puis les synchroniser lorsque le réseau est disponible." },
  { icon: History, title: "Traçabilité des opérations", text: "Des informations permettant de consulter et suivre les transactions." },
  { icon: ChartNoAxesCombined, title: "Supervision centralisée", text: "Les responsables disposent d'une vision consolidée des activités de collecte." },
  { icon: Building2, title: "Gestion multi-agences", text: "L'institution organise et supervise ses différentes agences." },
  { icon: UsersRound, title: "Gestion des agents collecteurs", text: "Les responsables peuvent gérer les agents et suivre leurs activités." },
  { icon: ServerCog, title: "Architecture multi-tenant", text: "Chaque institution dispose d'un environnement logique distinct au sein de la plateforme." },
];

export function BenefitsSection() {
  return (
    <section id="avantages" className="scroll-mt-20 py-14 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading title="Les outils essentiels pour mieux piloter votre collecte." centered />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({icon:Icon,title,text},index)=>(
            <article key={title} className={`rounded-xl border p-6 ${index === 6 ? "border-[var(--brand-tint)] bg-[var(--brand-soft)] sm:col-span-2 lg:col-span-1" : "border-[var(--border)] bg-white"}`}>
              <div className="grid h-11 w-11 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Icon size={21}/></div>
              <h3 className="mt-5 font-bold text-[var(--text-strong)]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{text}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
