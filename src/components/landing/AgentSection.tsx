import { CloudOff, RefreshCw, Route, Search, UserRound, WifiOff } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function AgentSection() {
  return (
    <section id="agent" className="scroll-mt-20 border-y border-[var(--border)] bg-[var(--canvas)] py-14 sm:py-16 lg:py-20">
      <Container className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <SectionHeading
            title="Une collecte simplifiée, même sur le terrain."
            description="KOLLEKT accompagne les agents collecteurs dans leurs opérations quotidiennes grâce à une application conçue pour les réalités du terrain."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              [Search, "Épargnants", "Consulter les informations nécessaires."],
              [Route, "Tournées", "Organiser les visites de collecte."],
              [UserRound, "Dépôts", "Enregistrer les opérations prévues."],
              [RefreshCw, "Synchronisation", "Transmettre les données lorsque le réseau revient."],
            ].map(([Icon, title, text]) => {
              const I = Icon as typeof Search;
              return (
                <div key={String(title)} className="rounded-lg border border-[var(--border)] bg-white p-4">
                  <I size={19} className="text-[var(--brand)]" />
                  <h3 className="mt-3 text-sm font-bold text-[var(--text-strong)]">{String(title)}</h3>
                  <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">{String(text)}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative mx-auto h-[530px] w-full max-w-[430px]">
          <div className="absolute left-1/2 top-1/2 h-[530px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-[30px] border-[7px] border-[var(--brand-dark)] bg-white p-3 shadow-[0_24px_60px_rgba(15,46,38,0.16)]">
            <div className="mx-auto h-5 w-16 rounded-b-xl bg-[var(--brand-dark)]" />
            <div className="mt-3 flex items-center justify-between">
              <div><p className="text-[9px] text-[var(--text-muted)]">Tournée du jour</p><p className="text-sm font-bold">Agence Lomé</p></div>
              <div className="grid h-8 w-8 place-items-center rounded-full bg-[var(--brand-soft)]"><UserRound size={15} /></div>
            </div>
            <div className="mt-4 rounded-lg border border-[var(--success-border)] bg-[var(--success-bg)] p-3">
              <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--success-dark)]"><WifiOff size={14} /> Hors connexion</div>
              <p className="mt-1 text-[9px] leading-4 text-[var(--success-dark)]">Les opérations peuvent être enregistrées localement.</p>
            </div>
            <p className="mt-5 text-xs font-bold">Opérations locales</p>
            {[
              ["Afi Mensah", "Dépôt", "En attente de synchronisation"],
              ["Kodjo Mensah", "Dépôt", "En attente de synchronisation"],
            ].map(([name, type, status]) => (
              <div key={name} className="mt-2 rounded-lg border border-[var(--border)] p-3">
                <div className="flex items-center justify-between"><p className="text-[10px] font-bold">{name}</p><span className="text-[9px] text-[var(--text-muted)]">{type}</span></div>
                <div className="mt-2 flex items-center gap-1 text-[8px] text-[var(--goal-text)]"><CloudOff size={10} /> {status}</div>
              </div>
            ))}
            <button type="button" className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--brand)] text-[10px] font-bold text-white" aria-label="Synchronisation des données"><RefreshCw size={13} /> Synchroniser</button>
          </div>
        </div>
      </Container>
    </section>
  );
}
