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

export async function saveLocalDeposit(deposit: LocalDeposit): Promise<void> {
  await withStore("readwrite", (store) => store.put(deposit));
}

export async function updateLocalDeposit(deposit: LocalDeposit): Promise<void> {
  await saveLocalDeposit(deposit);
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

export async function syncPendingDeposits(
  agentId: string,
  institutionId: string,
): Promise<{ remaining: number; synced: number; rejected: number }> {
  if (!navigator.onLine) {
    return {
      remaining: (await getPendingLocalDeposits(agentId, institutionId)).length,
      synced: 0,
      rejected: 0,
    };
  }

  const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");
  const pending = await getPendingLocalDeposits(agentId, institutionId);
  let synced = 0;
  let rejected = 0;

  for (const deposit of pending) {
    const attempts = deposit.attempts + 1;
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
      const body = await response.json().catch(() => null) as
        | { data?: { transaction?: { id: string; reference: string } }; error?: { message?: string } }
        | null;

      if (response.ok && body?.data?.transaction) {
        await updateLocalDeposit({
          ...deposit,
          status: "SYNCED",
          attempts,
          lastSyncAttemptAt: new Date().toISOString(),
          syncError: undefined,
          serverTransactionId: body.data.transaction.id,
          serverReference: body.data.transaction.reference,
        });
        synced += 1;
        continue;
      }

      const definitive =
        response.status >= 400 &&
        response.status < 500 &&
        response.status !== 401 &&
        response.status !== 429;
      await updateLocalDeposit({
        ...deposit,
        status: definitive ? "REJECTED" : "SYNC_ERROR",
        attempts,
        lastSyncAttemptAt: new Date().toISOString(),
        syncError: body?.error?.message ??
          (definitive ? "Synchronisation rejetee par le serveur." : "Erreur temporaire de synchronisation."),
      });
      if (definitive) rejected += 1;
    } catch {
      await updateLocalDeposit({
        ...deposit,
        status: "SYNC_ERROR",
        attempts,
        lastSyncAttemptAt: new Date().toISOString(),
        syncError: "Erreur temporaire de synchronisation.",
      });
    }
  }

  return {
    remaining: (await getPendingLocalDeposits(agentId, institutionId)).length,
    synced,
    rejected,
  };
}
