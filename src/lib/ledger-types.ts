export type TransactionType = "sale" | "purchase";

export type MovementType = "opening" | "sale" | "purchase" | "manual_addition" | "manual_deduction";

export type BusinessDay = {
  id: string;
  businessDate: string;
  openingBalance: number;
  totalSales: number;
  totalPurchases: number;
  totalAdditions: number;
  totalDeductions: number;
  closingBalance: number;
  salesCount: number;
  purchasesCount: number;
  createdAt: string;
  updatedAt: string;
};

export type LedgerTransaction = {
  id: string;
  businessDayId: string;
  transactionType: TransactionType;
  productName: string;
  weightGrams: number;
  karat: number;
  amount: number;
  goldPrice: number;
  notes: string | null;
  createdAt: string;
};

export type SafeMovement = {
  id: string;
  businessDayId: string;
  movementType: MovementType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  relatedTransactionId: string | null;
  description: string | null;
  createdAt: string;
};

export type DayData = {
  day: BusinessDay | null;
  transactions: LedgerTransaction[];
  movements: SafeMovement[];
};

export type LedgerTransactionInput = {
  requestId: string;
  type: TransactionType;
  product: string;
  weight: number;
  karat: number;
  amount: number;
  goldPrice: number;
  notes: string | null;
};

export type WriteResult = { ok: true; id?: string } | { ok: false; error: string };
