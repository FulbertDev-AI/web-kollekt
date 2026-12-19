"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarCheck,
  Clock,
  CloudOff,
  ListChecks,
  Printer,
  RefreshCw,
  Scale,
} from "lucide-react";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { Container } from "@/components/ui/Container";
import { getAuthContext } from "@/lib/auth";
import { getPendingLocalDeposits, type LocalDeposit } from "@/lib/offlineDeposits";

type Operation = {
  id: string;
  reference: string;
  type: "DEPOSIT" | "WITHDRAWAL";
  amount: string;
  status: "CONFIRMED" | "REJECTED";
  operationDate: string;
  syncedAt: string | null;
  balanceBefore: string | null;
  balanceAfter: string | null;
  description: string | null;
  account: { id: string; accountNumber: string };
  saver: { firstName: string; lastName: string; clientCode: string };
  product: { name: string; code: string };
};

type DailyClose = {
  date: string;
  timezone: string;
  period: { start: string; end: string };
  isCurrentDay: boolean;
  generatedAt: string;
  institution: { id: string; name: string; slug: string; logoUrl: string | null };
  agent: { id: string; matricule: string; firstName: string; lastName: string };
  deposits: { count: number; amount: string };
  withdrawals: { count: number; amount: string };
  totals: { operationsCount: number; netAmount: string };
  operations: Operation[];
};

const CLOSING_TIME_ZONE = "Africa/Lome";
const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

function dateInClosingTimeZone(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CLOSING_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return `${values.year}-${values.month}-${values.day}`;
}

function formatCalendarDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("fr-FR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("fr-FR", {
    timeZone: CLOSING_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString("fr-FR", {
    timeZone: CLOSING_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMoney(value: string): string {
  const numeric = Number(value);
  const absolute = Math.abs(numeric).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${numeric < 0 ? "-" : ""}${absolute} FCFA`;
}

function statusLabel(status: Operation["status"]): string {
  return status === "CONFIRMED" ? "Confirmée" : "Rejetée";
}

function localStatusLabel(status: LocalDeposit["status"]): string {
  if (status === "PENDING_SYNC") return "En attente";
  if (status === "SYNC_ERROR") return "Erreur temporaire";
  if (status === "SYNCED") return "Synchronisé";
  return "Rejeté";
}

export default function DailyClosePage() {
  const [selectedDate, setSelectedDate] = useState(() => dateInClosingTimeZone());
  const [report, setReport] = useState<DailyClose | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshToken, setRefreshToken] = useState(0);
  const [localPending, setLocalPending] = useState<LocalDeposit[]>([]);

  useEffect(() => {
    let active = true;

    async function loadDailyClose() {
      setLoading(true);
      setError("");
      setReport(null);

      const response = await fetch(
        `${apiBaseUrl}/collecte/cloture-journaliere?date=${encodeURIComponent(selectedDate)}`,
        { credentials: "include" },
      ).catch(() => null);

      if (!active) return;

      if (!response) {
        setError("Impossible de joindre l'API.");
        setLoading(false);
        return;
      }

      const body = await response.json().catch(() => null) as
        | { data?: DailyClose; error?: { message?: string } }
        | null;

      if (!active) return;

      if (!response.ok || !body?.data) {
        setError(body?.error?.message ?? "Récapitulatif journalier inaccessible.");
        setLoading(false);
        return;
      }

      setReport(body.data);
      setLoading(false);
    }

    void loadDailyClose();
    return () => {
      active = false;
    };
  }, [selectedDate, refreshToken]);

  useEffect(() => {
    let active = true;

    async function loadPendingDeposits() {
      try {
        const context = await getAuthContext();
        if (!context?.userId || !context.institutionId) {
          if (active) setLocalPending([]);
          return;
        }
        const items = await getPendingLocalDeposits(context.userId, context.institutionId);
        if (active) setLocalPending(items);
      } catch {
        if (active) setLocalPending([]);
      }
    }

    void loadPendingDeposits();
    return () => {
      active = false;
    };
  }, [refreshToken]);

  const nonConfirmedCount = report
    ? report.operations.filter((operation) => operation.status !== "CONFIRMED").length
    : 0;

  return (
    <ProtectedSpace roleCode="AGENT_COLLECTEUR">
      <main className="min-h-[calc(100vh-76px)] py-6 sm:py-10 print:min-h-0 print:py-0">
        <Container className="print:max-w-none print:px-0">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between print:hidden">
            <div>
              <p className="text-sm font-bold text-[var(--brand)]">Mes opérations</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">Clôture journalière</h1>
              <p className="mt-2 text-sm text-slate-500">
                Récapitulatif dynamique des opérations confirmées pour la journée sélectionnée.
              </p>
            </div>
            <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-end">
              <label className="block text-xs font-bold text-slate-500">
                Date de clôture
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 sm:w-auto"
                />
              </label>
              <button
                type="button"
                onClick={() => setRefreshToken((value) => value + 1)}
                disabled={loading}
                className="flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 disabled:opacity-50"
              >
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                Actualiser
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={!report || loading}
                className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--brand)] px-4 text-sm font-bold text-white disabled:opacity-50"
              >
                <Printer size={16} />
                Imprimer
              </button>
            </div>
          </div>

          {report?.isCurrentDay && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden">
              Journée en cours : ce récapitulatif est provisoire et évoluera avec les prochaines confirmations.
            </div>
          )}

          {loading ? (
            <div className="mt-7 rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
              Chargement du récapitulatif...
            </div>
          ) : error ? (
            <div role="alert" className="mt-7 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              {error}
            </div>
          ) : report ? (
            <>
              <div className="mb-6 hidden border-b border-slate-300 pb-5 print:block">
                <div className="flex items-start justify-between gap-6">
                  <div>
                    <p className="text-xs font-black tracking-[0.18em] text-slate-500">KOLLEKT</p>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900">{report.institution.name}</h1>
                    <p className="mt-1 text-base font-semibold text-slate-700">Récapitulatif de clôture journalière</p>
                  </div>
                  <div className="text-right text-xs text-slate-600">
                    <p className="text-sm font-bold text-slate-900">{formatCalendarDate(report.date)}</p>
                    <p className="mt-1">00h00 à 00h00 · {report.timezone}</p>
                    <p className="mt-1">Consultation dynamique</p>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-2 border-t border-slate-200 pt-4 text-sm text-slate-700">
                  <p><strong>Agent :</strong> {report.agent.firstName} {report.agent.lastName}</p>
                  <p><strong>Matricule :</strong> {report.agent.matricule}</p>
                  <p><strong>Édité le :</strong> {formatDateTime(report.generatedAt)}</p>
                  <p><strong>Fuseau de référence :</strong> {report.timezone}</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 print:rounded-none print:border-0 print:border-b print:border-slate-300 print:px-0">
                <div className="flex items-start gap-3">
                  <CalendarCheck size={18} className="mt-0.5 shrink-0 text-[var(--brand)] print:hidden" />
                  <div>
                    <p className="font-bold text-slate-900">{formatCalendarDate(report.date)}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Période du {formatDateTime(report.period.start)} au {formatDateTime(report.period.end)} · {report.timezone}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4 print:grid-cols-4 print:gap-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 print:rounded-none print:border-slate-400">
                  <div className="flex items-center gap-2 text-emerald-700">
                    <ArrowDownCircle size={19} />
                    <p className="text-xs font-bold uppercase tracking-wide sm:text-sm">Dépôts confirmés</p>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">{report.deposits.count}</p>
                  <p className="mt-1 text-sm font-bold text-emerald-700 sm:text-base">{formatMoney(report.deposits.amount)}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 print:rounded-none print:border-slate-400">
                  <div className="flex items-center gap-2 text-rose-700">
                    <ArrowUpCircle size={19} />
                    <p className="text-xs font-bold uppercase tracking-wide sm:text-sm">Retraits confirmés</p>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">{report.withdrawals.count}</p>
                  <p className="mt-1 text-sm font-bold text-rose-700 sm:text-base">{formatMoney(report.withdrawals.amount)}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 print:rounded-none print:border-slate-400">
                  <div className="flex items-center gap-2 text-slate-700">
                    <ListChecks size={19} className="text-[var(--brand)]" />
                    <p className="text-xs font-bold uppercase tracking-wide sm:text-sm">Total opérations</p>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">{report.totals.operationsCount}</p>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">Dépôts + retraits confirmés</p>
                </div>

                <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-1 print:col-span-1 print:rounded-none print:border-slate-400">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Scale size={19} className="text-[var(--brand)]" />
                    <p className="text-xs font-bold uppercase tracking-wide sm:text-sm">Net des mouvements</p>
                  </div>
                  <p className={`mt-3 text-xl font-bold sm:text-2xl ${Number(report.totals.netAmount) < 0 ? "text-rose-700" : "text-[var(--brand)]"}`}>
                    {formatMoney(report.totals.netAmount)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">Dépôts − retraits confirmés</p>
                </div>
              </div>

              <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white print:mt-8 print:rounded-none print:border-x-0 print:border-b-0 print:border-t print:border-slate-400">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 print:border-slate-300 print:px-0">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Détail des opérations de la journée</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {report.operations.length} opération{report.operations.length > 1 ? "s" : ""} enregistrée{report.operations.length > 1 ? "s" : ""} côté serveur
                    </p>
                  </div>
                  {nonConfirmedCount > 0 && (
                    <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                      {nonConfirmedCount} non confirmée{nonConfirmedCount > 1 ? "s" : ""} exclue{nonConfirmedCount > 1 ? "s" : ""} des totaux
                    </span>
                  )}
                </div>

                {report.operations.length === 0 ? (
                  <div className="px-5 py-12 text-center print:px-0">
                    <ListChecks size={28} className="mx-auto text-slate-300" />
                    <p className="mt-3 text-sm text-slate-500">Aucune opération enregistrée pour cette journée.</p>
                  </div>
                ) : (
                  <>
                    <div className="divide-y divide-slate-100 print:hidden">
                      {report.operations.map((operation) => (
                        <div key={operation.id} className="flex items-start gap-3 px-4 py-4 sm:px-5">
                          <div className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
                            operation.type === "DEPOSIT"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}>
                            {operation.type === "DEPOSIT"
                              ? <ArrowDownCircle size={19} />
                              : <ArrowUpCircle size={19} />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <p className="text-sm font-bold text-slate-900">{operation.reference}</p>
                              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                operation.status === "CONFIRMED"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                              }`}>
                                {statusLabel(operation.status)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              {operation.saver.firstName} {operation.saver.lastName} · {operation.account.accountNumber} · {operation.product.name}
                            </p>
                            <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                              <Clock size={12} />
                              {formatDateTime(operation.operationDate)}
                              <span>·</span>
                              {operation.type === "DEPOSIT" ? "Dépôt" : "Retrait"}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className={`text-sm font-bold ${
                              operation.status !== "CONFIRMED"
                                ? "text-slate-400 line-through"
                                : operation.type === "DEPOSIT"
                                  ? "text-emerald-700"
                                  : "text-rose-700"
                            }`}>
                              {operation.type === "DEPOSIT" ? "+" : "−"}{formatMoney(operation.amount)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <table className="hidden w-full border-collapse text-left text-xs print:table">
                      <thead>
                        <tr className="border-b border-slate-300 text-[10px] uppercase tracking-wide text-slate-500">
                          <th className="py-2 pr-3 font-bold">Heure</th>
                          <th className="py-2 pr-3 font-bold">Référence</th>
                          <th className="py-2 pr-3 font-bold">Type</th>
                          <th className="py-2 pr-3 font-bold">Épargnant / Compte</th>
                          <th className="py-2 pr-3 text-right font-bold">Montant</th>
                          <th className="py-2 text-right font-bold">Statut</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.operations.map((operation) => (
                          <tr key={operation.id} className="border-b border-slate-200">
                            <td className="py-2 pr-3 whitespace-nowrap text-slate-600">{formatTime(operation.operationDate)}</td>
                            <td className="py-2 pr-3 font-bold text-slate-900">{operation.reference}</td>
                            <td className="py-2 pr-3 text-slate-700">{operation.type === "DEPOSIT" ? "Dépôt" : "Retrait"}</td>
                            <td className="py-2 pr-3">
                              <p className="font-semibold text-slate-800">{operation.saver.firstName} {operation.saver.lastName}</p>
                              <p className="text-slate-500">{operation.account.accountNumber}</p>
                            </td>
                            <td className={`py-2 pr-3 text-right font-bold whitespace-nowrap ${
                              operation.status !== "CONFIRMED"
                                ? "text-slate-400 line-through"
                                : operation.type === "DEPOSIT"
                                  ? "text-emerald-700"
                                  : "text-rose-700"
                            }`}>
                              {operation.type === "DEPOSIT" ? "+" : "−"}{formatMoney(operation.amount)}
                            </td>
                            <td className="py-2 text-right font-semibold text-slate-700">{statusLabel(operation.status)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </section>

              <div className="mt-5 hidden border-t border-slate-300 pt-3 text-[11px] leading-relaxed text-slate-500 print:block">
                <p>
                  Récapitulatif calculé à partir des seules transactions confirmées de l&apos;agent pour la journée du {formatCalendarDate(report.date)} ({report.timezone}).
                  Seules les transactions au statut CONFIRMED alimentent les totaux financiers. Les opérations rejetées sont exclues des totaux.
                </p>
                <p className="mt-1">
                  Consultation dynamique sans validation définitive. Les dépôts en attente de synchronisation sont exclus de ce récapitulatif et seront rattachés à leur date de confirmation serveur.
                </p>
              </div>
            </>
          ) : null}

          <section className="mt-6 rounded-xl border border-amber-200 bg-white p-5 print:hidden">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700">
                  <CloudOff size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Dépôts en attente de synchronisation</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Opérations conservées uniquement sur cet appareil. Elles sont exclues des totaux de clôture et seront rattachées à leur date de confirmation serveur.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                {localPending.length}
              </span>
            </div>

            {localPending.length === 0 ? (
              <p className="mt-4 rounded-lg bg-slate-50 px-4 py-4 text-sm text-slate-500">
                Aucun dépôt local en attente de synchronisation.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-100">
                {localPending.map((deposit) => (
                  <div key={deposit.id} className="flex items-start gap-3 px-4 py-3 text-sm">
                    <Clock size={16} className="mt-0.5 shrink-0 text-amber-600" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900">{deposit.saverName || "Épargnant"}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {deposit.accountNumber} · {deposit.productName}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Saisi le {formatDateTime(deposit.createdAt)}
                      </p>
                      {deposit.syncError && <p className="mt-1 text-xs text-red-700">{deposit.syncError}</p>}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-bold text-amber-700">{formatMoney(String(deposit.amount))}</p>
                      <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        deposit.status === "SYNC_ERROR"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-800"
                      }`}>
                        {localStatusLabel(deposit.status)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-slate-400">
              Un dépôt déjà synchronisé apparaît uniquement dans les transactions confirmées ci-dessus, jamais dans cette section.
            </p>
          </section>
        </Container>
      </main>
    </ProtectedSpace>
  );
}
