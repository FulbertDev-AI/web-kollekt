import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";

export default function ConnexionPage() {
  return (
    <>
      <Header />
      <main className="bg-[var(--canvas)] py-16 sm:py-24">
        <Container>
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand)]"><ArrowLeft size={16}/> Retour à l&apos;accueil</Link>
          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-[var(--border)] bg-white p-7 shadow-[0_12px_40px_rgba(15,46,38,0.07)] sm:p-9">
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><LockKeyhole size={22}/></div>
            <h1 className="mt-6 text-2xl font-bold text-[var(--text-strong)]">Accès à votre environnement</h1>
            <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">Cette interface prépare l&apos;accès à une installation KOLLEKT dédiée à votre institution.</p>
            <form className="mt-7 space-y-5">
              <label className="block text-sm font-bold text-[var(--text-primary)]">Adresse e-mail<input required type="email" className="mt-2 h-11 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal outline-none focus:border-[var(--brand)]"/></label>
              <label className="block text-sm font-bold text-[var(--text-primary)]">Mot de passe<input required type="password" className="mt-2 h-11 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal outline-none focus:border-[var(--brand)]"/></label>
              <button type="button" className="w-full rounded-lg bg-[var(--brand)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-dark)]">Interface d&apos;authentification à venir</button>
            </form>
            <p className="mt-5 text-xs leading-5 text-[var(--text-muted)]">Aucune authentification n&apos;est simulée sur cette page préparatoire.</p>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
