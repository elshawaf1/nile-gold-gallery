import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { OpenDayCard, TransactionsTable } from "@/components/ledger/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { egp, errorMessage, KARATS, todayQuery } from "@/lib/ledger";
import { useI18n } from "@/lib/i18n";
import { recordTransactionsFn } from "@/server/ledger";

export const Route = createFileRoute("/admin/ledger/operations")({
  head: () => ({
    meta: [{ title: "العمليات · Safa Admin" }, { name: "robots", content: "noindex" }],
  }),
  component: OperationsPage,
});

type Row = {
  key: string;
  requestId: string;
  type: "sale" | "purchase";
  product: string;
  weight: string;
  karat: string;
  otherKarat: string;
  amount: string;
  goldPrice: string;
  notes: string;
};

function emptyRow(): Row {
  return {
    key: crypto.randomUUID(),
    requestId: crypto.randomUUID(),
    type: "sale",
    product: "",
    weight: "",
    karat: "21",
    otherKarat: "",
    amount: "",
    goldPrice: "",
    notes: "",
  };
}

function rowKarat(row: Row): number {
  return row.karat === "other" ? Number(row.otherKarat) : Number(row.karat);
}

function rowValid(row: Row): boolean {
  const karat = rowKarat(row);
  return (
    row.product.trim() !== "" &&
    Number(row.weight) > 0 &&
    Number.isInteger(karat) &&
    karat >= 1 &&
    karat <= 24 &&
    Number(row.amount) > 0 &&
    Number(row.goldPrice) > 0
  );
}

function OperationsPage() {
  const { t } = useI18n();
  const { data, isLoading } = useQuery(todayQuery());

  if (isLoading) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{t("ledger.loading")}</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="font-sans text-2xl font-semibold">{t("ledger.operations.title")}</h1>
      {data?.day ? <BatchForm balance={Number(data.day.closingBalance)} /> : <OpenDayCard />}
      <section>
        <h2 className="mb-3 text-lg font-bold">{t("ledger.operations.today")}</h2>
        <TransactionsTable transactions={data?.transactions ?? []} />
      </section>
    </div>
  );
}

