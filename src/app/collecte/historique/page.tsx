"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Printer,
  ReceiptText,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { TransactionReceipt } from "@/components/collecte/TransactionReceipt";
import { Container } from "@/components/ui/Container";
import { getAuthContext } from "@/lib/auth";
import { formatDateTime, formatMoney } from "@/lib/format";
import {
  formatSyncResult,
  getLocalDeposits,
  OFFLINE_DEPOSITS_UPDATED_EVENT,
  OFFLINE_SYNC_COMPLETED_EVENT,
  syncPendingDeposits,
  type LocalDeposit,
  type SyncResult,
} from "@/lib/offlineDeposits";

type OperationType = "DEPOSIT" | "WITHDRAWAL";
type OperationStatus = "CONFIRMED" | "REJECTED";

type Operation = {
  id: string;
  reference: string;
  type: OperationType;
  amount: string;
  balanceBefore: string | null;
  balanceAfter: string | null;
  status: OperationStatus;
  operationDate: string;
  compteEpargne: {
    accountNumber: string;
    epargnant: { firstName: string; lastName: string; clientCode: string };
    produit: { name: string; code: string };
  };
};

type OperationDetail = Operation & {
  institution: { id?: string; name: string; logoUrl: string | null };
  agent: { id?: string; user: { firstName: string; lastName: string } };
};

type OperationsSummary = {
  deposits: { count: number; amount: string };
  withdrawals: { count: number; amount: string };
  rejectedCount: number;
  totals: { confirmedCount: number; netAmount: string };
};

type OperationsPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type OperationsResponse = {
  items: Operation[];
  summary: OperationsSummary;
  pagination: OperationsPagination;
};

type AppliedFilters = {
  search: string;
  type: string;
  status: string;
  dateFrom: string;
  dateTo: string;
  page: number;
};

const EMPTY_FILTERS: AppliedFilters = {
  search: "",
  type: "",
  status: "",
  dateFrom: "",
  dateTo: "",
  page: 1,
};

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

function operationTypeLabel(type: OperationType): string {
  return type === "DEPOSIT" ? "Dépôt" : "Retrait";
}

function statusLabel(status: OperationStatus): string {
  return status === "CONFIRMED" ? "Confirmée" : "Rejetée";
}

function localStatusLabel(status: LocalDeposit["status"]): string {
  if (status === "PENDING_SYNC") return "En attente";
  if (status === "SYNC_ERROR") return "Erreur temporaire";
  if (status === "SYNCED") return "Synchronisé";
  return "Rejeté";
}

function localStatusClassName(status: LocalDeposit["status"]): string {
  if (status === "SYNCED") return "bg-emerald-50 text-emerald-700";
  if (status === "REJECTED") return "bg-red-50 text-red-700";
  if (status === "SYNC_ERROR") return "bg-amber-50 text-amber-800";
  return "bg-slate-100 text-slate-700";
}

function localStatusMessage(deposit: LocalDeposit): string {
  if (deposit.status === "PENDING_SYNC") {
    return "Pas encore confirmé : aucun solde n'a été modifié.";
  }
  if (deposit.status === "SYNC_ERROR") {
    return "Erreur temporaire : pas encore confirmé, aucun solde n'a été modifié.";
  }
  if (deposit.status === "SYNCED") {
    const reference = deposit.serverReference ? ` ${deposit.serverReference}` : "";
    return `Synchronisé : transaction serveur${reference}. Cette trace locale n'est pas une seconde opération.`;
  }
  return "Rejeté : aucun enregistrement serveur, aucun solde n'a été modifié.";
}

function syncResultClassName(result: SyncResult): string {
  if (result.offline) return "border-amber-200 bg-amber-50 text-amber-900";
  if (result.synced > 0 && result.temporaryErrors === 0 && result.rejected === 0) {
    return "border-emerald-200 bg-emerald-50 text-emerald-900";
  }
  if (result.temporaryErrors > 0 || result.rejected > 0) {
    return "border-amber-200 bg-amber-50 text-amber-900";
  }
  return "border-slate-200 bg-slate-50 text-slate-700";
}

