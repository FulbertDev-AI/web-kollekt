"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Bell,
  Building2,
  ChevronRight,
  LayoutDashboard,
  Landmark,
  LogOut,
  Menu,
  PanelLeftClose,
  ShieldCheck,
  Store,
  UserRoundCog,
  Users,
  UserRound,
  PackageSearch,
  WalletCards,
  Wallet,
  ArrowDownCircle,
  ArrowUpCircle,
  History,
  CalendarCheck,
  ReceiptText,
} from "lucide-react";
import { getAuthContext, logout, type AuthContext } from "@/lib/auth";

type MenuItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
};

const adminMenu: MenuItem[] = [
  { label: "Tableau de bord", href: "/administration", icon: LayoutDashboard },
  { label: "Institutions", href: "/administration/institutions", icon: Building2 },
  { label: "Demandes d'inscription", href: "/administration/demandes", icon: Landmark },
  { label: "Agences", href: "/administration/agences", icon: Store },
  { label: "Agents collecteurs", href: "/administration/agents", icon: Users },
  { label: "Epargnants", href: "/administration/epargnants", icon: UserRound },
  { label: "Produits d'epargne", href: "/administration/produits", icon: PackageSearch },
  { label: "Comptes d'epargne", href: "/administration/comptes", icon: Wallet },
];

const institutionMenu: MenuItem[] = [
  { label: "Tableau de bord", href: "/institution", icon: LayoutDashboard },
  { label: "Supervision financière", href: "/institution/supervision", icon: ReceiptText },
  { label: "Informations generales", href: "/institution/informations", icon: Landmark },
  { label: "Agences", href: "/institution/agences", icon: Store },
  { label: "Agents collecteurs", href: "/institution/agents", icon: UserRoundCog },
  { label: "Epargnants", href: "/institution/epargnants", icon: UserRound },
  { label: "Produits d'epargne", href: "/institution/produits", icon: PackageSearch },
  { label: "Comptes d'epargne", href: "/institution/comptes", icon: Wallet },
];

const agentMenu: MenuItem[] = [
  { label: "Espace collecte", href: "/collecte", icon: WalletCards },
  { label: "Nouveau depot", href: "/collecte/depot", icon: ArrowDownCircle },
  { label: "Effectuer un retrait", href: "/collecte/retrait", icon: ArrowUpCircle },
  { label: "Epargnants", href: "/collecte/epargnants", icon: UserRound },
  { label: "Comptes d'epargne", href: "/collecte/comptes", icon: Wallet },
  { label: "Historique", href: "/collecte/historique", icon: History },
  { label: "Clôture journalière", href: "/collecte/cloture", icon: CalendarCheck },
];

const pageTitles: Record<string, string> = {
  "/administration": "Vue d'ensemble",
  "/administration/institutions": "Institutions IMF",
  "/administration/demandes": "Demandes d'inscription",
  "/administration/agences": "Agences",
  "/administration/agents": "Agents collecteurs",
  "/administration/epargnants": "Epargnants",
  "/administration/produits": "Produits d'epargne",
  "/administration/comptes": "Comptes d'epargne",
  "/institution": "Tableau de bord",
  "/institution/supervision": "Supervision financière",
  "/institution/informations": "Informations generales",
  "/institution/agences": "Agences",
  "/institution/agents": "Agents collecteurs",
  "/institution/epargnants": "Epargnants",
  "/institution/produits": "Produits d'epargne",
  "/institution/comptes": "Comptes d'epargne",
  "/collecte": "Espace de collecte",
  "/collecte/epargnants": "Epargnants",
  "/collecte/comptes": "Comptes d'epargne",
  "/collecte/depot": "Nouveau depot",
  "/collecte/retrait": "Effectuer un retrait",
  "/collecte/historique": "Historique des opérations",
  "/collecte/cloture": "Clôture journalière",
};

