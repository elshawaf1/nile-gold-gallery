import { queryOptions } from "@tanstack/react-query";

import type { MovementType } from "@/lib/ledger-types";
import { getLedgerDay, getLedgerToday, listLedgerDays } from "@/server/ledger";

export const KARATS = [24, 21, 18] as const;

export function cairoToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
}

const egpFmt = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const egp = (n: number | string | null | undefined) =>
  `${egpFmt.format(Number(n ?? 0))} ج.م`;

export const grams = (n: number | string) =>
  `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(Number(n))} جم`;

export const formatDate = (d: string) =>
  new Intl.DateTimeFormat("ar-EG", { dateStyle: "full", timeZone: "UTC" }).format(
    new Date(`${d}T00:00:00Z`),
  );

export const formatTime = (ts: string) =>
  new Intl.DateTimeFormat("ar-EG", { timeStyle: "short", timeZone: "Africa/Cairo" }).format(
    new Date(ts),
  );

export const MOVEMENT_LABELS: Record<MovementType, string> = {
  opening: "رصيد افتتاح",
  sale: "بيع",
  purchase: "شراء",
  manual_addition: "إضافة يدوية",
  manual_deduction: "خصم يدوي",
};

export const isOutflow = (t: MovementType) => t === "purchase" || t === "manual_deduction";

export function errorMessage(e: unknown): string {
  if (e && typeof e === "object" && "message" in e && typeof e.message === "string") {
    if (/fetch|network/i.test(e.message)) return "تعذر الاتصال بالخادم، حاول مرة أخرى";
    return e.message;
  }
  return "حدث خطأ غير متوقع";
}

export const todayQuery = () =>
  queryOptions({
    queryKey: ["ledger", "today"],
    queryFn: () => getLedgerToday(),
  });

export const dayQuery = (date: string) =>
  queryOptions({
    queryKey: ["ledger", "day", date],
    queryFn: () => getLedgerDay({ data: { date } }),
  });

export const daysQuery = () =>
  queryOptions({
    queryKey: ["ledger", "days"],
    queryFn: () => listLedgerDays(),
  });