export default function OperationsHistoryPage() {
  const [items, setItems] = useState<Operation[]>([]);
  const [summary, setSummary] = useState<OperationsSummary | null>(null);
  const [pagination, setPagination] = useState<OperationsPagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [typeInput, setTypeInput] = useState("");
  const [statusInput, setStatusInput] = useState("");
  const [dateFromInput, setDateFromInput] = useState("");
  const [dateToInput, setDateToInput] = useState("");
  const [query, setQuery] = useState<AppliedFilters>(EMPTY_FILTERS);

  const [selected, setSelected] = useState<OperationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const detailRequestRef = useRef(0);

  const [localDeposits, setLocalDeposits] = useState<LocalDeposit[]>([]);
  const [localError, setLocalError] = useState("");
  const [syncing, setSyncing] = useState<string | null>(null);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadOperations() {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (query.search) params.set("search", query.search);
      if (query.type) params.set("type", query.type);
      if (query.status) params.set("status", query.status);
      if (query.dateFrom) params.set("dateFrom", query.dateFrom);
      if (query.dateTo) params.set("dateTo", query.dateTo);
      params.set("page", String(query.page));
      params.set("limit", "20");

      try {
        const response = await fetch(
          `${apiBaseUrl}/collecte/operations?${params.toString()}`,
          { credentials: "include", signal: controller.signal },
        );
        const body = await response.json().catch(() => null) as
          | { data?: OperationsResponse; error?: { message?: string } }
          | null;
        if (!active) return;

        if (!response.ok || !body?.data) {
          setItems([]);
          setSummary(null);
          setPagination(null);
          setError(body?.error?.message ?? "Historique inaccessible.");
        } else {
          setItems(body.data.items);
          setSummary(body.data.summary);
          setPagination(body.data.pagination);
        }
      } catch (cause) {
        if (!active) return;
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setItems([]);
        setSummary(null);
        setPagination(null);
        setError("Impossible de joindre l'API.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadOperations();
    return () => {
      active = false;
      controller.abort();
    };
  }, [query, reloadToken]);

  const refreshLocalDeposits = useCallback(async () => {
    const context = await getAuthContext();
    if (
      !context?.userId
      || !context.institutionId
      || !context.roleCodes.includes("AGENT_COLLECTEUR")
    ) {
      return;
    }
    try {
      const local = await getLocalDeposits(context.userId, context.institutionId);
      setLocalDeposits(local);
      setLocalError("");
    } catch {
      setLocalError("Impossible de lire les dépôts stockés sur cet appareil.");
    }
  }, []);

  const openDetails = useCallback(async (id: string, type?: OperationType) => {
    const requestId = detailRequestRef.current + 1;
    detailRequestRef.current = requestId;
    setSelected(null);
    setDetailLoading(true);
    setDetailError("");

    try {
      const candidates: OperationType[] = type ? [type] : ["DEPOSIT", "WITHDRAWAL"];
      for (const candidate of candidates) {
        const response = await fetch(
          `${apiBaseUrl}/collecte/${candidate === "DEPOSIT" ? "depots" : "retraits"}/${encodeURIComponent(id)}`,
          { credentials: "include" },
        );
        const body = await response.json().catch(() => null) as
          | { data?: OperationDetail; error?: { message?: string } }
          | null;
        if (detailRequestRef.current !== requestId) return;

        if (response.ok && body?.data) {
          setSelected({ ...body.data, type: body.data.type ?? candidate });
          return;
        }
        if (response.status !== 404) {
          setDetailError(body?.error?.message ?? "Opération introuvable.");
          return;
        }
      }
      setDetailError("Opération introuvable.");
    } catch {
      if (detailRequestRef.current !== requestId) return;
      setDetailError("Impossible de joindre l'API.");
    } finally {
      if (detailRequestRef.current === requestId) setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const deepLinkId = params.get("id");
    const deepLinkType = params.get("type");
    const initialTimer = window.setTimeout(() => {
      if (!active) return;
      void refreshLocalDeposits();
      if (deepLinkId) {
        void openDetails(
          deepLinkId,
          deepLinkType === "DEPOSIT" || deepLinkType === "WITHDRAWAL"
            ? deepLinkType
            : undefined,
        );
      }
    }, 0);

    const onDepositsUpdated = () => {
      if (active) void refreshLocalDeposits();
    };
    const onSyncCompleted = (event: Event) => {
      if (!active) return;
      const result = (event as CustomEvent<SyncResult>).detail;
      if (!result) return;
      if (result.total > 0 || (result.offline && result.remaining > 0)) {
        setSyncResult(result);
        if (result.synced > 0 || result.rejected > 0) {
          setReloadToken((value) => value + 1);
        }
      }
    };
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);

    window.addEventListener(OFFLINE_DEPOSITS_UPDATED_EVENT, onDepositsUpdated);
    window.addEventListener(OFFLINE_SYNC_COMPLETED_EVENT, onSyncCompleted);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      active = false;
      window.clearTimeout(initialTimer);
      window.removeEventListener(OFFLINE_DEPOSITS_UPDATED_EVENT, onDepositsUpdated);
      window.removeEventListener(OFFLINE_SYNC_COMPLETED_EVENT, onSyncCompleted);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [openDetails, refreshLocalDeposits]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery({
      search: searchInput.trim(),
      type: typeInput,
      status: statusInput,
      dateFrom: dateFromInput,
      dateTo: dateToInput,
      page: 1,
    });
  }

  function resetFilters() {
    setSearchInput("");
    setTypeInput("");
    setStatusInput("");
    setDateFromInput("");
    setDateToInput("");
    setQuery(EMPTY_FILTERS);
  }

  async function synchronize(depositId?: string) {
    if (syncing) return;
    const context = await getAuthContext();
    if (!context?.userId || !context.institutionId) {
      setLocalError("Votre session ne permet pas de synchroniser les dépôts.");
      return;
    }
    setSyncing(depositId ?? "ALL");
    setLocalError("");
    try {
      const result = await syncPendingDeposits(
        context.userId,
        context.institutionId,
        depositId ? { depositId } : {},
      );
      setSyncResult(result);
      await refreshLocalDeposits();
    } catch {
      setLocalError("La synchronisation a échoué. Réessayez lorsque la connexion est disponible.");
    } finally {
      setSyncing(null);
    }
  }

  const hasActiveFilters = Boolean(
    query.search || query.type || query.status || query.dateFrom || query.dateTo,
  );
  const totalPages = pagination ? Math.max(pagination.totalPages, 1) : 1;

  return (
    <ProtectedSpace roleCode="AGENT_COLLECTEUR">
      <main className="min-h-[calc(100vh-76px)] py-6 sm:py-10 print:min-h-0 print:py-0">
        <Container className="print:max-w-none print:px-0">
          <div className="print:hidden">
            <p className="text-sm font-bold text-[var(--brand)]">Mes opérations</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Historique des opérations</h1>
            <p className="mt-2 text-sm text-slate-500">
              Dépôts et retraits enregistrés sur le serveur. Les dates et heures sont exprimées dans le fuseau Africa/Lome.
            </p>
          </div>

          {summary && (
            <section className="mt-7 print:hidden" aria-label="Résumé des opérations filtrées">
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
                  <p className="text-xs font-semibold text-slate-500 sm:text-sm">Opérations rejetées</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">{summary.rejectedCount}</p>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">Exclues des totaux</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                  <p className="text-xs font-semibold text-slate-500 sm:text-sm">Net des mouvements</p>
                  <p className={`mt-2 text-xl font-bold sm:text-2xl ${Number(summary.totals.netAmount) < 0 ? "text-rose-700" : "text-[var(--brand)]"}`}>
                    {formatMoney(summary.totals.netAmount)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    {summary.totals.confirmedCount} opération(s) confirmée(s) · dépôts − retraits
                  </p>
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Résumé calculé sur l&apos;ensemble des opérations serveur correspondant aux filtres, toutes pages confondues. Les dépôts hors ligne sont suivis séparément ci-dessous.
              </p>
            </section>
          )}

          {syncResult && (
            <div
              role="status"
              className={`mt-5 rounded-xl border px-4 py-3 text-sm font-semibold print:hidden ${syncResultClassName(syncResult)}`}
            >
              {formatSyncResult(syncResult)}
            </div>
          )}

          {(localDeposits.length > 0 || localError) && (
            <section className="mt-5 rounded-xl border border-amber-200 bg-white p-4 sm:p-5 print:hidden">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Suivi des dépôts hors ligne</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Opérations conservées sur cet appareil. Elles ne sont jamais comptées dans le résumé serveur ni mélangées avec les statuts des transactions serveur.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void synchronize()}
                  disabled={syncing !== null}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 disabled:opacity-50"
                >
                  <RefreshCw size={16} className={syncing === "ALL" ? "animate-spin" : ""} />
                  {syncing === "ALL" ? "Synchronisation..." : "Synchroniser les dépôts en attente"}
                </button>
              </div>

              {!online && (
                <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                  Vous êtes hors ligne : la synchronisation sera possible au retour de la connexion.
                </p>
              )}
              {localError && (
                <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {localError}
                </p>
              )}

              {localDeposits.length > 0 && (
              <div className="mt-4 divide-y divide-slate-100">
                {localDeposits.map((deposit) => (
                  <div key={deposit.id} className="grid gap-3 py-4 text-sm sm:grid-cols-[1fr_auto]">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{deposit.saverName || "Épargnant"}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {deposit.accountNumber} · {deposit.productName || "Produit"} · saisi le {formatDateTime(deposit.createdAt)}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-slate-700">
                        {localStatusMessage(deposit)}
                      </p>
                      {deposit.status === "SYNCED" && deposit.serverTransactionId && (
                        <button
                          type="button"
                          onClick={() => void openDetails(deposit.serverTransactionId as string, "DEPOSIT")}
                          className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800"
                        >
                          Voir la transaction serveur
                        </button>
                      )}
                      <p className="mt-2 text-xs text-slate-500">
                        {deposit.attempts === 0
                          ? "Aucune tentative de synchronisation"
                          : `${deposit.attempts} tentative(s)${deposit.lastSyncAttemptAt ? ` · dernière le ${formatDateTime(deposit.lastSyncAttemptAt)}` : ""}`}
                      </p>
                      {deposit.syncError && (
                        <p className="mt-1 text-xs font-semibold text-red-700">{deposit.syncError}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-end">
                      <p className="font-bold text-[var(--brand)]">{formatMoney(deposit.amount)}</p>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${localStatusClassName(deposit.status)}`}>
                        {localStatusLabel(deposit.status)}
                      </span>
                      {deposit.status === "SYNC_ERROR" && (
                        <button
                          type="button"
                          onClick={() => void synchronize(deposit.id)}
                          disabled={syncing !== null}
                          className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 disabled:opacity-50"
                        >
                          <RefreshCw size={14} className={syncing === deposit.id ? "animate-spin" : ""} />
                          {syncing === deposit.id ? "Nouvelle tentative..." : "Réessayer"}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              )}
            </section>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.92fr] print:mt-0 print:block">
            <section className="rounded-xl border border-slate-200 bg-white print:hidden">
              <form onSubmit={applyFilters} className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative sm:col-span-2 lg:col-span-4">
                  <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Référence ou numéro de compte"
                    aria-label="Rechercher par référence ou numéro de compte"
                    className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm"
                  />
                </div>
                <select
                  value={typeInput}
                  onChange={(event) => setTypeInput(event.target.value)}
                  aria-label="Type d'opération"
                  className="h-10 rounded-lg border border-slate-200 px-3 text-sm"
                >
                  <option value="">Tous les types</option>
                  <option value="DEPOSIT">Dépôts</option>
                  <option value="WITHDRAWAL">Retraits</option>
                </select>
                <select
                  value={statusInput}
                  onChange={(event) => setStatusInput(event.target.value)}
                  aria-label="Statut de l'opération"
                  className="h-10 rounded-lg border border-slate-200 px-3 text-sm"
                >
                  <option value="">Tous les statuts</option>
                  <option value="CONFIRMED">Confirmées</option>
                  <option value="REJECTED">Rejetées</option>
                </select>
                <label className="block text-xs font-bold text-slate-500">
                  Du
                  <input
                    type="date"
                    value={dateFromInput}
                    onChange={(event) => setDateFromInput(event.target.value)}
                    aria-label="Date de début"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800"
                  />
                </label>
                <label className="block text-xs font-bold text-slate-500">
                  Au
                  <input
                    type="date"
                    value={dateToInput}
                    onChange={(event) => setDateToInput(event.target.value)}
                    aria-label="Date de fin"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800"
                  />
                </label>
                <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
                  <button
                    type="submit"
                    className="h-10 rounded-lg bg-[var(--brand)] px-4 text-sm font-bold text-white"
                  >
                    Appliquer les filtres
                  </button>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-bold text-slate-700"
                  >
                    Réinitialiser
                  </button>
                </div>
              </form>

              {loading ? (
                <p className="px-5 py-10 text-sm text-slate-500">Chargement des opérations...</p>
              ) : error ? (
                <div role="alert" className="px-5 py-8">
                  <p className="text-sm font-semibold text-red-700">{error}</p>
                  <button
                    type="button"
                    onClick={() => setReloadToken((value) => value + 1)}
                    className="mt-3 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
                  >
                    Réessayer
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <ReceiptText size={28} className="mx-auto text-slate-300" />
                  <p className="mt-3 text-sm text-slate-500">
                    {hasActiveFilters
                      ? "Aucune opération ne correspond à ces filtres."
                      : "Aucune opération enregistrée."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const isDeposit = item.type === "DEPOSIT";
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => void openDetails(item.id, item.type)}
                        className={`flex w-full flex-col gap-3 px-4 py-4 text-left sm:flex-row sm:items-center sm:gap-4 ${
                          selected?.id === item.id ? "bg-[var(--brand-soft)]" : "hover:bg-slate-50"
                        }`}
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
                          <p className="text-sm font-bold text-slate-900">
                            {operationTypeLabel(item.type)} · {item.reference}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.compteEpargne.epargnant.firstName} {item.compteEpargne.epargnant.lastName}
                            {" · "}{item.compteEpargne.accountNumber}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">{formatDateTime(item.operationDate)}</p>
                        </div>
                        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                          <p className={`text-sm font-bold ${isDeposit ? "text-emerald-700" : "text-rose-700"}`}>
                            {isDeposit ? "+" : "−"}{formatMoney(item.amount)}
                          </p>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            item.status === "CONFIRMED"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                          >
                            {statusLabel(item.status)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {pagination && pagination.total > 0 && !error && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm">
                  <p className="text-xs text-slate-500 sm:text-sm">
                    {pagination.total} opération{pagination.total > 1 ? "s" : ""} · page {pagination.page} / {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={loading || pagination.page <= 1}
                      onClick={() => setQuery((current) => ({ ...current, page: Math.max(current.page - 1, 1) }))}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40"
                    >
                      Précédent
                    </button>
                    <button
                      type="button"
                      disabled={loading || pagination.page >= totalPages}
                      onClick={() => setQuery((current) => ({ ...current, page: current.page + 1 }))}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40"
                    >
                      Suivant
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print:border-0 print:p-0">
              {detailLoading ? (
                <p className="text-sm text-slate-500 print:hidden">Chargement du détail...</p>
              ) : selected ? (
                <>
                  <div className="flex items-start justify-between gap-4 print:hidden">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                        Détail de l&apos;opération
                      </p>
                      <h2 className="mt-1 text-xl font-bold text-slate-900">{selected.reference}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      aria-label="Fermer le détail"
                      className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500"
                    >
                      <X size={17} />
                    </button>
                  </div>
                  <div className="mt-4 print:mt-0">
                    <TransactionReceipt
                      transaction={{
                        ...selected,
                        type: selected.type,
                      }}
                      institution={selected.institution ?? { name: "KOLLEKT", logoUrl: null }}
                      agent={selected.agent?.user ?? { firstName: "", lastName: "" }}
                    />
                  </div>
                  {selected.status === "CONFIRMED" ? (
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 print:hidden"
                    >
                      <Printer size={17} />
                      Imprimer le justificatif
                    </button>
                  ) : (
                    <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800 print:hidden">
                      Transaction rejetée : aucun justificatif de confirmation n&apos;est imprimable.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-slate-500 print:hidden">
                  Sélectionnez une opération pour consulter son détail et son justificatif.
                </p>
              )}
              {detailError && (
                <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 print:hidden">
                  {detailError}
                </p>
              )}
            </section>
          </div>
        </Container>
      </main>
    </ProtectedSpace>
  );
}
