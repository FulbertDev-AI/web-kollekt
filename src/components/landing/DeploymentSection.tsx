import { Database, Server, Building2, ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function DeploymentSection() {
  return (
    <section className="bg-[var(--brand-dark)] py-14 text-white sm:py-16 lg:py-20">
      <Container className="grid items-center gap-12 lg:grid-cols-[0.82fr_1.18fr]">
        <div>
          <SectionHeading title="Votre institution, votre identité, votre environnement." description="L'architecture multi-tenant de KOLLEKT permet à plusieurs institutions de bénéficier d'une même plateforme tout en conservant leurs espaces de gestion et leurs données distincts." inverse />
          <div className="mt-7 space-y-3 text-sm text-[var(--brand-tint)]">{["Logo de l'institution","Couleurs de marque","Nom de l'institution","Agences, utilisateurs et produits d'épargne"].map(item=><div key={item} className="flex items-center gap-3"><ArrowRight size={15} className="text-[var(--goal)]"/>{item}</div>)}</div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {[["Institution A","Serveur dédié"],["Institution B","Serveur dédié"],["Institution C","Serveur dédié"]].map(([name,server],index)=>(
            <div key={name} className={`rounded-xl border p-5 ${index===1?"border-[var(--goal)] bg-white/[0.08]":"border-white/15 bg-white/[0.04]"}`}>
              <div className="flex items-center justify-between"><Building2 size={20} className="text-[var(--goal)]"/><span className="h-2 w-2 rounded-full bg-[var(--success)]"/></div>
              <p className="mt-5 text-sm font-bold">{name}</p>
              <div className="mt-5 rounded-lg border border-white/10 bg-[var(--brand-mid)] p-3"><Server size={20}/><p className="mt-3 text-xs">{server}</p></div>
              <div className="mt-3 rounded-lg border border-white/10 bg-[var(--brand-mid)] p-3"><Database size={20}/><p className="mt-3 text-xs">Base indépendante</p></div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
