"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const links = [
  ["Accueil", "/"],
  ["La solution", "/#solution"],
  ["Fonctionnalités", "/#avantages"],
  ["Nos interfaces", "/#interfaces"],
  ["Contact", "/#contact"],
];

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center" aria-label="Accueil KOLLEKT">
          <Image src="/kollekt-logo.png" alt="KOLLEKT" width={210} height={70} className="h-12 w-auto" priority />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Navigation principale">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--brand)]">
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link href="/connexion" className="rounded-lg border border-[var(--border-input)] px-4 py-2.5 text-sm font-bold text-[var(--brand)] transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]">
            Se connecter
          </Link>
          <Link href="/inscription-institution" className="rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[var(--brand-dark)]">
            Inscrire mon institution
          </Link>
        </div>

        <button type="button" className="grid h-11 w-11 place-items-center rounded-lg border border-[var(--border)] text-[var(--brand)] lg:hidden" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-[var(--border)] bg-white px-5 py-5 lg:hidden" aria-label="Navigation mobile">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-1">
            {links.map(([label, href]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--brand-soft)]">
                {label}
              </Link>
            ))}
            <Link href="/connexion" onClick={() => setOpen(false)} className="mt-3 rounded-lg border border-[var(--border-input)] px-4 py-3 text-center text-sm font-bold text-[var(--brand)]">
              Se connecter
            </Link>
            <Link href="/inscription-institution" onClick={() => setOpen(false)} className="mt-2 rounded-lg bg-[var(--brand)] px-4 py-3 text-center text-sm font-bold text-white">
              Inscrire mon institution
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
