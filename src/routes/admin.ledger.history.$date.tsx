import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { MovementsTable, Stat, TransactionsTable } from "@/components/ledger/ui";
import { dayQuery, egp, formatDate } from "@/lib/ledger";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/admin/ledger/history/$date")({
  head: () => ({ meta: [{ title: "يوم · Safa Admin" }, { name: "robots", content: "noindex" }] }),
  component: DayPage,
});

function DayPage() {
  const { t } = useI18n();
  const { date } = Route.useParams();
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const { data, isLoading } = useQuery({ ...dayQuery(date), enabled: valid });

  if (isLoading) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{t("ledger.loading")}</p>;
  }

  const d = data?.day;
  if (!valid || !d) {
    return (
      <div className="p-8 text-center">
        <p>{t("ledger.history.notFound")}</p>
        <Link to="/admin/ledger/history" className="text-gold-strong underline">
          {t("ledger.history.back")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/admin/ledger/history" className="text-sm text-muted-foreground">
          {t("ledger.history.backShort")}
        </Link>
        <h1 className="font-sans text-2xl font-semibold">{formatDate(date)}</h1>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label={t("ledger.dashboard.opening")} value={egp(d.openingBalance)} />
        <Stat label={t("ledger.history.closing")} value={egp(d.closingBalance)} tone="gold" />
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
        <Stat label={t("ledger.dashboard.deductions")} value={egp(d.totalDeductions)} tone="out" />
      </div>
      <section>
        <h2 className="mb-3 text-lg font-bold">{t("ledger.operations.today")}</h2>
        <TransactionsTable transactions={data?.transactions ?? []} />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">{t("ledger.safe.movements")}</h2>
        <MovementsTable movements={data?.movements ?? []} />
      </section>
    </div>
  );
}
