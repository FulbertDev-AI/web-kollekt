"use client";

import { useEffect, useState } from "react";
import { getAuthContext } from "@/lib/auth";
import {
  getPendingLocalDeposits,
  syncPendingDeposits,
} from "@/lib/offlineDeposits";

export function OfflineDepositSync() {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [pendingCount, setPendingCount] = useState(0);

  async function synchronize() {
    if (!navigator.onLine) return;
    const context = await getAuthContext();
    if (!context?.userId || !context.institutionId) return;
    if (!context.roleCodes.includes("AGENT_COLLECTEUR")) return;

    const pending = await getPendingLocalDeposits(context.userId, context.institutionId);
    setPendingCount(pending.length);
    const result = await syncPendingDeposits(context.userId, context.institutionId);
    setPendingCount(result.remaining);
  }

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      window.setTimeout(() => void synchronize(), 0);
    };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.setTimeout(() => void synchronize(), 0);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return (
    <div className="fixed bottom-4 left-4 z-[80] flex items-center gap-2 sm:left-auto sm:right-4">
      {!online && (
        <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 shadow-sm">
          Hors ligne
        </span>
      )}
      {pendingCount > 0 && (
        <button
          type="button"
          onClick={() => void synchronize()}
          className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm"
        >
          {pendingCount} depot(s) a synchroniser
        </button>
      )}
    </div>
  );
}
