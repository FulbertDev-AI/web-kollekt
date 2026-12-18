import { ArrowDownLeft, ArrowUpRight, Check, UserRound } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function SaverSection() {
  return (
    <section id="epargnant" className="scroll-mt-20 py-14 sm:py-16 lg:py-20">
      <Container className="grid items-center gap-10 lg:grid-cols-[1fr_0.82fr]">
        <div className="order-2 lg:order-1">
          <div className="relative mx-auto h-[530px] max-w-[800px]">
            <div className="absolute left-1/2 top-1/2 h-[530px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-[30px] border-[7px] border-[var(--brand-dark)] bg-[var(--canvas)] p-3 shadow-[0_24px_60px_rgba(15,46,38,0.16)] sm:left-[38%]">
              <div className="mx-auto h-5 w-20 rounded-b-xl bg-[var(--brand-dark)]" />
              <div className="mt-3 flex items-center justify-between"><div><p className="text-[10px] text-[var(--text-muted)]">Bonjour</p><p className="text-sm font-bold">Afi Mensah</p></div><div className="grid h-9 w-9 place-items-center rounded-full bg-[var(--brand-soft)]"><UserRound size={18} className="text-[var(--brand)]"/></div></div>
              <div className="mt-5 rounded-xl bg-[var(--brand)] p-5 text-white"><p className="text-[10px] text-[var(--brand-tint)]">Solde disponible</p><p className="mt-2 text-2xl font-bold">1 850 000</p><p className="mt-1 text-xs text-[var(--brand-tint)]">FCFA</p></div>
              <div className="mt-4 grid grid-cols-2 gap-3">{[["Dépôts","+120 000",ArrowDownLeft],["Retraits","-25 000",ArrowUpRight]].map(([label,value,Icon])=>{const I=Icon as typeof ArrowDownLeft;return <div key={String(label)} className="rounded-lg border border-[var(--border)] bg-white p-3"><I size={15} className="text-[var(--brand)]"/><p className="mt-2 text-[9px] text-[var(--text-muted)]">{String(label)}</p><p className="mt-1 text-xs font-bold">{String(value)}</p></div>})}</div>
              <p className="mt-5 text-xs font-bold">Historique récent</p>
              {[["Dépôt","12 décembre","120 000 FCFA",true],["Retrait","8 décembre","25 000 FCFA",false],["Dépôt","3 décembre","80 000 FCFA",true]].map(([label,date,value,positive])=><div key={String(label)+String(date)} className="mt-2 flex items-center justify-between border-b border-[var(--border)] py-2"><div><p className="text-[10px] font-bold">{String(label)}</p><p className="text-[8px] text-[var(--text-muted)]">{String(date)}</p></div><p className={`text-[10px] font-bold ${positive?"text-[var(--success-strong)]":"text-[var(--text-primary)]"}`}>{String(value)}</p></div>)}
            </div>
            <div className="absolute right-0 top-20 hidden w-[260px] rounded-xl border border-[var(--border)] bg-white p-4 shadow-[0_18px_40px_rgba(15,46,38,0.10)] sm:block"><p className="text-xs font-bold">Détail d&apos;une transaction</p><div className="mt-4 grid grid-cols-2 gap-3 text-[9px]"><span className="text-[var(--text-muted)]">Référence</span><strong>TRX-2025-0842</strong><span className="text-[var(--text-muted)]">Date</span><strong>12 décembre</strong><span className="text-[var(--text-muted)]">Type</span><strong>Dépôt</strong><span className="text-[var(--text-muted)]">Statut</span><strong className="text-[var(--success-strong)]">Confirmée</strong></div></div>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <SectionHeading title="L'épargne à portée de main." description="Offrez à chaque épargnant un accès simple et rassurant à ses informations : profil, comptes, soldes, opérations et informations essentielles." />
          <div className="mt-7 space-y-4 text-sm text-[var(--text-secondary)]">{["Consultation du profil et des comptes","Solde disponible et informations sur les produits","Historique des dépôts et des retraits","Détails des transactions confirmées"].map(item=><div key={item} className="flex items-center gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]"><Check size={14}/></span>{item}</div>)}</div>
        </div>
      </Container>
    </section>
  );
}
