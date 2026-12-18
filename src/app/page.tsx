import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/landing/Hero";
import { SolutionSection } from "@/components/landing/SolutionSection";
import { InterfacesSection } from "@/components/landing/InterfacesSection";
import { InstitutionSection } from "@/components/landing/InstitutionSection";
import { SaverSection } from "@/components/landing/SaverSection";
import { AgentSection } from "@/components/landing/AgentSection";
import { BenefitsSection } from "@/components/landing/BenefitsSection";
import { DeploymentSection } from "@/components/landing/DeploymentSection";
import { ContactSection } from "@/components/landing/ContactSection";
import { CallToAction } from "@/components/landing/CallToAction";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <SolutionSection />
        <InterfacesSection />
        <SaverSection />
        <AgentSection />
        <InstitutionSection />
        <BenefitsSection />
        <DeploymentSection />
        <CallToAction />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
