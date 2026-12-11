import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import type { LedgerTransaction, MovementType, SafeMovement } from "@/lib/ledger-types";
import { egp, errorMessage, formatTime, grams, isOutflow } from "@/lib/ledger";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { openBusinessDayFn } from "@/server/ledger";

function movementLabel(t: ReturnType<typeof useI18n>["t"], type: MovementType): string {
  switch (type) {
    case "opening":
      return t("ledger.movement.opening");
    case "sale":
      return t("ledger.movement.sale");
    case "purchase":
      return t("ledger.movement.purchase");
    case "manual_addition":
      return t("ledger.movement.manual_addition");
    case "manual_deduction":
      return t("ledger.movement.manual_deduction");
  }
}

export function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "gold" | "in" | "out";
}) {
  const toneCls =
    tone === "gold"
      ? "bg-gold text-gold-foreground"
      : "border border-border bg-card text-card-foreground";
  const valueCls =
    tone === "gold"
      ? ""
      : tone === "in"
        ? "text-success"
        : tone === "out"
          ? "text-destructive"
          : "";
  return (
    <div className={cn("rounded-xl p-4 shadow-[var(--shadow-card)]", toneCls)}>
      <div className="text-sm opacity-80">{label}</div>
      <div className={cn("mt-1 text-xl font-bold tabular-nums sm:text-2xl", valueCls)}>{value}</div>
    </div>
  );
}

export function LedgerEmpty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
      {text}
    </div>
  );
}

export function OpenDayCard() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const [amount, setAmount] = useState("");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const m = useMutation({
    mutationFn: async () => {
      const result = await openBusinessDayFn({
        data: { requestId, opening: Number(amount) },
      });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: () => {
      toast.success(t("ledger.open.success"));
      setRequestId(crypto.randomUUID());
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const valid = amount !== "" && Number(amount) >= 0;
  return (
    <form
      className="rounded-xl border-2 border-gold/40 bg-accent p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !m.isPending) m.mutate();
      }}
    >
      <h2 className="text-lg font-bold">{t("ledger.open.title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("ledger.open.desc")}</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label htmlFor="opening">{t("ledger.open.amount")}</Label>
          <Input
            id="opening"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            className="mt-1 h-12 text-lg"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <Button type="submit" size="lg" className="h-12" disabled={!valid || m.isPending}>
          {m.isPending ? t("ledger.open.saving") : t("ledger.open.submit")}
        </Button>
      </div>
    </form>
  );
}

export function MovementsTable({ movements }: { movements: SafeMovement[] }) {
  const { t } = useI18n();
  if (movements.length === 0) return <LedgerEmpty text={t("ledger.empty.movements")} />;
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th className="p-3 text-start">{t("ledger.col.time")}</th>
            <th className="p-3 text-start">{t("ledger.col.type")}</th>
            <th className="p-3 text-start">{t("ledger.col.description")}</th>
            <th className="p-3 text-start">{t("ledger.col.amount")}</th>
            <th className="p-3 text-start">{t("ledger.col.balanceAfter")}</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((mv) => (
            <tr key={mv.id} className="border-t border-border">
              <td className="whitespace-nowrap p-3">{formatTime(mv.createdAt)}</td>
              <td className="whitespace-nowrap p-3">{movementLabel(t, mv.movementType)}</td>
              <td className="min-w-40 p-3">{mv.description}</td>
              <td
                className={cn(
                  "whitespace-nowrap p-3 font-semibold tabular-nums",
                  isOutflow(mv.movementType) ? "text-destructive" : "text-success",
                )}
              >
                {mv.movementType === "opening" ? "" : isOutflow(mv.movementType) ? "− " : "+ "}
                {egp(mv.amount)}
              </td>
              <td className="whitespace-nowrap p-3 tabular-nums">{egp(mv.balanceAfter)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TransactionsTable({ transactions }: { transactions: LedgerTransaction[] }) {
  const { t } = useI18n();
  if (transactions.length === 0) return <LedgerEmpty text={t("ledger.empty.transactions")} />;
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th className="p-3 text-start">{t("ledger.col.time")}</th>
            <th className="p-3 text-start">{t("ledger.col.type")}</th>
            <th className="p-3 text-start">{t("ledger.col.product")}</th>
            <th className="p-3 text-start">{t("ledger.col.weight")}</th>
            <th className="p-3 text-start">{t("ledger.col.karat")}</th>
            <th className="p-3 text-start">{t("ledger.col.goldPrice")}</th>
            <th className="p-3 text-start">{t("ledger.col.amount")}</th>
            <th className="p-3 text-start">{t("ledger.col.notes")}</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t2) => (
            <tr key={t2.id} className="border-t border-border">
              <td className="whitespace-nowrap p-3">{formatTime(t2.createdAt)}</td>
              <td className="p-3">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-semibold",
                    t2.transactionType === "sale"
                      ? "bg-success/15 text-success"
                      : "bg-destructive/15 text-destructive",
                  )}
                >
                  {t2.transactionType === "sale" ? t("ledger.sale") : t("ledger.purchase")}
                </span>
              </td>
              <td className="min-w-32 p-3">{t2.productName}</td>
              <td className="whitespace-nowrap p-3 tabular-nums">{grams(t2.weightGrams)}</td>
              <td className="p-3 tabular-nums">{t2.karat}</td>
              <td className="whitespace-nowrap p-3 tabular-nums">{egp(t2.goldPrice)}</td>
              <td className="whitespace-nowrap p-3 font-semibold tabular-nums">{egp(t2.amount)}</td>
              <td className="min-w-32 p-3 text-muted-foreground">{t2.notes ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
