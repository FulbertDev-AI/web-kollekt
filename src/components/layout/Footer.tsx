import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--brand-dark)] text-white">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src="/kollekt-logo.png" alt="KOLLEKT" width={210} height={70} className="h-12 w-auto rounded-sm bg-white p-2" />
          <p className="mt-5 max-w-xs text-sm leading-6 text-[var(--brand-tint)]">
            KOLLEKT est une plateforme SaaS dédiée à la digitalisation et à la supervision des opérations de collecte d&apos;épargne des institutions de microfinance.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-bold">Plateforme</h3>
          <div className="mt-5 flex flex-col gap-3 text-sm text-[var(--brand-tint)]">
            <Link href="/#solution">La solution</Link>
            <Link href="/#epargnant">Espace épargnant</Link>
            <Link href="/#agent">Application agent</Link>
            <Link href="/#institution">Administration</Link>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold">Accès</h3>
          <div className="mt-5 flex flex-col gap-3 text-sm text-[var(--brand-tint)]">
            <Link href="/inscription-institution">Inscrire mon institution</Link>
            <Link href="/connexion">Se connecter</Link>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold">Contact</h3>
          <div className="mt-5 flex flex-col gap-3 text-sm text-[var(--brand-tint)]">
            <Link href="/#contact">Écrire à l&apos;équipe</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-5 py-5 text-xs text-[var(--brand-tint)] sm:px-8 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} KOLLEKT.</span>
          <span>Mentions légales · Politique de confidentialité</span>
        </div>
      </div>
    </footer>
  );
}
