import Image from "next/image";
import type { ReactNode } from "react";
import { formatDateTime, formatMoney } from "@/lib/format";

export type ReceiptTransaction = {
  reference: string;
  type: "DEPOSIT" | "WITHDRAWAL";
  amount: string;
  status: "CONFIRMED" | "REJECTED";
  operationDate: string;
  balanceBefore?: string | null;
  balanceAfter?: string | null;
  compteEpargne: {
    accountNumber: string;
    epargnant: {
      firstName: string;
      lastName: string;
      clientCode?: string;
    };
    produit: {
      name: string;
      code?: string;
    };
  };
};

export type ReceiptInstitution = {
  name: string;
  logoUrl?: string | null;
};

export type ReceiptAgent = {
  firstName: string;
  lastName: string;
};

function Detail({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="text-slate-400">{label}</dt>
      <dd className="mt-1 font-bold text-slate-900">{children}</dd>
    </div>
  );
}

export function TransactionReceipt({
  transaction,
  institution,
  agent,
}: {
  transaction: ReceiptTransaction;
  institution: ReceiptInstitution;
  agent: ReceiptAgent;
}) {
  const isDeposit = transaction.type === "DEPOSIT";
  const isConfirmed = transaction.status === "CONFIRMED";

  return (
    <article
      id="transaction-receipt"
      className={`rounded-xl border border-slate-200 bg-white p-5 text-slate-900 print:rounded-none print:border-slate-400 ${
        isConfirmed ? "" : "print:hidden"
      }`}
    >
      <header className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex min-w-0 items-start gap-3">
          {institution.logoUrl ? (
            <Image
              src={institution.logoUrl}
              alt={`Logo ${institution.name}`}
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-contain"
              unoptimized
            />
          ) : (
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-[var(--brand)] text-lg font-black text-white">
              K
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[var(--brand)]">
              KOLLEKT
            </p>
            <p className="mt-0.5 truncate text-base font-bold text-slate-900">
              {institution.name}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isConfirmed ? "Justificatif de transaction" : "Transaction rejetée"}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-bold text-slate-900">
            {isDeposit ? "Dépôt" : "Retrait"}
          </p>
          <span
            className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
              isConfirmed
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {isConfirmed ? "CONFIRMÉ" : "REJETÉ"}
          </span>
        </div>
      </header>

      <div className="mt-4 border-b border-slate-100 pb-4">
        <p className="text-xs text-slate-400">Référence</p>
        <p className="mt-1 break-all text-xl font-bold tracking-wide text-slate-900">
          {transaction.reference}
        </p>
      </div>

      <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
        <Detail label="Type d'opération">
          {isDeposit ? "Dépôt d'épargne" : "Retrait d'épargne"}
        </Detail>
        <Detail label="Montant">
          <span className={isDeposit ? "text-emerald-700" : "text-rose-700"}>
            {isDeposit ? "+" : "−"}
            {formatMoney(transaction.amount)}
          </span>
        </Detail>
        <Detail label="Épargnant">
          {transaction.compteEpargne.epargnant.firstName}{" "}
          {transaction.compteEpargne.epargnant.lastName}
        </Detail>
        <Detail label="Compte">{transaction.compteEpargne.accountNumber}</Detail>
        <Detail label="Produit">{transaction.compteEpargne.produit.name}</Detail>
        <Detail label="Date et heure (Africa/Lome)">
          {formatDateTime(transaction.operationDate)}
        </Detail>
        <Detail label="Agent collecteur">
          {agent.firstName} {agent.lastName}
        </Detail>
        <Detail label="Statut">
          <span className={isConfirmed ? "text-emerald-700" : "text-red-700"}>
            {isConfirmed ? "Confirmée" : "Rejetée"}
          </span>
        </Detail>
        {transaction.balanceBefore !== null && transaction.balanceBefore !== undefined && (
          <Detail label="Solde avant opération">
            {formatMoney(transaction.balanceBefore)}
          </Detail>
        )}
        {transaction.balanceAfter !== null && transaction.balanceAfter !== undefined && (
          <Detail label="Solde après opération">
            {formatMoney(transaction.balanceAfter)}
          </Detail>
        )}
      </dl>

      <p className="mt-5 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500">
        Ce justificatif est établi à partir d&apos;une transaction enregistrée sur le serveur
        KOLLEKT. Les dates et heures sont exprimées dans le fuseau Africa/Lome.
      </p>
    </article>
  );
}
