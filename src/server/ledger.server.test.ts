import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

type Ledger = typeof import("./ledger.server");

let dir: string;
let ledger: Ledger;
let dayId = "";

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "safa-ledger-"));
  process.env["DATA_DIR"] = dir;
  process.env["DATABASE_PATH"] = join(dir, "ledger-test.db");
  process.env["UPLOAD_DIR"] = join(dir, "uploads");
  ledger = await import("./ledger.server");
});

afterAll(() => {
  if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
});

describe("ledger business-day lifecycle", () => {
  it("opens the day with an opening safe movement and is idempotent", () => {
    dayId = ledger.openBusinessDay("req-open-1", 1000);
    expect(dayId).toBeTruthy();

    const again = ledger.openBusinessDay("req-open-1", 999);
    expect(again).toBe(dayId);

    const today = ledger.readToday();
    expect(today.day?.openingBalance).toBe(1000);
    expect(today.day?.closingBalance).toBe(1000);
    expect(today.movements).toHaveLength(1);
    expect(today.movements[0]?.movementType).toBe("opening");

    expect(() => ledger.openBusinessDay("req-open-2", 500)).toThrow("تم فتح اليوم بالفعل");
  });

  it("records sales and purchases and enforces the balance", () => {
    ledger.recordGoldTransactions([
      {
        requestId: "req-sale-1",
        type: "sale",
        product: "خاتم",
        weight: 4.25,
        karat: 21,
        amount: 200.25,
        goldPrice: 5600,
        notes: null,
      },
    ]);

    let today = ledger.readToday();
    expect(today.day?.closingBalance).toBe(1200.25);
    expect(today.day?.totalSales).toBe(200.25);
    expect(today.day?.salesCount).toBe(1);

    ledger.recordGoldTransactions([
      {
        requestId: "req-buy-1",
        type: "purchase",
        product: "سلسلة",
        weight: 10,
        karat: 24,
        amount: 500,
        goldPrice: 6400,
        notes: "قديم",
      },
    ]);

    today = ledger.readToday();
    expect(today.day?.closingBalance).toBe(700.25);
    expect(today.day?.totalPurchases).toBe(500);
    expect(today.day?.purchasesCount).toBe(1);

    expect(() =>
      ledger.recordGoldTransactions([
        {
          requestId: "req-buy-too-much",
          type: "purchase",
          product: "لن يمر",
          weight: 1,
          karat: 21,
          amount: 5000,
          goldPrice: 5600,
          notes: null,
        },
      ]),
    ).toThrow("رصيد الخزنة غير كافٍ");
  });

  it("rolls back a whole batch when one item overspends", () => {
    const before = ledger.readToday().day?.closingBalance;

    expect(() =>
      ledger.recordGoldTransactions([
        {
          requestId: "req-batch-sale",
          type: "sale",
          product: "طقم",
          weight: 5,
          karat: 18,
          amount: 100,
          goldPrice: 4800,
          notes: null,
        },
        {
          requestId: "req-batch-buy",
          type: "purchase",
          product: "شراء كبير",
          weight: 1,
          karat: 21,
          amount: 99999,
          goldPrice: 5600,
          notes: null,
        },
      ]),
    ).toThrow("رصيد الخزنة غير كافٍ");

    const after = ledger.readToday().day?.closingBalance;
    expect(after).toBe(before);
  });

  it("is idempotent per request id", () => {
    const item = {
      requestId: "req-sale-1",
      type: "sale" as const,
      product: "خاتم",
      weight: 4.25,
      karat: 21,
      amount: 200.25,
      goldPrice: 5600,
      notes: null,
    };
    const before = ledger.readToday().day?.closingBalance;
    ledger.recordGoldTransactions([item]);
    expect(ledger.readToday().day?.closingBalance).toBe(before);
  });

  it("records manual additions and deductions and builds history", () => {
    ledger.recordManualAdjustment("req-add-1", "addition", 50, "إيداع");
    expect(ledger.readToday().day?.closingBalance).toBe(750.25);

    expect(() => ledger.recordManualAdjustment("req-ded-big", "deduction", 10000, "كبير")).toThrow(
      "رصيد الخزنة غير كافٍ",
    );

    ledger.recordManualAdjustment("req-ded-1", "deduction", 20, "مصروف");
    const today = ledger.readToday();
    expect(today.day?.closingBalance).toBe(730.25);

    const day = today.day!;
    expect(day.closingBalance).toBe(
      day.openingBalance -
        day.totalPurchases +
        day.totalSales +
        day.totalAdditions -
        day.totalDeductions,
    );

    const days = ledger.listDays();
    expect(days[0]?.id).toBe(dayId);

    const byDate = ledger.readDay(day.businessDate);
    expect(byDate.day?.id).toBe(dayId);
    expect(byDate.transactions.length).toBeGreaterThan(0);
    expect(byDate.movements.length).toBeGreaterThan(0);
  });
});
