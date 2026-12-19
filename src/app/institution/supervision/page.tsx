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
  Search,
  X,
} from "lucide-react";
import { ProtectedSpace } from "@/components/auth/ProtectedSpace";
import { TransactionReceipt } from "@/components/collecte/TransactionReceipt";
import { Container } from "@/components/ui/Container";
import { formatDateTime, formatMoney } from "@/lib/format";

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
  description: string | null;
  operationDate: string;
  syncedAt: string | null;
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

type OperationDetail = Operation & {
  institution: { id: string; name: string; logoUrl: string | null };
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
  agentId: string;
  agenceId: string;
  type: string;
  status: string;
  dateFrom: string;
  dateTo: string;
  page: number;
};

type AgentOption = {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  agence: { id: string; name: string; code: string } | null;
};

type AgencyOption = {
  id: string;
  name: string;
  code: string;
  city: string | null;
};

type OptionsPage<T> = {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

const OPTIONS_PAGE_SIZE = 20;

function agentOptionLabel(agent: AgentOption): string {
  return `${agent.firstName} ${agent.lastName} · ${agent.matricule}`;
}

function agentOptionSublabel(agent: AgentOption): string {
  return agent.agence ? `${agent.agence.name} (${agent.agence.code})` : "Sans agence";
}

function agencyOptionLabel(agency: AgencyOption): string {
  return `${agency.name} (${agency.code})`;
}

function agencyOptionSublabel(agency: AgencyOption): string {
  return agency.city ?? "Ville non renseignée";
}

const EMPTY_FILTERS: AppliedFilters = {
  search: "",
  agentId: "",
  agenceId: "",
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

type FilterPickerProps<T extends { id: string }> = {
  label: string;
  inputAriaLabel: string;
  placeholder: string;
  clearLabel: string;
  selectedId: string;
  selectedOption: T | null;
  inputValue: string;
  open: boolean;
  options: T[];
  total: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string;
  getLabel: (option: T) => string;
  getSublabel: (option: T) => string;
  onFocus: () => void;
  onInputChange: (value: string) => void;
  onClose: () => void;
  onSelect: (option: T) => void;
  onClear: () => void;
  onLoadMore: () => void;
};

function FilterPicker<T extends { id: string }>({
  label,
  inputAriaLabel,
  placeholder,
  clearLabel,
  selectedId,
  selectedOption,
  inputValue,
  open,
  options,
  total,
  hasMore,
  loading,
  loadingMore,
  error,
  getLabel,
  getSublabel,
  onFocus,
  onInputChange,
  onClose,
  onSelect,
  onClear,
  onLoadMore,
}: FilterPickerProps<T>) {
  const pinSelected = Boolean(
    selectedOption
    && selectedId
    && !options.some((option) => option.id === selectedId)
    && inputValue.trim() === "",
  );

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onClose();
        }
      }}
    >
      <span className="block text-xs font-bold text-slate-500">{label}</span>
      <div className="relative mt-1">
        <input
          value={inputValue}
          onChange={(event) => onInputChange(event.target.value)}
          onFocus={onFocus}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose();
          }}
          placeholder={placeholder}
          aria-label={inputAriaLabel}
          autoComplete="off"
          className="h-10 w-full rounded-lg border border-slate-200 px-3 pr-10 text-sm text-slate-800"
        />
        {selectedId && (
          <button
            type="button"
            aria-label={`Effacer le filtre ${label}`}
            onMouseDown={(event) => {
              event.preventDefault();
              onClear();
            }}
            className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={16} />
          </button>
        )}
      </div>
      {open && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-80 overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          <button
            type="button"
            onMouseDown={(event) => {
              event.preventDefault();
              onClear();
            }}
            className={`flex min-h-10 w-full items-center px-3 py-2 text-left text-sm font-bold ${
              !selectedId ? "bg-[var(--brand-soft)] text-[var(--brand)]" : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            {clearLabel}
          </button>
          {loading && (
            <p className="px-3 py-2 text-xs text-slate-500">Chargement…</p>
          )}
          {error && !loading && (
            <p role="alert" className="px-3 py-2 text-xs font-semibold text-red-700">{error}</p>
          )}
          {!loading && !error && options.length === 0 && !pinSelected && (
            <p className="px-3 py-2 text-xs text-slate-500">Aucun résultat pour cette recherche.</p>
          )}
          {pinSelected && selectedOption && (
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                onSelect(selectedOption);
              }}
              className="flex min-h-10 w-full flex-col justify-center px-3 py-2 text-left hover:bg-slate-50"
            >
              <span className="truncate text-sm font-bold text-slate-900">{getLabel(selectedOption)}</span>
              <span className="truncate text-xs text-slate-500">{getSublabel(selectedOption)}</span>
            </button>
          )}
          {options.map((option) => (
            <button
              type="button"
              key={option.id}
              onMouseDown={(event) => {
                event.preventDefault();
                onSelect(option);
              }}
              className={`flex min-h-10 w-full flex-col justify-center px-3 py-2 text-left hover:bg-slate-50 ${
                option.id === selectedId ? "bg-[var(--brand-soft)]" : ""
              }`}
            >
              <span className="truncate text-sm font-semibold text-slate-900">{getLabel(option)}</span>
              <span className="truncate text-xs text-slate-500">{getSublabel(option)}</span>
            </button>
          ))}
          {hasMore && (
            <button
              type="button"
              disabled={loadingMore}
              onMouseDown={(event) => {
                event.preventDefault();
                onLoadMore();
              }}
              className="flex min-h-10 w-full items-center justify-center border-t border-slate-100 px-3 py-2 text-xs font-bold text-[var(--brand)] hover:bg-slate-50 disabled:opacity-50"
            >
              {loadingMore ? "Chargement…" : `Charger plus (${options.length} / ${total})`}
            </button>
          )}
          {total > 0 && !hasMore && (
            <p className="border-t border-slate-100 px-3 py-1.5 text-[11px] text-slate-400">
              {options.length} résultat{options.length > 1 ? "s" : ""} sur {total}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function InstitutionSupervisionPage() {
  const [items, setItems] = useState<Operation[]>([]);
  const [summary, setSummary] = useState<OperationsSummary | null>(null);
  const [pagination, setPagination] = useState<OperationsPagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [agencies, setAgencies] = useState<AgencyOption[]>([]);

  const [searchInput, setSearchInput] = useState("");
  const [agentInput, setAgentInput] = useState("");
  const [agenceInput, setAgenceInput] = useState("");
  const [typeInput, setTypeInput] = useState("");
  const [statusInput, setStatusInput] = useState("");
  const [dateFromInput, setDateFromInput] = useState("");
  const [dateToInput, setDateToInput] = useState("");
  const [formError, setFormError] = useState("");
  const [query, setQuery] = useState<AppliedFilters>(EMPTY_FILTERS);

  const [selected, setSelected] = useState<OperationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const detailRequestRef = useRef(0);
  const detailSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!selected) return;
    if (window.matchMedia("(max-width: 1279px)").matches) {
      detailSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selected]);

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      try {
        const [agentsResponse, agenciesResponse] = await Promise.all([
          fetch(`${apiBaseUrl}/institution/agents?limit=100`, { credentials: "include" }),
          fetch(`${apiBaseUrl}/institution/agencies?limit=100`, { credentials: "include" }),
        ]);
        const agentsBody = await agentsResponse.json().catch(() => null) as
          | { data?: { items?: AgentOption[] } }
          | null;
        const agenciesBody = await agenciesResponse.json().catch(() => null) as
          | { data?: { items?: AgencyOption[] } }
          | null;
        if (!active) return;
        if (agentsResponse.ok && agentsBody?.data?.items) {
          setAgents(agentsBody.data.items);
        }
        if (agenciesResponse.ok && agenciesBody?.data?.items) {
          setAgencies(agenciesBody.data.items);
        }
      } catch {
        // Les filtres agent/agence restent disponibles mais sans options si l'API est injoignable.
      }
    }

    void loadOptions();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadOperations() {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (query.search) params.set("search", query.search);
      if (query.agentId) params.set("agentId", query.agentId);
      if (query.agenceId) params.set("agenceId", query.agenceId);
      if (query.type) params.set("type", query.type);
      if (query.status) params.set("status", query.status);
      if (query.dateFrom) params.set("dateFrom", query.dateFrom);
      if (query.dateTo) params.set("dateTo", query.dateTo);
      params.set("page", String(query.page));
      params.set("limit", "20");

      try {
        const response = await fetch(
          `${apiBaseUrl}/institution/operations?${params.toString()}`,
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
          setError(body?.error?.message ?? "Supervision inaccessible.");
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

  const openDetails = useCallback(async (id: string) => {
    const requestId = detailRequestRef.current + 1;
    detailRequestRef.current = requestId;
    setSelected(null);
    setDetailLoading(true);
    setDetailError("");

    try {
      const response = await fetch(
        `${apiBaseUrl}/institution/operations/${encodeURIComponent(id)}`,
        { credentials: "include" },
      );
      const body = await response.json().catch(() => null) as
        | { data?: OperationDetail; error?: { message?: string } }
        | null;
      if (detailRequestRef.current !== requestId) return;

      if (!response.ok || !body?.data) {
        setDetailError(body?.error?.message ?? "Opération introuvable.");
        return;
      }
      setSelected(body.data);
    } catch {
      if (detailRequestRef.current !== requestId) return;
      setDetailError("Impossible de joindre l'API.");
    } finally {
      if (detailRequestRef.current === requestId) setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const deepLinkId = new URLSearchParams(window.location.search).get("id");
    const timer = window.setTimeout(() => {
      if (!active) return;
      if (deepLinkId) void openDetails(deepLinkId);
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [openDetails]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (dateFromInput && dateToInput && dateFromInput > dateToInput) {
      setFormError("La date de début doit précéder ou égaler la date de fin.");
      return;
    }
    setQuery({
      search: searchInput.trim(),
      agentId: agentInput,
      agenceId: agenceInput,
      type: typeInput,
      status: statusInput,
      dateFrom: dateFromInput,
      dateTo: dateToInput,
      page: 1,
    });
  }

  function resetFilters() {
    setSearchInput("");
    setAgentInput("");
    setAgenceInput("");
    setTypeInput("");
    setStatusInput("");
    setDateFromInput("");
    setDateToInput("");
    setFormError("");
    setQuery(EMPTY_FILTERS);
  }

  const hasActiveFilters = Boolean(
    query.search
    || query.agentId
    || query.agenceId
    || query.type
    || query.status
    || query.dateFrom
    || query.dateTo,
  );
  const totalPages = pagination ? Math.max(pagination.totalPages, 1) : 1;
  const isNegativeNet = Boolean(summary?.totals.netAmount.startsWith("-"));

  return (
    <ProtectedSpace roleCode="RESPONSABLE_IMF">
      <main className="min-h-[calc(100vh-76px)] py-6 sm:py-10 print:min-h-0 print:py-0">
        <Container className="print:max-w-none print:px-0">
          <div className="print:hidden">
            <p className="text-sm font-bold text-[var(--brand)]">Pilotage</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Supervision financière</h1>
            <p className="mt-2 text-sm text-slate-500">
              Toutes les opérations de votre institution. Seules les transactions confirmées entrent dans les montants ; les rejetées sont comptées séparément. Dates et heures exprimées dans le fuseau Africa/Lome ; les dépôts hors ligne sont datés à leur confirmation serveur.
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
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">Exclues des montants</p>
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
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Résumé calculé sur l&apos;ensemble des opérations serveur correspondant aux filtres, toutes pages confondues.
              </p>
            </section>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.92fr] print:mt-0 print:block">
            <section className="rounded-xl border border-slate-200 bg-white print:hidden">
              <form onSubmit={applyFilters} className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2">
                <div className="relative sm:col-span-2">
                  <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Référence, épargnant ou compte"
                    aria-label="Rechercher par référence, épargnant ou compte"
                    className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm"
                  />
                </div>
                <label className="block text-xs font-bold text-slate-500">
                  Agent
                  <select
                    value={agentInput}
                    onChange={(event) => setAgentInput(event.target.value)}
                    aria-label="Filtrer par agent"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800"
                  >
                    <option value="">Tous les agents</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.user.firstName} {agent.user.lastName} · {agent.matricule}
                        {agent.agence ? ` · ${agent.agence.name}` : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-bold text-slate-500">
                  Agence
                  <select
                    value={agenceInput}
                    onChange={(event) => setAgenceInput(event.target.value)}
                    aria-label="Filtrer par agence"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800"
                  >
                    <option value="">Toutes les agences</option>
                    {agencies.map((agency) => (
                      <option key={agency.id} value={agency.id}>
                        {agency.name} ({agency.code})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-bold text-slate-500">
                  Type
                  <select
                    value={typeInput}
                    onChange={(event) => setTypeInput(event.target.value)}
                    aria-label="Type d'opération"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800"
                  >
                    <option value="">Tous les types</option>
                    <option value="DEPOSIT">Dépôts</option>
                    <option value="WITHDRAWAL">Retraits</option>
                  </select>
                </label>
                <label className="block text-xs font-bold text-slate-500">
                  Statut
                  <select
                    value={statusInput}
                    onChange={(event) => setStatusInput(event.target.value)}
                    aria-label="Statut de l'opération"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800"
                  >
                    <option value="">Tous les statuts</option>
                    <option value="CONFIRMED">Confirmées</option>
                    <option value="REJECTED">Rejetées</option>
                  </select>
                </label>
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
                <div className="flex flex-wrap gap-2 sm:col-span-2">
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
                {formError && (
                  <p role="alert" className="text-xs font-semibold text-red-700 sm:col-span-2">
                    {formError}
                  </p>
                )}
              </form>

              {loading ? (
                <p className="px-5 py-10 text-sm text-slate-500">Chargement des opérations...</p>
              ) : error ? (
                <div role="alert" className="px-5 py-8">
                  <p className="text-sm font-semibold text-red-700">{error}</p>
                  <button
                    type="button"
                    onClick={() => setReloadToken((value) => value + 1)}
                    className="mt-3 h-10 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700"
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
                    const saver = item.compteEpargne.epargnant;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => void openDetails(item.id)}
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
                            {saver.firstName} {saver.lastName} · {saver.clientCode} · {item.compteEpargne.accountNumber}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.compteEpargne.produit.name} · {formatDateTime(item.operationDate)}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Agent : {item.agent
                              ? `${item.agent.firstName} ${item.agent.lastName}${item.agent.agence ? ` · ${item.agent.agence.name}` : ""}`
                              : "non renseigné"}
                          </p>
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
                      className="h-10 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 disabled:opacity-40"
                    >
                      Précédent
                    </button>
                    <button
                      type="button"
                      disabled={loading || pagination.page >= totalPages}
                      onClick={() => setQuery((current) => ({ ...current, page: current.page + 1 }))}
                      className="h-10 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 disabled:opacity-40"
                    >
                      Suivant
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section ref={detailSectionRef} className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print:border-0 print:p-0">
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
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500"
                    >
                      <X size={17} />
                    </button>
                  </div>
                  <dl className="mt-4 grid gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs sm:grid-cols-2 print:hidden">
                    <div>
                      <dt className="text-slate-400">Agence</dt>
                      <dd className="font-semibold text-slate-700">{selected.agent?.agence?.name ?? "Non renseignée"}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Matricule agent</dt>
                      <dd className="font-semibold text-slate-700">{selected.agent?.matricule ?? "Non renseigné"}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Code épargnant</dt>
                      <dd className="font-semibold text-slate-700">{selected.compteEpargne.epargnant.clientCode}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Code produit</dt>
                      <dd className="font-semibold text-slate-700">{selected.compteEpargne.produit.code}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Enregistrée le</dt>
                      <dd className="font-semibold text-slate-700">{formatDateTime(selected.operationDate)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Description</dt>
                      <dd className="font-semibold text-slate-700">{selected.description ?? "Aucune"}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 print:mt-0">
                    <TransactionReceipt
                      transaction={{
                        reference: selected.reference,
                        type: selected.type,
                        amount: selected.amount,
                        status: selected.status,
                        operationDate: selected.operationDate,
                        balanceBefore: selected.balanceBefore,
                        balanceAfter: selected.balanceAfter,
                        compteEpargne: {
                          accountNumber: selected.compteEpargne.accountNumber,
                          epargnant: selected.compteEpargne.epargnant,
                          produit: selected.compteEpargne.produit,
                        },
                      }}
                      institution={selected.institution}
                      agent={selected.agent
                        ? { firstName: selected.agent.firstName, lastName: selected.agent.lastName }
                        : { firstName: "", lastName: "" }}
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