export function AppShell({
  children,
  profile,
  title,
}: {
  children: ReactNode;
  profile: "admin" | "institution" | "agent";
  title: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [context, setContext] = useState<AuthContext | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    getAuthContext().then((value) => {
      if (!value) {
        router.replace("/connexion");
        return;
      }
      if (profile === "admin" && value.platformRole !== "SUPER_ADMIN") {
        router.replace(value.roleCodes.includes("RESPONSABLE_IMF") ? "/institution" : "/connexion");
        return;
      }
      if (profile === "institution" && !value.roleCodes.includes("RESPONSABLE_IMF")) {
        router.replace("/connexion");
        return;
      }
      if (profile === "agent" && !value.roleCodes.includes("AGENT_COLLECTEUR")) {
        router.replace("/connexion");
        return;
      }
      setContext(value);
    });
  }, [profile, router]);

  const menu = profile === "admin" ? adminMenu : profile === "institution" ? institutionMenu : agentMenu;
  const roleLabel = profile === "admin"
    ? "Administrateur"
    : profile === "institution"
      ? "Responsable IMF"
      : "Agent collecteur";
  const displayName = `${context?.firstName ?? ""} ${context?.lastName ?? ""}`.trim()
    || context?.email
    || "Compte KOLLEKT";
  const currentTitle = pageTitles[pathname] ?? title;

  async function disconnect() {
    await logout();
    router.replace("/connexion");
  }

  function isActive(href?: string) {
    if (!href) return false;
    if (href === "/administration" || href === "/institution") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function closeMobile() {
    setMobileOpen(false);
  }

  const sidebar = (
    <aside
      className={`fixed inset-y-0 left-0 z-[70] flex flex-col border-r border-slate-200 bg-white transition-[width,transform] duration-200 print:hidden ${
        collapsed ? "w-[82px]" : "w-[260px]"
      } ${mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0"}`}
    >
      <div className={`flex h-[76px] items-center border-b border-slate-100 ${collapsed ? "justify-center px-3" : "px-5"}`}>
        <Link
          href={profile === "admin" ? "/administration" : profile === "institution" ? "/institution" : "/collecte"}
          onClick={closeMobile}
          className="flex items-center"
          aria-label="Accueil KOLLEKT"
        >
          {collapsed ? (
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--brand)] text-base font-black text-white">K</div>
          ) : (
            <Image src="/kollekt-logo.png" alt="KOLLEKT" width={168} height={56} className="h-10 w-auto" priority />
          )}
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Navigation principale">
        <p className={`mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400 ${collapsed ? "hidden" : ""}`}>
          Menu principal
        </p>
        {menu.map((section, index) => {
          const Icon = section.icon;
          const active = isActive(section.href);
          if (index === 1) {
            return (
              <div key="gestion-heading" className="contents">
                <p className={`mb-2 mt-5 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400 ${collapsed ? "hidden" : ""}`}>
                  {profile === "institution" ? "Mon institution" : "Gestion"}
                </p>
                <Link
                  href={section.href}
                  onClick={closeMobile}
                  title={collapsed ? section.label : undefined}
                  className={`mb-2 flex items-center rounded-lg px-3 py-2.5 text-[13px] font-bold transition ${
                    collapsed ? "justify-center" : "gap-3"
                  } ${
                    active
                      ? "bg-[var(--brand)] text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[var(--brand)]"
                  }`}
                >
                  <Icon size={18} strokeWidth={1.9} />
                  <span className={collapsed ? "hidden" : ""}>{section.label}</span>
                </Link>
              </div>
            );
          }
          return (
            <Link
              key={section.label}
              href={section.href ?? "#"}
              onClick={closeMobile}
              title={collapsed ? section.label : undefined}
              className={`mb-2 flex items-center rounded-lg px-3 py-2.5 text-[13px] font-bold transition ${
                collapsed ? "justify-center" : "gap-3"
              } ${
                active
                  ? "bg-[var(--brand)] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[var(--brand)]"
              }`}
            >
              <Icon size={18} strokeWidth={1.9} />
              <span className={collapsed ? "hidden" : ""}>{section.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 p-3">
        <div className={`flex items-center rounded-xl border border-slate-200 bg-slate-50 ${collapsed ? "justify-center p-2" : "gap-3 px-3 py-2.5"}`}>
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--brand)] text-sm font-black text-white">
            {(context?.firstName?.[0] ?? context?.email?.[0] ?? "K").toUpperCase()}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold text-slate-800">{displayName}</p>
              <p className="truncate text-[11px] text-slate-500">{roleLabel}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => void disconnect()}
          title="Se deconnecter"
          className={`mt-2 flex w-full items-center rounded-lg px-3 py-2.5 text-[13px] font-bold text-slate-500 hover:bg-red-50 hover:text-red-700 ${
            collapsed ? "justify-center" : "gap-3"
          }`}
        >
          <LogOut size={18} strokeWidth={1.9} />
          {!collapsed && "Se deconnecter"}
        </button>
      </div>
    </aside>
  );

  if (!context) {
    return (
      <main className="grid min-h-[100vh] place-items-center bg-slate-50 text-sm text-slate-500">
        Verification de la session...
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7f6]">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Fermer le menu"
          className="fixed inset-0 z-[60] bg-slate-950/30 lg:hidden print:hidden"
          onClick={closeMobile}
        />
      )}
      {sidebar}

      <div className={`min-h-screen transition-[margin] duration-200 print:ml-0 ${collapsed ? "lg:ml-[82px]" : "lg:ml-[260px]"}`}>
        <header className="sticky top-0 z-40 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-[var(--brand)] lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu size={20} />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((value) => !value)}
              className="hidden h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-[var(--brand)] hover:text-[var(--brand)] lg:grid"
              aria-label={collapsed ? "Developper la navigation" : "Reduire la navigation"}
            >
              {collapsed ? <ChevronRight size={18} /> : <PanelLeftClose size={18} />}
            </button>
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-slate-900 sm:text-xl">{currentTitle}</p>
              <p className="hidden text-[11px] font-medium text-slate-400 sm:block">
                KOLLEKT <span className="px-1">/</span> {roleLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="relative grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
              aria-label="Notifications"
            >
              <Bell size={18} />
            </button>
            <div className="hidden h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 sm:flex">
              <ShieldCheck size={16} className="text-[var(--brand)]" />
              <span className="text-xs font-bold text-slate-600">{roleLabel}</span>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[var(--brand)] text-xs font-black text-white">
              {(context?.firstName?.[0] ?? context?.email?.[0] ?? "K").toUpperCase()}
            </div>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