function BatchForm({ balance }: { balance: number }) {
  const qc = useQueryClient();
  const { t } = useI18n();
  const [rows, setRows] = useState<Row[]>(() => [emptyRow()]);

  const update = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const addRow = () => setRows((rs) => [...rs, emptyRow()]);

  const removeRow = (key: string) =>
    setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : rs));

  const { badKeys, overspent } = useMemo(() => {
    let projected = balance;
    const bad = new Set<string>();
    for (const row of rows) {
      const amount = Number(row.amount) || 0;
      projected += row.type === "sale" ? amount : -amount;
      if (projected < 0) bad.add(row.key);
    }
    return { badKeys: bad, overspent: bad.size > 0 };
  }, [rows, balance]);

  const allValid = rows.every(rowValid);
  const canSubmit = allValid && !overspent;

  const m = useMutation({
    mutationFn: async () => {
      const items = rows.map((row) => ({
        requestId: row.requestId,
        type: row.type,
        product: row.product.trim(),
        weight: Number(row.weight),
        karat: rowKarat(row),
        amount: Number(row.amount),
        goldPrice: Number(row.goldPrice),
        notes: row.notes.trim() || null,
      }));
      const result = await recordTransactionsFn({ data: { items } });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: () => {
      toast.success(t("ledger.form.success", { n: rows.length }));
      setRows([emptyRow()]);
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit && !m.isPending) m.mutate();
      }}
    >
      {rows.map((row, index) => {
        const karat = rowKarat(row);
        const bad = badKeys.has(row.key);
        return (
          <div key={row.key} className="rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-bold">
                {t("ledger.row")} {index + 1}
              </span>
              <button
                type="button"
                onClick={() => removeRow(row.key)}
                disabled={rows.length === 1}
                aria-label={t("ledger.delete")}
                className="flex items-center gap-1 rounded-md p-1 text-sm text-destructive disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" /> {t("ledger.delete")}
              </button>
            </div>

            <div
              className="grid grid-cols-2 gap-2"
              role="radiogroup"
              aria-label={t("ledger.col.type")}
            >
              {(["sale", "purchase"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={row.type === type}
                  onClick={() => update(row.key, { type })}
                  className={`h-12 rounded-lg border-2 text-lg font-bold ${
                    row.type === type
                      ? type === "sale"
                        ? "border-success bg-success/10 text-success"
                        : "border-destructive bg-destructive/10 text-destructive"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {type === "sale" ? t("ledger.sale") : t("ledger.purchase")}
                </button>
              ))}
            </div>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor={`product-${row.key}`}>{t("ledger.form.product")}</Label>
                <Input
                  id={`product-${row.key}`}
                  className="mt-1 h-12"
                  maxLength={200}
                  value={row.product}
                  onChange={(e) => update(row.key, { product: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor={`weight-${row.key}`}>{t("ledger.form.weight")}</Label>
                <Input
                  id={`weight-${row.key}`}
                  type="number"
                  inputMode="decimal"
                  min="0.001"
                  step="0.001"
                  className="mt-1 h-12"
                  value={row.weight}
                  onChange={(e) => update(row.key, { weight: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor={`karat-${row.key}`}>{t("ledger.form.karat")}</Label>
                <select
                  id={`karat-${row.key}`}
                  className="mt-1 h-12 w-full rounded-lg border border-input bg-card px-3 text-foreground"
                  value={row.karat}
                  onChange={(e) => update(row.key, { karat: e.target.value })}
                >
                  {KARATS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                  <option value="other">{t("ledger.form.other")}</option>
                </select>
                {row.karat === "other" && (
                  <Input
                    aria-label={t("ledger.form.otherKarat")}
                    type="number"
                    min="1"
                    max="24"
                    step="1"
                    className="mt-2 h-12"
                    value={row.otherKarat}
                    onChange={(e) => update(row.key, { otherKarat: e.target.value })}
                    required
                  />
                )}
              </div>
              <div>
                <Label htmlFor={`amount-${row.key}`}>{t("ledger.form.amount")}</Label>
                <Input
                  id={`amount-${row.key}`}
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  className="mt-1 h-12"
                  value={row.amount}
                  onChange={(e) => update(row.key, { amount: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor={`price-${row.key}`}>
                  {row.type === "sale"
                    ? t("ledger.form.goldPriceSale")
                    : t("ledger.form.goldPricePurchase")}
                </Label>
                <Input
                  id={`price-${row.key}`}
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  className="mt-1 h-12"
                  value={row.goldPrice}
                  onChange={(e) => update(row.key, { goldPrice: e.target.value })}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor={`notes-${row.key}`}>{t("ledger.form.notes")}</Label>
                <Textarea
                  id={`notes-${row.key}`}
                  className="mt-1 min-h-20"
                  maxLength={1000}
                  value={row.notes}
                  onChange={(e) => update(row.key, { notes: e.target.value })}
                />
              </div>
            </div>

            {bad && (
              <p className="mt-2 text-sm text-destructive">
                {t("ledger.form.badRow", { amount: egp(balance) })}
              </p>
            )}
            {!bad && row.karat === "other" && !Number.isInteger(karat) && (
              <p className="mt-2 text-sm text-destructive">{t("ledger.form.badKarat")}</p>
            )}
          </div>
        );
      })}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="button" size="lg" variant="outline" className="h-12" onClick={addRow}>
          <Plus className="ms-1 h-5 w-5" /> {t("ledger.form.addRow")}
        </Button>
        <Button
          type="submit"
          size="lg"
          className="h-12 flex-1 text-lg"
          disabled={!canSubmit || m.isPending}
        >
          {m.isPending ? t("ledger.open.saving") : t("ledger.form.saveAll", { n: rows.length })}
        </Button>
      </div>
      {overspent && (
        <p className="text-sm text-destructive">
          {t("ledger.form.overspent", { amount: egp(balance) })}
        </p>
      )}
    </form>
  );
}
