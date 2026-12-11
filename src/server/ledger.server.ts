import { randomUUID } from "node:crypto";

import type {
  BusinessDay,
  DayData,
  LedgerTransaction,
  LedgerTransactionInput,
  MovementType,
  SafeMovement,
  TransactionType,
} from "@/lib/ledger-types";
import { getDb } from "./db";

type BusinessDayRow = {
  id: string;
  business_date: string;
  opening_cents: number;
  total_sales_cents: number;
  total_purchases_cents: number;
  total_additions_cents: number;
  total_deductions_cents: number;
  closing_cents: number;
  sales_count: number;
  purchases_count: number;
  created_at: string;
  updated_at: string;
};

type TransactionRow = {
  id: string;
  business_day_id: string;
  transaction_type: TransactionType;
  product_name: string;
  weight_grams: number;
  karat: number;
  amount_cents: number;
  gold_price: number;
  notes: string | null;
  created_at: string;
};

type SafeMovementRow = {
  id: string;
  business_day_id: string;
  movement_type: MovementType;
  amount_cents: number;
  balance_before_cents: number;
  balance_after_cents: number;
  related_transaction_id: string | null;
  description: string | null;
  created_at: string;
};

const egp = (cents: number) => cents / 100;
const cents = (egpValue: number) => Math.round(egpValue * 100);

export function shopToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
}

