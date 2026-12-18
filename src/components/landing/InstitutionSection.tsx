import { Bell, ChevronDown, LayoutDashboard, Search, UserRound, WalletCards, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function InstitutionSection() {
  return (
    <section id="institution" className="scroll-mt-20 bg-[var(--surface-cool)] py-14 sm:py-16 lg:py-20">
      <Container className="grid items-center gap-12 lg:grid-cols-[0.7fr_1.3fr]">
        <div>
          <SectionHeading title="Une vision centralisée de vos opérations." description="Offrez à votre institution une meilleure visibilité sur ses activités de collecte et disposez des outils nécessaires pour organiser, superviser et suivre ses opérations." />
          <div className="mt-7 grid grid-cols-2 gap-x-5 gap-y-3 text-sm text-[var(--text-secondary)]">
            {["Tableau de bord général","Gestion des épargnants","Comptes d'épargne","Produits d'épargne","Dépôts et retraits","Historique des transactions","Consultation des soldes","Rapports et statistiques"].map((item)=><div key={item} className="flex items-start gap-2"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--goal)]" /><span>{item}</span></div>)}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--border-cool)] bg-white shadow-[0_20px_50px_rgba(15,46,38,0.10)]">
          <div className="grid h-12 grid-cols-1 border-b border-[var(--border)] sm:grid-cols-[130px_1fr]">
            <div className="hidden items-center border-r border-[var(--border)] px-4 text-sm font-bold text-[var(--brand)] sm:flex">KOLLEKT</div>
            <div className="flex items-center justify-between px-3 sm:px-4"><div className="hidden h-8 w-52 items-center gap-2 rounded-md border border-[var(--border)] px-3 text-xs text-[var(--text-muted)] md:flex"><Search size={13}/> Rechercher</div><div className="flex items-center gap-3"><Bell size={16} className="text-[var(--text-muted)]"/><div className="h-7 w-7 rounded-full bg-[var(--brand-soft)]"/></div></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[130px_1fr]">
            <aside className="hidden border-r border-[var(--border)] bg-[var(--surface-subtle)] p-3 sm:block">
              {[["Tableau de bord",LayoutDashboard,true],["Épargnants",UserRound,false],["Comptes",WalletCards,false],["Rapports",ChevronDown,false]].map(([label,Icon,active])=>{const I=Icon as typeof LayoutDashboard;return <div key={String(label)} className={`mt-1 flex items-center gap-2 rounded-md px-2 py-2 text-[10px] ${active?"bg-[var(--brand-soft)] font-bold text-[var(--brand)]":"text-[var(--text-muted)]"}`}><I size={13}/>{String(label)}</div>})}
            </aside>
            <div className="p-4 sm:p-5">
              <div><p className="text-[11px] text-[var(--text-muted)]">Institution financière</p><h3 className="text-base font-bold text-[var(--text-strong)]">Microfinance Demo</h3></div>
              <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[["Solde global","48,250,000 FCFA","+8,4 %",ArrowUpRight],["Épargnants","1 284","+12,1 %",ArrowUpRight],["Dépôts du mois","12,680,000","326 opérations",ArrowDownRight],["Retraits du mois","7,430,000","118 opérations",ArrowDownRight]].map(([label,value,meta,Icon])=>{const I=Icon as typeof ArrowUpRight;return <div key={String(label)} className="rounded-lg border border-[var(--border)] p-3"><p className="text-[9px] text-[var(--text-muted)]">{String(label)}</p><p className="mt-2 text-xs font-bold text-[var(--text-strong)] sm:text-sm">{String(value)}</p><div className="mt-2 flex items-center gap-1 text-[8px] text-[var(--success-strong)]"><I size={9}/>{String(meta)}</div></div>})}
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-[1.25fr_0.75fr]">
                <div className="rounded-lg border border-[var(--border)] p-3"><div className="flex justify-between text-[10px] font-bold"><span>Évolution mensuelle</span><span className="text-[var(--text-muted)]">Derniers 6 mois</span></div><div className="mt-4 flex h-24 items-end gap-2">{[45,53,49,67,73,86].map((h,i)=><div key={i} className="flex-1 rounded-t-sm bg-[var(--brand)]" style={{height:`${h}%`,opacity:.5+i*.08}}/>)}</div></div>
                <div className="rounded-lg border border-[var(--border)] p-3"><p className="text-[10px] font-bold">Activité</p>{[["Dépôts","68 %"],["Retraits","32 %"]].map(([l,v])=><div key={l} className="mt-4"><div className="flex justify-between text-[8px]"><span>{l}</span><strong>{v}</strong></div><div className="mt-1 h-1.5 rounded-full bg-[var(--border-muted)]"><div className="h-full rounded-full bg-[var(--brand)]" style={{width:v}}/></div></div>)}</div>
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-[var(--border)]"><div className="grid grid-cols-[1.4fr_1fr_1fr] bg-[var(--surface-muted)] px-3 py-2 text-[9px] font-bold text-[var(--text-muted)]"><span>Épargnant</span><span>Type</span><span>Montant</span></div>{[["Akouvi D.","Dépôt","120 000"],["Kodjo M.","Retrait","25 000"],["Sena A.","Dépôt","80 000"]].map((r)=><div key={r[0]} className="grid grid-cols-[1.4fr_1fr_1fr] border-t border-[var(--border)] px-3 py-2.5 text-[9px]"><span className="font-semibold">{r[0]}</span><span>{r[1]}</span><strong>{r[2]} FCFA</strong></div>)}</div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
