export type LocalDepositStatus =
  | "PENDING_SYNC"
  | "SYNC_ERROR"
  | "SYNCED"
  | "REJECTED";

export type LocalDeposit = {
  id: string;
  agentId: string;
  institutionId: string;
  accountId: string;
  accountNumber: string;
  saverName: string;
  productName: string;
  amount: number;
  createdAt: string;
  idempotencyKey: string;
  status: LocalDepositStatus;
  attempts: number;
  lastSyncAttemptAt?: string;
  syncError?: string;
  serverTransactionId?: string;
  serverReference?: string;
};

export type SyncResult = {
  offline: boolean;
  total: number;
  synced: number;
  rejected: number;
  temporaryErrors: number;
  remaining: number;
};

export const OFFLINE_DEPOSITS_UPDATED_EVENT = "kollekt:offline-deposits-updated";
export const OFFLINE_SYNC_COMPLETED_EVENT = "kollekt:offline-sync-completed";

export function notifyOfflineDepositsUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OFFLINE_DEPOSITS_UPDATED_EVENT));
  }
}

export function formatSyncResult(result: SyncResult): string {
  if (result.offline) {
    return `Hors ligne : synchronisation impossible pour le moment. ${result.remaining} dépôt(s) restent en attente.`;
  }
  if (result.total === 0) {
    return "Aucun dépôt en attente de synchronisation.";
  }
  const parts = [
    `${result.synced} synchronisé(s)`,
    `${result.rejected} rejeté(s)`,
    `${result.temporaryErrors} erreur(s) temporaire(s)`,
  ];
  return `Synchronisation terminée : ${parts.join(", ")}. ${result.remaining} dépôt(s) restent en attente.`;
}

const DB_NAME = "kollekt-offline";
const DB_VERSION = 1;
const STORE_NAME = "deposits";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB n'est pas disponible."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("agentId", "agentId", { unique: false });
        store.createIndex("institutionId", "institutionId", { unique: false });
        store.createIndex("status", "status", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Impossible d'ouvrir IndexedDB."));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const request = action(store);
    request.onsuccess = () => resolve(request.result as T);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => database.close();
  });
}

async function putLocalDeposit(deposit: LocalDeposit): Promise<void> {
  await withStore("readwrite", (store) => store.put(deposit));
}

export async function saveLocalDeposit(deposit: LocalDeposit): Promise<void> {
  await putLocalDeposit(deposit);
  notifyOfflineDepositsUpdated();
}

export async function updateLocalDeposit(deposit: LocalDeposit): Promise<void> {
  await putLocalDeposit(deposit);
  notifyOfflineDepositsUpdated();
}

export async function getLocalDeposits(
  agentId: string,
  institutionId: string,
): Promise<LocalDeposit[]> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();
    request.onsuccess = () => {
      const items = (request.result as LocalDeposit[])
        .filter((item) => item.agentId === agentId && item.institutionId === institutionId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      resolve(items);
    };
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => database.close();
  });
}

