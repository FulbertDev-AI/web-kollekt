"use client";

import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";

export default function EspaceEpargnantPage() {
  return (
    <ProtectedSpace roleCode="EPARGNANT">
      <Header />
      <main className="min-h-[70vh] bg-[var(--canvas)] py-14">
        <Container>
          <h1 className="text-3xl font-bold text-[var(--text-strong)]">Espace épargnant</h1>
        </Container>
      </main>
      <Footer />
    </ProtectedSpace>
  );
}
