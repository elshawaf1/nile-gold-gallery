import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { BusinessDay, DayData, LedgerTransactionInput, WriteResult } from "@/lib/ledger-types";

async function requireAdmin() {
  const { requireAdmin: guard } = await import("./session.server");
  guard();
}

function failure(error: unknown): WriteResult {
  const message = error instanceof Error ? error.message : "حدث خطأ غير متوقع";
  return { ok: false, error: message === "UNAUTHORIZED" ? "غير مصرح" : message };
}

export const getLedgerToday = createServerFn({ method: "GET" }).handler(
  async (): Promise<DayData> => {
    await requireAdmin();
    const { readToday } = await import("./ledger.server");
    return readToday();
  },
);

const daySchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

export const getLedgerDay = createServerFn({ method: "GET" })
  .validator(daySchema)
  .handler(async ({ data }): Promise<DayData> => {
    await requireAdmin();
    const { readDay } = await import("./ledger.server");
    return readDay(data.date);
  });

export const listLedgerDays = createServerFn({ method: "GET" }).handler(
  async (): Promise<BusinessDay[]> => {
    await requireAdmin();
    const { listDays } = await import("./ledger.server");
    return listDays();
  },
);

const openSchema = z.object({
  requestId: z.string().min(1),
  opening: z.number().min(0),
});

export const openBusinessDayFn = createServerFn({ method: "POST" })
  .validator(openSchema)
  .handler(async ({ data }): Promise<WriteResult> => {
    try {
      await requireAdmin();
      const { openBusinessDay } = await import("./ledger.server");
      return { ok: true, id: openBusinessDay(data.requestId, data.opening) };
    } catch (error) {
      return failure(error);
    }
  });

const transactionSchema = z.object({
  requestId: z.string().min(1),
  type: z.enum(["sale", "purchase"]),
  product: z.string().trim().min(1).max(200),
  weight: z.number().positive(),
  karat: z.number().int().min(1).max(24),
  amount: z.number().positive(),
  goldPrice: z.number().positive(),
  notes: z.string().max(1000).nullish(),
});

const transactionsSchema = z.object({
  items: z.array(transactionSchema).min(1),
});

export const recordTransactionsFn = createServerFn({ method: "POST" })
  .validator(transactionsSchema)
  .handler(async ({ data }): Promise<WriteResult> => {
    try {
      await requireAdmin();
      const { recordGoldTransactions } = await import("./ledger.server");
      const items: LedgerTransactionInput[] = data.items.map((item) => ({
        ...item,
        notes: item.notes ?? null,
      }));
      const ids = recordGoldTransactions(items);
      const lastId = ids.at(-1);
      return lastId ? { ok: true, id: lastId } : { ok: true };
    } catch (error) {
      return failure(error);
    }
  });

const adjustmentSchema = z.object({
  requestId: z.string().min(1),
  direction: z.enum(["addition", "deduction"]),
  amount: z.number().positive(),
  description: z.string().trim().min(1).max(300),
});

export const recordAdjustmentFn = createServerFn({ method: "POST" })
  .validator(adjustmentSchema)
  .handler(async ({ data }): Promise<WriteResult> => {
    try {
      await requireAdmin();
      const { recordManualAdjustment } = await import("./ledger.server");
      return {
        ok: true,
        id: recordManualAdjustment(data.requestId, data.direction, data.amount, data.description),
      };
    } catch (error) {
      return failure(error);
    }
  });
