import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { MovementsTable, OpenDayCard, Stat } from "@/components/ledger/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { egp, errorMessage, todayQuery } from "@/lib/ledger";
import { useI18n } from "@/lib/i18n";
import { recordAdjustmentFn } from "@/server/ledger";

export const Route = createFileRoute("/admin/ledger/safe")({
  head: () => ({
    meta: [{ title: "الخزنة · Safa Admin" }, { name: "robots", content: "noindex" }],
  }),
  component: SafePage,
});

function SafePage() {
  const { t } = useI18n();
  const { data, isLoading } = useQuery(todayQuery());

  if (isLoading) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{t("ledger.loading")}</p>;
  }
  const d = data?.day;

  return (
    <div className="space-y-6">
      <h1 className="font-sans text-2xl font-semibold">{t("ledger.safe.title")}</h1>
      {!d ? (
        <OpenDayCard />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="col-span-2 lg:col-span-1">
              <Stat label={t("ledger.safe.current")} value={egp(d.closingBalance)} tone="gold" />
            </div>
            <Stat label={t("ledger.dashboard.opening")} value={egp(d.openingBalance)} />
            <Stat
              label={t("ledger.safe.totalIn")}
              value={egp(Number(d.totalSales) + Number(d.totalAdditions))}
              tone="in"
            />
            <Stat
              label={t("ledger.safe.totalOut")}
              value={egp(Number(d.totalPurchases) + Number(d.totalDeductions))}
              tone="out"
            />
          </div>
          <AdjustForm balance={Number(d.closingBalance)} />
        </>
      )}
      <section>
        <h2 className="mb-3 text-lg font-bold">{t("ledger.safe.movements")}</h2>
        <MovementsTable movements={data?.movements ?? []} />
      </section>
    </div>
  );
}

function AdjustForm({ balance }: { balance: number }) {
  const qc = useQueryClient();
  const { t } = useI18n();
  const [dir, setDir] = useState<"addition" | "deduction">("addition");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const amt = Number(amount);
  const insufficient = dir === "deduction" && amt > balance;
  const valid = amt > 0 && desc.trim() !== "" && !insufficient;

  const m = useMutation({
    mutationFn: async () => {
      const result = await recordAdjustmentFn({
        data: { requestId, direction: dir, amount: amt, description: desc.trim() },
      });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: () => {
      toast.success(
        dir === "addition" ? t("ledger.safe.addSuccess") : t("ledger.safe.deductSuccess"),
      );
      setAmount("");
      setDesc("");
      setConfirm(false);
      setRequestId(crypto.randomUUID());
      qc.invalidateQueries();
    },
    onError: (e) => {
      setConfirm(false);
      toast.error(errorMessage(e));
    },
  });

  return (
    <form
      className="space-y-4 rounded-xl border border-border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) setConfirm(true);
      }}
    >
      <h2 className="text-lg font-bold">{t("ledger.safe.formTitle")}</h2>
      <div className="grid grid-cols-2 gap-2">
        {(["addition", "deduction"] as const).map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={dir === type}
            onClick={() => setDir(type)}
            className={`h-12 rounded-lg border-2 font-bold ${
              dir === type
                ? type === "addition"
                  ? "border-success bg-success/10 text-success"
                  : "border-destructive bg-destructive/10 text-destructive"
                : "border-border text-muted-foreground"
            }`}
          >
            {type === "addition" ? t("ledger.safe.addition") : t("ledger.safe.deduction")}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="adj-amount">{t("ledger.form.amount")}</Label>
          <Input
            id="adj-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            className="mt-1 h-12"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          {insufficient && (
            <p className="mt-1 text-sm text-destructive">{t("ledger.safe.tooMuch")}</p>
          )}
        </div>
        <div>
          <Label htmlFor="adj-desc">{t("ledger.safe.description")}</Label>
          <Input
            id="adj-desc"
            className="mt-1 h-12"
            maxLength={300}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            required
          />
        </div>
      </div>
      <Button type="submit" size="lg" className="h-12 w-full" disabled={!valid || m.isPending}>
        {t("ledger.safe.confirm")}
      </Button>
      <AlertDialog open={confirm} onOpenChange={(o) => !m.isPending && setConfirm(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {dir === "addition" ? t("ledger.safe.confirmAdd") : t("ledger.safe.confirmDeduct")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dir === "addition" ? t("ledger.safe.addition") : t("ledger.safe.deduction")}{" "}
              {egp(amt)} — {desc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={m.isPending}>{t("ledger.safe.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={m.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!m.isPending) m.mutate();
              }}
            >
              {m.isPending ? t("ledger.open.saving") : t("ledger.safe.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