function mapDay(row: BusinessDayRow): BusinessDay {
  return {
    id: row.id,
    businessDate: row.business_date,
    openingBalance: egp(row.opening_cents),
    totalSales: egp(row.total_sales_cents),
    totalPurchases: egp(row.total_purchases_cents),
    totalAdditions: egp(row.total_additions_cents),
    totalDeductions: egp(row.total_deductions_cents),
    closingBalance: egp(row.closing_cents),
    salesCount: row.sales_count,
    purchasesCount: row.purchases_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTransaction(row: TransactionRow): LedgerTransaction {
  return {
    id: row.id,
    businessDayId: row.business_day_id,
    transactionType: row.transaction_type,
    productName: row.product_name,
    weightGrams: row.weight_grams,
    karat: row.karat,
    amount: egp(row.amount_cents),
    goldPrice: row.gold_price,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function mapMovement(row: SafeMovementRow): SafeMovement {
  return {
    id: row.id,
    businessDayId: row.business_day_id,
    movementType: row.movement_type,
    amount: egp(row.amount_cents),
    balanceBefore: egp(row.balance_before_cents),
    balanceAfter: egp(row.balance_after_cents),
    relatedTransactionId: row.related_transaction_id,
    description: row.description,
    createdAt: row.created_at,
  };
}

function readDayRow(date: string): BusinessDayRow | undefined {
  return getDb().prepare("SELECT * FROM business_days WHERE business_date = ?").get(date) as
    BusinessDayRow | undefined;
}

export function readDay(date: string): DayData {
  const dayRow = readDayRow(date);
  if (!dayRow) return { day: null, transactions: [], movements: [] };
  const db = getDb();
  const transactions = db
    .prepare("SELECT * FROM ledger_transactions WHERE business_day_id = ? ORDER BY created_at DESC")
    .all(dayRow.id) as unknown as TransactionRow[];
  const movements = db
    .prepare("SELECT * FROM safe_transactions WHERE business_day_id = ? ORDER BY created_at ASC")
    .all(dayRow.id) as unknown as SafeMovementRow[];
  return {
    day: mapDay(dayRow),
    transactions: transactions.map(mapTransaction),
    movements: movements.map(mapMovement),
  };
}

export function readToday(): DayData {
  return readDay(shopToday());
}

export function listDays(limit = 365): BusinessDay[] {
  const rows = getDb()
    .prepare("SELECT * FROM business_days ORDER BY business_date DESC LIMIT ?")
    .all(limit) as unknown as BusinessDayRow[];
  return rows.map(mapDay);
}

function inTransaction<T>(work: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function openBusinessDay(requestId: string, opening: number): string {
  if (!requestId) throw new Error("طلب غير صالح");
  if (!Number.isFinite(opening) || opening < 0) throw new Error("رصيد الافتتاح غير صالح");

  return inTransaction(() => {
    const db = getDb();
    const existing = db
      .prepare("SELECT business_day_id FROM safe_transactions WHERE request_id = ?")
      .get(requestId) as { business_day_id: string } | undefined;
    if (existing) return existing.business_day_id;

    const date = shopToday();
    if (readDayRow(date)) throw new Error("تم فتح اليوم بالفعل");

    const openingCents = cents(opening);
    const now = new Date().toISOString();
    const dayId = randomUUID();
    db.prepare(
      `INSERT INTO business_days
        (id, business_date, opening_cents, closing_cents, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(dayId, date, openingCents, openingCents, now, now);
    db.prepare(
      `INSERT INTO safe_transactions
        (id, request_id, business_day_id, movement_type, amount_cents,
         balance_before_cents, balance_after_cents, description, created_at)
       VALUES (?, ?, ?, 'opening', ?, 0, ?, 'رصيد افتتاح اليوم', ?)`,
    ).run(randomUUID(), requestId, dayId, openingCents, openingCents, now);
    return dayId;
  });
}

function validateTransaction(item: LedgerTransactionInput) {
  if (!item.requestId) throw new Error("طلب غير صالح");
  if (item.type !== "sale" && item.type !== "purchase") throw new Error("نوع العملية غير صالح");
  const product = item.product?.trim() ?? "";
  if (product.length < 1 || product.length > 200) throw new Error("اسم المنتج غير صالح");
  if (!Number.isFinite(item.weight) || item.weight <= 0) throw new Error("الوزن غير صالح");
  if (!Number.isInteger(item.karat) || item.karat < 1 || item.karat > 24)
    throw new Error("العيار غير صالح");
  if (!Number.isFinite(item.amount) || item.amount <= 0) throw new Error("المبلغ غير صالح");
  if (!Number.isFinite(item.goldPrice) || item.goldPrice <= 0)
    throw new Error("سعر الذهب غير صالح");
  return product;
}

export function recordGoldTransactions(items: LedgerTransactionInput[]): string[] {
  if (items.length === 0) return [];
  const sanitized = items.map((item) => ({ item, product: validateTransaction(item) }));

  return inTransaction(() => {
    const db = getDb();
    const date = shopToday();
    const ids: string[] = [];
    const now = new Date().toISOString();

    for (const { item, product } of sanitized) {
      const existing = db
        .prepare("SELECT id FROM ledger_transactions WHERE request_id = ?")
        .get(item.requestId) as { id: string } | undefined;
      if (existing) {
        ids.push(existing.id);
        continue;
      }

      const dayRow = readDayRow(date);
      if (!dayRow) throw new Error("يجب فتح اليوم وإدخال رصيد الافتتاح أولاً");

      const amountCents = cents(item.amount);
      const balanceBefore = dayRow.closing_cents;
      const balanceAfter =
        item.type === "sale" ? balanceBefore + amountCents : balanceBefore - amountCents;
      if (balanceAfter < 0) throw new Error("رصيد الخزنة غير كافٍ");

      const txId = randomUUID();
      db.prepare(
        `INSERT INTO ledger_transactions
          (id, request_id, business_day_id, transaction_type, product_name, weight_grams,
           karat, amount_cents, gold_price, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        txId,
        item.requestId,
        dayRow.id,
        item.type,
        product,
        item.weight,
        item.karat,
        amountCents,
        item.goldPrice,
        item.notes?.trim() || null,
        now,
      );
      db.prepare(
        `INSERT INTO safe_transactions
          (id, request_id, business_day_id, movement_type, amount_cents,
           balance_before_cents, balance_after_cents, related_transaction_id, description, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        randomUUID(),
        item.requestId,
        dayRow.id,
        item.type,
        amountCents,
        balanceBefore,
        balanceAfter,
        txId,
        `${item.type === "sale" ? "بيع: " : "شراء: "}${product}`,
        now,
      );
      db.prepare(
        `UPDATE business_days SET
          total_sales_cents = total_sales_cents + ?,
          total_purchases_cents = total_purchases_cents + ?,
          sales_count = sales_count + ?,
          purchases_count = purchases_count + ?,
          closing_cents = ?,
          updated_at = ?
         WHERE id = ?`,
      ).run(
        item.type === "sale" ? amountCents : 0,
        item.type === "purchase" ? amountCents : 0,
        item.type === "sale" ? 1 : 0,
        item.type === "purchase" ? 1 : 0,
        balanceAfter,
        now,
        dayRow.id,
      );
      ids.push(txId);
    }
    return ids;
  });
}

export function recordManualAdjustment(
  requestId: string,
  direction: "addition" | "deduction",
  amount: number,
  description: string,
): string {
  if (!requestId) throw new Error("طلب غير صالح");
  if (direction !== "addition" && direction !== "deduction") throw new Error("نوع الحركة غير صالح");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("المبلغ غير صالح");
  const desc = description?.trim() ?? "";
  if (!desc) throw new Error("الوصف مطلوب");

  return inTransaction(() => {
    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM safe_transactions WHERE request_id = ?")
      .get(requestId) as { id: string } | undefined;
    if (existing) return existing.id;

    const dayRow = readDayRow(shopToday());
    if (!dayRow) throw new Error("يجب فتح اليوم وإدخال رصيد الافتتاح أولاً");

    const amountCents = cents(amount);
    const balanceAfter =
      direction === "addition"
        ? dayRow.closing_cents + amountCents
        : dayRow.closing_cents - amountCents;
    if (balanceAfter < 0) throw new Error("رصيد الخزنة غير كافٍ");

    const now = new Date().toISOString();
    const id = randomUUID();
    db.prepare(
      `INSERT INTO safe_transactions
        (id, request_id, business_day_id, movement_type, amount_cents,
         balance_before_cents, balance_after_cents, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      requestId,
      dayRow.id,
      direction === "addition" ? "manual_addition" : "manual_deduction",
      amountCents,
      dayRow.closing_cents,
      balanceAfter,
      desc,
      now,
    );
    db.prepare(
      `UPDATE business_days SET
        total_additions_cents = total_additions_cents + ?,
        total_deductions_cents = total_deductions_cents + ?,
        closing_cents = ?,
        updated_at = ?
       WHERE id = ?`,
    ).run(
      direction === "addition" ? amountCents : 0,
      direction === "deduction" ? amountCents : 0,
      balanceAfter,
      now,
      dayRow.id,
    );
    return id;
  });
}

export function isDayOpen(): boolean {
  return Boolean(readDayRow(shopToday()));
}