export async function getPendingLocalDeposits(
  agentId: string,
  institutionId: string,
): Promise<LocalDeposit[]> {
  const items = await getLocalDeposits(agentId, institutionId);
  return items.filter((item) =>
    item.status === "PENDING_SYNC" || item.status === "SYNC_ERROR",
  );
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `DEP-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

type SyncResponseBody = {
  data?: {
    transaction?: {
      id?: unknown;
      reference?: unknown;
      type?: unknown;
      status?: unknown;
      amount?: unknown;
      institutionId?: unknown;
      compteEpargneId?: unknown;
      idempotencyKey?: unknown;
    };
    institution?: { id?: unknown };
    agent?: { id?: unknown; userId?: unknown };
  };
  error?: { message?: string };
};

function amountsMatch(localAmount: number, serverAmount: unknown): boolean {
  if (!Number.isInteger(localAmount) || localAmount <= 0) return false;
  if (typeof serverAmount !== "string" && typeof serverAmount !== "number") return false;
  const raw = String(serverAmount).trim();
  const match = /^(\d+)(?:\.(\d+))?$/.exec(raw);
  if (!match) return false;
  const integerPart = match[1].replace(/^0+(?=\d)/, "");
  const fractionPart = (match[2] ?? "").replace(/0+$/, "");
  return fractionPart === "" && integerPart === String(localAmount);
}

export function isMatchingServerDeposit(
  deposit: Pick<
    LocalDeposit,
    "institutionId" | "agentId" | "accountId" | "amount" | "idempotencyKey"
  >,
  body: SyncResponseBody | null,
): boolean {
  const transaction = body?.data?.transaction;
  if (!transaction) return false;
  if (typeof transaction.id !== "string" || !transaction.id) return false;
  if (typeof transaction.reference !== "string" || !transaction.reference) return false;
  if (transaction.type !== "DEPOSIT") return false;
  if (transaction.status !== "CONFIRMED") return false;
  if (transaction.institutionId !== deposit.institutionId) return false;
  if (transaction.compteEpargneId !== deposit.accountId) return false;
  if (transaction.idempotencyKey !== deposit.idempotencyKey) return false;
  if (!amountsMatch(deposit.amount, transaction.amount)) return false;
  if (body?.data?.institution?.id !== deposit.institutionId) return false;
  if (body?.data?.agent?.userId !== deposit.agentId) return false;
  return true;
}

let syncQueue: Promise<void> = Promise.resolve();

async function runSync(
  agentId: string,
  institutionId: string,
  depositId?: string,
): Promise<SyncResult> {
  const pendingAll = await getPendingLocalDeposits(agentId, institutionId);
  const pending = depositId
    ? pendingAll.filter((item) => item.id === depositId)
    : pendingAll;

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      offline: true,
      total: 0,
      synced: 0,
      rejected: 0,
      temporaryErrors: 0,
      remaining: pendingAll.length,
    };
  }

  if (pending.length === 0) {
    return {
      offline: false,
      total: 0,
      synced: 0,
      rejected: 0,
      temporaryErrors: 0,
      remaining: pendingAll.length,
    };
  }

  const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");
  let synced = 0;
  let rejected = 0;
  let temporaryErrors = 0;

  for (const deposit of pending) {
    const attempts = deposit.attempts + 1;
    const attemptedAt = new Date().toISOString();
    try {
      const response = await fetch(`${apiBaseUrl}/collecte/depots`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: deposit.accountId,
          amount: deposit.amount,
          idempotencyKey: deposit.idempotencyKey,
        }),
      });
      const body = await response.json().catch(() => null) as SyncResponseBody | null;

      if (response.ok) {
        if (isMatchingServerDeposit(deposit, body) && body?.data?.transaction) {
          const transaction = body.data.transaction as {
            id: string;
            reference: string;
          };
          await putLocalDeposit({
            ...deposit,
            status: "SYNCED",
            attempts,
            lastSyncAttemptAt: attemptedAt,
            syncError: undefined,
            serverTransactionId: transaction.id,
            serverReference: transaction.reference,
          });
          synced += 1;
          continue;
        }

        await putLocalDeposit({
          ...deposit,
          status: "SYNC_ERROR",
          attempts,
          lastSyncAttemptAt: attemptedAt,
          syncError: "Reponse serveur non conforme au depot local. Synchronisation refusee.",
        });
        temporaryErrors += 1;
        continue;
      }

      const definitive =
        response.status >= 400 &&
        response.status < 500 &&
        response.status !== 401 &&
        response.status !== 429;
      await putLocalDeposit({
        ...deposit,
        status: definitive ? "REJECTED" : "SYNC_ERROR",
        attempts,
        lastSyncAttemptAt: attemptedAt,
        syncError: body?.error?.message ??
          (definitive ? "Synchronisation rejetee par le serveur." : "Erreur temporaire de synchronisation."),
      });
      if (definitive) rejected += 1;
      else temporaryErrors += 1;
    } catch {
      await putLocalDeposit({
        ...deposit,
        status: "SYNC_ERROR",
        attempts,
        lastSyncAttemptAt: attemptedAt,
        syncError: "Erreur temporaire de synchronisation.",
      });
      temporaryErrors += 1;
    }
  }

  const remaining = (await getPendingLocalDeposits(agentId, institutionId)).length;
  notifyOfflineDepositsUpdated();

  return {
    offline: false,
    total: pending.length,
    synced,
    rejected,
    temporaryErrors,
    remaining,
  };
}

export function syncPendingDeposits(
  agentId: string,
  institutionId: string,
  options: { depositId?: string } = {},
): Promise<SyncResult> {
  const task = syncQueue.then(
    () => runSync(agentId, institutionId, options.depositId),
    () => runSync(agentId, institutionId, options.depositId),
  );
  syncQueue = task.then(() => undefined, () => undefined);
  return task.then((result) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<SyncResult>(OFFLINE_SYNC_COMPLETED_EVENT, { detail: result }),
      );
    }
    return result;
  });
}
