import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { MovementsTable, OpenDayCard, Stat } from "@/components/ledger/ui";
import { Button } from "@/components/ui/button";
import { cairoToday, egp, formatDate, todayQuery } from "@/lib/ledger";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/admin/ledger/")({
  head: () => ({
    meta: [{ title: "الحسابات · Safa Admin" }, { name: "robots", content: "noindex" }],
  }),
  component: LedgerDashboard,
});

function LedgerDashboard() {
  const { t } = useI18n();
  const today = cairoToday();
  const { data, isLoading } = useQuery(todayQuery());

  if (isLoading) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{t("ledger.loading")}</p>;
  }
  const d = data?.day;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-2xl font-semibold">{t("ledger.dashboard.title")}</h1>
        <p className="text-muted-foreground">{formatDate(today)}</p>
      </div>
      {!d ? (
        <OpenDayCard />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <div className="col-span-2 lg:col-span-1">
              <Stat
                label={t("ledger.dashboard.current")}
                value={egp(d.closingBalance)}
                tone="gold"
              />
            </div>
            <Stat label={t("ledger.dashboard.opening")} value={egp(d.openingBalance)} />
            <Stat
              label={`${t("ledger.dashboard.sales")} (${d.salesCount})`}
              value={egp(d.totalSales)}
              tone="in"
            />
            <Stat
              label={`${t("ledger.dashboard.purchases")} (${d.purchasesCount})`}
              value={egp(d.totalPurchases)}
              tone="out"
            />
            <Stat label={t("ledger.dashboard.additions")} value={egp(d.totalAdditions)} tone="in" />
            <Stat
              label={t("ledger.dashboard.deductions")}
              value={egp(d.totalDeductions)}
              tone="out"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/admin/ledger/operations">{t("ledger.dashboard.record")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/admin/ledger/safe">{t("ledger.dashboard.adjust")}</Link>
            </Button>
          </div>
          <section>
            <h2 className="mb-3 text-lg font-bold">{t("ledger.dashboard.latest")}</h2>
            <MovementsTable movements={data.movements.slice(-8)} />
          </section>
        </>
      )}
    </div>
  );
}
