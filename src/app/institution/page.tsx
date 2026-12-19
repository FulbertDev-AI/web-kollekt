"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Building2,
  Package,
  ReceiptText,
  Scale,
  Store,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import {
  dateInClosingTimeZone,
  formatCalendarDate,
  formatDateTime,
  formatMoney,
} from "@/lib/format";

type InstitutionStatus = "PENDING" | "ACTIVE" | "SUSPENDED" | "REJECTED";
type OperationType = "DEPOSIT" | "WITHDRAWAL";
type OperationStatus = "CONFIRMED" | "REJECTED";

type ActiveTotal = {
  active: number;
  total: number;
};

type OperationSummary = {
  deposits: { count: number; amount: string };
  withdrawals: { count: number; amount: string };
  rejectedCount: number;
  totals: { confirmedCount: number; netAmount: string };
};

type RecentOperation = {
  id: string;
  reference: string;
  type: OperationType;
  amount: string;
  status: OperationStatus;
  operationDate: string;
  agent: {
    id: string;
    matricule: string;
    firstName: string;
    lastName: string;
    agence: { id: string; name: string; code: string } | null;
  } | null;
  compteEpargne: {
    id: string;
    accountNumber: string;
    epargnant: { id: string; firstName: string; lastName: string; clientCode: string };
    produit: { id: string; name: string; code: string };
  };
};

type DashboardData = {
  timezone: string;
  institution: {
    id: string;
    name: string;
    slug: string;
    status: InstitutionStatus;
    logoUrl: string | null;
    sigle: string | null;
  };
  date: string;
  counts: {
    agencies: ActiveTotal;
    agents: ActiveTotal;
    savers: ActiveTotal;
    accounts: ActiveTotal;
    products: ActiveTotal;
  };
  today: { date: string } & OperationSummary;
  period: { dateFrom: string; dateTo: string } & OperationSummary;
  recentOperations: RecentOperation[];
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

const institutionStatusLabels: Record<InstitutionStatus, string> = {
  PENDING: "En attente",
  ACTIVE: "Institution active",
  SUSPENDED: "Institution suspendue",
  REJECTED: "Institution rejetée",
};

function institutionStatusClassName(status: InstitutionStatus): string {
  if (status === "ACTIVE") return "bg-emerald-50 text-emerald-700";
  if (status === "PENDING") return "bg-amber-50 text-amber-800";
  return "bg-red-50 text-red-700";
}

function operationTypeLabel(type: OperationType): string {
  return type === "DEPOSIT" ? "Dépôt" : "Retrait";
}

function operationStatusLabel(status: OperationStatus): string {
  return status === "CONFIRMED" ? "Confirmée" : "Rejetée";
}

function SummaryCards({ summary }: { summary: OperationSummary }) {
  const isNegativeNet = summary.totals.netAmount.startsWith("-");
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-semibold text-slate-500 sm:text-sm">Dépôts confirmés</p>
        <p className="mt-2 text-2xl font-bold text-slate-900">{summary.deposits.count}</p>
        <p className="mt-1 text-sm font-bold text-emerald-700">{formatMoney(summary.deposits.amount)}</p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-semibold text-slate-500 sm:text-sm">Retraits confirmés</p>
        <p className="mt-2 text-2xl font-bold text-slate-900">{summary.withdrawals.count}</p>
        <p className="mt-1 text-sm font-bold text-rose-700">{formatMoney(summary.withdrawals.amount)}</p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-semibold text-slate-500 sm:text-sm">Net des mouvements</p>
        <p className={`mt-2 text-xl font-bold sm:text-2xl ${isNegativeNet ? "text-rose-700" : "text-[var(--brand)]"}`}>
          {formatMoney(summary.totals.netAmount)}
        </p>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          {summary.totals.confirmedCount} opération(s) confirmée(s) · dépôts − retraits
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-semibold text-slate-500 sm:text-sm">Opérations rejetées</p>
        <p className="mt-2 text-2xl font-bold text-slate-900">{summary.rejectedCount}</p>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">Exclues des montants</p>
      </div>
    </div>
  );
}

