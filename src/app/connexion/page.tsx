"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { login } from "@/lib/auth";

export default function ConnexionPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    const result = await login(email, password);
    setLoading(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    router.replace(result.redirectTo);
  }

  return (
    <>
      <Header />
      <main className="bg-[var(--canvas)] py-16 sm:py-24">
        <Container>
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand)]"><ArrowLeft size={16}/> Retour à l&apos;accueil</Link>
          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-[var(--border)] bg-white p-7 shadow-[0_12px_40px_rgba(15,46,38,0.07)] sm:p-9">
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><LockKeyhole size={22}/></div>
            <h1 className="mt-6 text-2xl font-bold text-[var(--text-strong)]">Accès à votre environnement</h1>
            <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">Connectez-vous avec vos identifiants KOLLEKT.</p>
            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <label className="block text-sm font-bold text-[var(--text-primary)]">Adresse e-mail<input required name="email" type="email" autoComplete="email" className="mt-2 h-11 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal outline-none focus:border-[var(--brand)]"/></label>
              <label className="block text-sm font-bold text-[var(--text-primary)]">Mot de passe<input required name="password" type="password" autoComplete="current-password" className="mt-2 h-11 w-full rounded-lg border border-[var(--border-input)] px-3 font-normal outline-none focus:border-[var(--brand)]"/></label>
              {error && <p role="alert" className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-dark)]">{error}</p>}
              <button disabled={loading} type="submit" className="w-full rounded-lg bg-[var(--brand)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-70">{loading ? "Connexion..." : "Se connecter"}</button>
            </form>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
