"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getAuthContext } from "@/lib/auth";
import {
  formatSyncResult,
  getPendingLocalDeposits,
  OFFLINE_DEPOSITS_UPDATED_EVENT,
  syncPendingDeposits,
  type SyncResult,
} from "@/lib/offlineDeposits";

function summaryClassName(result: SyncResult | null): string {
  if (!result) return "border-slate-200 bg-white text-slate-700";
  if (result.offline) return "border-amber-200 bg-amber-50 text-amber-900";
  if (result.synced > 0 && result.temporaryErrors === 0 && result.rejected === 0) {
    return "border-emerald-200 bg-emerald-50 text-emerald-900";
  }
  if (result.temporaryErrors > 0 || result.rejected > 0) {
    return "border-amber-200 bg-amber-50 text-amber-900";
  }
  return "border-slate-200 bg-white text-slate-700";
}

export function OfflineDepositSync() {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<SyncResult | null>(null);
  const syncingRef = useRef(false);

  const refreshPendingCount = useCallback(async () => {
    const context = await getAuthContext();
    if (!context?.userId || !context.institutionId) {
      setPendingCount(0);
      return;
    }
    if (!context.roleCodes.includes("AGENT_COLLECTEUR")) return;
    try {
      const pending = await getPendingLocalDeposits(context.userId, context.institutionId);
      setPendingCount(pending.length);
    } catch {
      // IndexedDB indisponible : le compteur reste inchangé.
    }
  }, []);

  const synchronize = useCallback(async (showEmpty: boolean) => {
    if (syncingRef.current) return;
    const context = await getAuthContext();
    if (!context?.userId || !context.institutionId) return;
    if (!context.roleCodes.includes("AGENT_COLLECTEUR")) return;

    syncingRef.current = true;
    setSyncing(true);
    try {
      const result = await syncPendingDeposits(context.userId, context.institutionId);
      setPendingCount(result.remaining);
      if (showEmpty || result.total > 0 || (result.offline && result.remaining > 0)) {
        setLastResult(result);
      }
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      window.setTimeout(() => void synchronize(false), 0);
    };
    const onOffline = () => setOnline(false);
    const onDepositsUpdated = () => {
      window.setTimeout(() => void refreshPendingCount(), 0);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener(OFFLINE_DEPOSITS_UPDATED_EVENT, onDepositsUpdated);
    window.setTimeout(() => void synchronize(false), 0);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener(OFFLINE_DEPOSITS_UPDATED_EVENT, onDepositsUpdated);
    };
  }, [refreshPendingCount, synchronize]);

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[80] flex flex-col items-end gap-2 sm:left-auto sm:right-4 print:hidden">
      {lastResult && (
        <div
          role="status"
          className={`flex w-full max-w-sm items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold shadow-sm ${summaryClassName(lastResult)}`}
        >
          <p className="flex-1 leading-relaxed">{formatSyncResult(lastResult)}</p>
          <button
            type="button"
            onClick={() => setLastResult(null)}
            aria-label="Fermer le bilan de synchronisation"
            className="rounded px-1 text-base leading-none opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}
      <div className="flex items-center gap-2">
        {!online && (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 shadow-sm">
            Hors ligne
          </span>
        )}
        {pendingCount > 0 && (
          <button
            type="button"
            onClick={() => void synchronize(true)}
            disabled={syncing}
            className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm disabled:opacity-60"
          >
            {syncing
              ? "Synchronisation..."
              : `${pendingCount} dépôt(s) à synchroniser`}
          </button>
        )}
      </div>
    </div>
  );
}
