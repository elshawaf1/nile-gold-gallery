import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { LedgerEmpty } from "@/components/ledger/ui";
import { daysQuery, egp, formatDate } from "@/lib/ledger";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/admin/ledger/history/")({
  head: () => ({ meta: [{ title: "السجل · Safa Admin" }, { name: "robots", content: "noindex" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const { t } = useI18n();
  const { data, isLoading } = useQuery(daysQuery());

  if (isLoading) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{t("ledger.loading")}</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="font-sans text-2xl font-semibold">{t("ledger.history.title")}</h1>
      {!data || data.length === 0 ? (
        <LedgerEmpty text={t("ledger.history.empty")} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th className="p-3 text-start">{t("ledger.history.date")}</th>
                <th className="p-3 text-start">{t("ledger.history.opening")}</th>
                <th className="p-3 text-start">{t("ledger.history.sales")}</th>
                <th className="p-3 text-start">{t("ledger.history.purchases")}</th>
                <th className="p-3 text-start">{t("ledger.history.additions")}</th>
                <th className="p-3 text-start">{t("ledger.history.deductions")}</th>
                <th className="p-3 text-start">{t("ledger.history.closing")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id} className="border-t border-border hover:bg-muted/50">
                  <td className="whitespace-nowrap p-3">
                    <Link
                      to="/admin/ledger/history/$date"
                      params={{ date: d.businessDate }}
                      className="font-semibold text-gold-strong underline-offset-4 hover:underline"
                    >
                      {formatDate(d.businessDate)}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap p-3 tabular-nums">{egp(d.openingBalance)}</td>
                  <td className="whitespace-nowrap p-3 tabular-nums text-success">
                    {egp(d.totalSales)}
                  </td>
                  <td className="whitespace-nowrap p-3 tabular-nums text-destructive">
                    {egp(d.totalPurchases)}
                  </td>
                  <td className="whitespace-nowrap p-3 tabular-nums">{egp(d.totalAdditions)}</td>
                  <td className="whitespace-nowrap p-3 tabular-nums">{egp(d.totalDeductions)}</td>
                  <td className="whitespace-nowrap p-3 font-bold tabular-nums">
                    {egp(d.closingBalance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