export default function InstitutionDashboardPage() {
  const [appliedPeriod, setAppliedPeriod] = useState(() => {
    const today = dateInClosingTimeZone();
    return { dateFrom: today, dateTo: today };
  });
  const [fromInput, setFromInput] = useState(appliedPeriod.dateFrom);
  const [toInput, setToInput] = useState(appliedPeriod.dateTo);
  const [periodFormError, setPeriodFormError] = useState("");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadDashboard() {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      params.set("dateFrom", appliedPeriod.dateFrom);
      params.set("dateTo", appliedPeriod.dateTo);

      try {
        const response = await fetch(
          `${apiBaseUrl}/institution/dashboard?${params.toString()}`,
          { credentials: "include", signal: controller.signal },
        );
        const body = await response.json().catch(() => null) as
          | { data?: DashboardData; error?: { message?: string } }
          | null;
        if (!active) return;

        if (!response.ok || !body?.data) {
          setError(body?.error?.message ?? "Impossible de charger le tableau de bord.");
        } else {
          setDashboard(body.data);
        }
      } catch (cause) {
        if (!active) return;
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError("Impossible de joindre l'API.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
      controller.abort();
    };
  }, [appliedPeriod]);

  function applyPeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPeriodFormError("");
    if (!fromInput || !toInput) {
      setPeriodFormError("Veuillez renseigner les deux dates de la période.");
      return;
    }
    if (fromInput > toInput) {
      setPeriodFormError("La date de début doit précéder ou égaler la date de fin.");
      return;
    }
    setAppliedPeriod({ dateFrom: fromInput, dateTo: toInput });
  }

  function resetToToday() {
    const today = dateInClosingTimeZone();
    setFromInput(today);
    setToInput(today);
    setPeriodFormError("");
    setAppliedPeriod({ dateFrom: today, dateTo: today });
  }

  const countCards = dashboard ? [
    { label: "Agences", value: dashboard.counts.agencies, icon: Store, href: "/institution/agences" },
    { label: "Agents collecteurs", value: dashboard.counts.agents, icon: Users, href: "/institution/agents" },
    { label: "Épargnants", value: dashboard.counts.savers, icon: UserRound, href: "/institution/epargnants" },
    { label: "Comptes d'épargne", value: dashboard.counts.accounts, icon: Wallet, href: "/institution/comptes" },
    { label: "Produits d'épargne", value: dashboard.counts.products, icon: Package, href: "/institution/produits" },
  ] : [];

  const quickLinks = [
    { label: "Supervision financière", href: "/institution/supervision", icon: ReceiptText },
    { label: "Informations générales", href: "/institution/informations", icon: Building2 },
    { label: "Gérer les agences", href: "/institution/agences", icon: Store },
    { label: "Gérer les agents", href: "/institution/agents", icon: Users },
    { label: "Gérer les épargnants", href: "/institution/epargnants", icon: UserRound },
    { label: "Gérer les produits", href: "/institution/produits", icon: Package },
    { label: "Gérer les comptes", href: "/institution/comptes", icon: Wallet },
  ];

  return (
    <ProtectedSpace roleCode="RESPONSABLE_IMF">
      <main className="min-h-[calc(100vh-76px)] py-8 sm:py-10">
        <Container>
          {loading && !dashboard ? (
            <p className="text-sm text-slate-500">Chargement du tableau de bord...</p>
          ) : error && !dashboard ? (
            <div role="alert" className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-5 text-sm text-[var(--danger-dark)]">
              {error}
            </div>
          ) : dashboard ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[var(--brand)]">Tableau de bord</p>
                  <h1 className="mt-1 text-2xl font-bold text-slate-900">{dashboard.institution.name}</h1>
                  <p className="mt-1 text-sm text-slate-500">
                    {dashboard.institution.sigle ?? dashboard.institution.slug}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${institutionStatusClassName(dashboard.institution.status)}`}>
                  {institutionStatusLabels[dashboard.institution.status]}
                </span>
              </div>

              {dashboard.institution.status === "SUSPENDED" && (
                <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  Cette institution est suspendue. Les opérations métier sont temporairement indisponibles ; les consultations restent en lecture seule.
                </div>
              )}

              {error && (
                <div role="alert" className="mt-6 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-dark)]">
                  {error}
                </div>
              )}

              <section className="mt-7" aria-label="Effectifs et structures de l'institution">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">Mon institution</h2>
                  <p className="text-xs text-slate-500">Éléments actifs sur le total enregistré</p>
                </div>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                  {countCards.map((card) => {
                    const Icon = card.icon;
                    return (
                      <Link
                        key={card.label}
                        href={card.href}
                        className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-[var(--brand-tint)] hover:shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-slate-500">{card.label}</p>
                            <p className="mt-3 text-3xl font-bold text-slate-900">
                              {card.value.active}
                              <span className="text-base font-semibold text-slate-400"> / {card.value.total}</span>
                            </p>
                            <p className="mt-1 text-xs text-slate-500">Actifs / total</p>
                          </div>
                          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                            <Icon size={20} strokeWidth={1.8} />
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>

              <section className="mt-8" aria-label="Activité financière du jour">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Activité du jour</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatCalendarDate(dashboard.today.date)} · fuseau {dashboard.timezone}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <SummaryCards summary={dashboard.today} />
                </div>
              </section>

              <section className="mt-8" aria-label="Indicateurs financiers sur une période">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Indicateurs sur une période</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Du {formatCalendarDate(dashboard.period.dateFrom)} au {formatCalendarDate(dashboard.period.dateTo)} · fuseau {dashboard.timezone}
                    </p>
                  </div>
                </div>
                <form onSubmit={applyPeriod} className="mt-3 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
                  <label className="block text-xs font-bold text-slate-500">
                    Du
                    <input
                      type="date"
                      value={fromInput}
                      onChange={(event) => setFromInput(event.target.value)}
                      aria-label="Date de début de la période"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800"
                    />
                  </label>
                  <label className="block text-xs font-bold text-slate-500">
                    Au
                    <input
                      type="date"
                      value={toInput}
                      onChange={(event) => setToInput(event.target.value)}
                      aria-label="Date de fin de la période"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={loading}
                    className="h-10 rounded-lg bg-[var(--brand)] px-4 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {loading ? "Mise à jour..." : "Appliquer"}
                  </button>
                  <button
                    type="button"
                    onClick={resetToToday}
                    className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-bold text-slate-700"
                  >
                    Aujourd&apos;hui
                  </button>
                  {periodFormError && (
                    <p role="alert" className="text-xs font-semibold text-red-700 sm:col-span-4">
                      {periodFormError}
                    </p>
                  )}
                </form>
                <div className="mt-3">
                  <SummaryCards summary={dashboard.period} />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Seules les transactions confirmées entrent dans les montants ; les opérations rejetées sont comptées séparément. Les dépôts hors ligne sont datés à leur confirmation serveur.
                </p>
              </section>

              <div className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_0.6fr]">
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Dernières opérations</h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Activités les plus récentes de l&apos;institution
                      </p>
                    </div>
                    <Link
                      href="/institution/supervision"
                      className="text-xs font-bold text-[var(--brand)] hover:underline"
                    >
                      Voir la supervision financière
                    </Link>
                  </div>
                  {dashboard.recentOperations.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {dashboard.recentOperations.map((operation) => {
                        const isDeposit = operation.type === "DEPOSIT";
                        const saver = operation.compteEpargne.epargnant;
                        return (
                          <Link
                            key={operation.id}
                            href={`/institution/supervision?id=${encodeURIComponent(operation.id)}`}
                            className="flex flex-col gap-3 px-4 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                          >
                            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
                              isDeposit
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                            >
                              {isDeposit ? <ArrowDownCircle size={19} /> : <ArrowUpCircle size={19} />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-slate-900">
                                {operationTypeLabel(operation.type)} · {operation.reference}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {saver.firstName} {saver.lastName} · {operation.compteEpargne.accountNumber} · {operation.compteEpargne.produit.name}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {formatDateTime(operation.operationDate)} · Agent : {operation.agent
                                  ? `${operation.agent.firstName} ${operation.agent.lastName}${operation.agent.agence ? ` (${operation.agent.agence.name})` : ""}`
                                  : "non renseigné"}
                              </p>
                            </div>
                            <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                              <p className={`text-sm font-bold ${isDeposit ? "text-emerald-700" : "text-rose-700"}`}>
                                {isDeposit ? "+" : "−"}{formatMoney(operation.amount)}
                              </p>
                              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                                operation.status === "CONFIRMED"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                              >
                                {operationStatusLabel(operation.status)}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-5 py-10 text-center">
                      <Package size={28} className="mx-auto text-slate-300" />
                      <p className="mt-3 text-sm font-semibold text-slate-500">Aucune opération récente.</p>
                    </div>
                  )}
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="text-base font-bold text-slate-900">Accès rapides</h2>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                    {quickLinks.map((link) => {
                      const Icon = link.icon;
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700 hover:border-[var(--brand-tint)] hover:text-[var(--brand)]"
                        >
                          <Icon size={18} />
                          {link.label}
                        </Link>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-slate-500">
                    <Scale size={16} className="mt-0.5 shrink-0 text-[var(--brand)]" />
                    <span>
                      Montants calculés côté serveur en décimal. Les dates sont affichées dans le fuseau Africa/Lome.
                    </span>
                  </div>
                </section>
              </div>
            </>
          ) : null}
        </Container>
      </main>
    </ProtectedSpace>
  );
}
