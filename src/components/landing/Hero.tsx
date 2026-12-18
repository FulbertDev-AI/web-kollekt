import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bell, Search, TrendingUp, Users, WalletCards } from "lucide-react";
import { Container } from "@/components/ui/Container";

export function Hero() {
  return (
    <section className="overflow-hidden border-b border-[var(--border)] bg-[var(--canvas)] py-12 sm:py-16 lg:py-20">
      <Container className="grid items-center gap-12 lg:grid-cols-[0.92fr_1.08fr]">
        <div>
          <h1 className="max-w-[680px] text-4xl font-bold leading-[1.08] tracking-tight text-[var(--text-strong)] sm:text-5xl lg:text-[58px]">
            Digitalisez votre collecte d&apos;épargne. Maîtrisez chaque opération.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-[var(--text-secondary)]">
            KOLLEKT accompagne les institutions de microfinance dans la modernisation de leurs opérations de collecte grâce à une plateforme connectée, accessible et adaptée aux réalités du terrain.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/inscription-institution" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand)] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[var(--brand-dark)]">
              Inscrire mon institution <ArrowRight size={17} />
            </Link>
            <Link href="#solution" className="inline-flex items-center justify-center rounded-lg border border-[var(--border-input)] bg-white px-5 py-3.5 text-sm font-bold text-[var(--brand)] transition-colors hover:border-[var(--brand)]">
              Découvrir la solution
            </Link>
          </div>
        </div>

        <div className="relative mx-auto h-[530px] w-full max-w-[680px]">
          <div className="ml-auto w-[92%] rounded-xl border border-[var(--border-cool)] bg-white p-2 shadow-[0_24px_60px_rgba(15,46,38,0.12)]">
            <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-cool)]">
              <div className="flex h-10 items-center justify-between border-b border-[var(--border)] bg-white px-4">
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[var(--danger-border)]" /><span className="h-2.5 w-2.5 rounded-full bg-[var(--goal-border)]" /><span className="h-2.5 w-2.5 rounded-full bg-[var(--success-border)]" /></div>
                <Bell size={15} className="text-[var(--text-muted)]" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[64px_1fr]">
                <div className="hidden min-h-[330px] flex-col items-center gap-5 border-r border-[var(--border)] bg-[var(--brand-dark)] py-5 sm:flex">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-white"><Image src="/kollekt-logo.png" alt="" width={28} height={28} /></div>
                  {[WalletCards, Users, TrendingUp].map((Icon, index) => <div key={index} className={`grid h-8 w-8 place-items-center rounded-md ${index === 0 ? "bg-white/15" : ""}`}><Icon size={15} className="text-white" /></div>)}
                </div>
                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <div><p className="text-[10px] text-[var(--text-muted)]">Tableau de bord</p><p className="text-sm font-bold text-[var(--text-strong)]">Vue d&apos;ensemble</p></div>
                    <div className="flex h-8 w-28 items-center gap-2 rounded-md border border-[var(--border)] bg-white px-2 text-[10px] text-[var(--text-muted)]"><Search size={12} /> Rechercher</div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {[["Soldes", "48,250,000"], ["Épargnants", "1 284"], ["Opérations", "326"]].map(([label, value]) => (
                      <div key={label} className="rounded-lg border border-[var(--border)] bg-white p-3"><p className="text-[9px] text-[var(--text-muted)]">{label}</p><p className="mt-1 text-xs font-bold text-[var(--text-strong)] sm:text-sm">{value}</p></div>
                    ))}
                  </div>
                  <div className="mt-3 rounded-lg border border-[var(--border)] bg-white p-3">
                    <div className="flex items-end justify-between"><p className="text-[10px] font-bold">Évolution des soldes</p><p className="text-[9px] text-[var(--success-strong)]">+8,4 %</p></div>
                    <div className="mt-4 flex h-20 items-end gap-2">{[35,48,42,58,52,68,64,78,72,88].map((height,index)=><div key={index} className="flex-1 rounded-t-sm bg-[var(--brand)]" style={{height:`${height}%`,opacity:0.45+(index/20)}} />)}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-12 left-1/2 z-20 h-[530px] w-[260px] -translate-x-1/2 rounded-[30px] border-[7px] border-[var(--brand-dark)] bg-white p-2.5 shadow-[0_18px_40px_rgba(15,46,38,0.18)] sm:left-auto sm:right-[-8px] sm:translate-x-0 lg:right-[-20px]">
            <div className="relative h-full rounded-[16px] bg-[var(--canvas)] p-3 pt-7">
              <div className="absolute left-1/2 top-2 h-4 w-16 -translate-x-1/2 rounded-full bg-[var(--brand-dark)]" />
              <div className="flex items-center justify-between"><div><p className="text-[8px] text-[var(--text-muted)]">Bonjour</p><p className="text-xs font-bold text-[var(--text-strong)]">Afi Mensah</p></div><div className="h-7 w-7 rounded-full bg-[var(--brand-soft)]" /></div>
              <div className="mt-3 rounded-lg bg-[var(--brand)] p-3 text-white"><p className="text-[8px] text-[var(--brand-tint)]">Solde disponible</p><p className="mt-1 text-lg font-bold">1 850 000 FCFA</p></div>
              <div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-md border border-[var(--border)] bg-white p-2"><p className="text-[8px] text-[var(--text-muted)]">Dépôts</p><p className="text-[10px] font-bold text-[var(--success-dark)]">+ 120 000</p></div><div className="rounded-md border border-[var(--border)] bg-white p-2"><p className="text-[8px] text-[var(--text-muted)]">Retraits</p><p className="text-[10px] font-bold text-[var(--text-primary)]">- 25 000</p></div></div>
              <p className="mt-3 text-[9px] font-bold">Dernières opérations</p>
              {[["Dépôt","12 450 FCFA"],["Retrait","25 000 FCFA"]].map(([label,amount])=><div key={label} className="mt-2 flex items-center justify-between rounded-md bg-white px-2 py-2 text-[8px]"><span>{label}</span><strong>{amount}</strong></div>)}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
