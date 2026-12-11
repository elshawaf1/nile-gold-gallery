import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_PRICE_RANGES } from "./seed-data";

const DATA_DIR = process.env["DATA_DIR"] ?? join(process.cwd(), "data");
export const DB_PATH = process.env["DATABASE_PATH"] ?? join(DATA_DIR, "shop.db");
export const UPLOAD_DIR = process.env["UPLOAD_DIR"] ?? join(DATA_DIR, "uploads");

function ensureDirs() {
  mkdirSync(DATA_DIR, { recursive: true });
  mkdirSync(UPLOAD_DIR, { recursive: true });
}

function migrate(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_meta (
      version INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS categories (
      slug TEXT PRIMARY KEY,
      label_en TEXT NOT NULL,
      label_ar TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_ar TEXT NOT NULL,
      description_en TEXT NOT NULL DEFAULT '',
      description_ar TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      karat TEXT NOT NULL,
      weight REAL NOT NULL,
      making REAL NOT NULL,
      rating REAL NOT NULL DEFAULT 5,
      reviews INTEGER NOT NULL DEFAULT 0,
      image_url TEXT NOT NULL DEFAULT '',
      in_stock INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS price_ranges (
      key TEXT PRIMARY KEY,
      label_en TEXT NOT NULL,
      label_ar TEXT NOT NULL,
      min_value INTEGER NOT NULL,
      max_value INTEGER,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT,
      product_title TEXT NOT NULL,
      karat TEXT NOT NULL,
      weight REAL NOT NULL,
      price INTEGER NOT NULL,
      source TEXT NOT NULL,
      name TEXT,
      phone TEXT,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS business_days (
      id TEXT PRIMARY KEY,
      business_date TEXT NOT NULL UNIQUE,
      opening_cents INTEGER NOT NULL CHECK (opening_cents >= 0),
      total_sales_cents INTEGER NOT NULL DEFAULT 0,
      total_purchases_cents INTEGER NOT NULL DEFAULT 0,
      total_additions_cents INTEGER NOT NULL DEFAULT 0,
      total_deductions_cents INTEGER NOT NULL DEFAULT 0,
      closing_cents INTEGER NOT NULL,
      sales_count INTEGER NOT NULL DEFAULT 0,
      purchases_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      CHECK (
        closing_cents = opening_cents + total_sales_cents - total_purchases_cents
        + total_additions_cents - total_deductions_cents
      )
    );
    CREATE TABLE IF NOT EXISTS ledger_transactions (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL UNIQUE,
      business_day_id TEXT NOT NULL REFERENCES business_days(id),
      transaction_type TEXT NOT NULL CHECK (transaction_type IN ('sale', 'purchase')),
      product_name TEXT NOT NULL CHECK (length(trim(product_name)) BETWEEN 1 AND 200),
      weight_grams REAL NOT NULL CHECK (weight_grams > 0),
      karat INTEGER NOT NULL CHECK (karat BETWEEN 1 AND 24),
      amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
      gold_price REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_ledger_tx_day
      ON ledger_transactions (business_day_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS safe_transactions (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL UNIQUE,
      business_day_id TEXT NOT NULL REFERENCES business_days(id),
      movement_type TEXT NOT NULL CHECK (
        movement_type IN ('opening', 'sale', 'purchase', 'manual_addition', 'manual_deduction')
      ),
      amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
      balance_before_cents INTEGER NOT NULL,
      balance_after_cents INTEGER NOT NULL CHECK (balance_after_cents >= 0),
      related_transaction_id TEXT UNIQUE REFERENCES ledger_transactions(id),
      description TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_safe_tx_day
      ON safe_transactions (business_day_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries(created_at DESC);
  `);

  const updateDefault = db.prepare("UPDATE settings SET value = ? WHERE key = ? AND value = ?");
  updateDefault.run(
    "Fine gold jewelry in Dekernes, Dakahlia",
    "shop.tagline",
    "Fine gold jewelry in Cairo",
  );
  updateDefault.run(
    "مجوهرات ذهب فاخرة في دكرنس، الدقهلية",
    "shop.taglineAr",
    "مجوهرات ذهب فاخرة في القاهرة",
  );
  updateDefault.run(
    "Dekernes, Dakahlia, Egypt",
    "shop.address",
    "Khan el-Khalili, El-Gamaleya, Cairo",
  );
  updateDefault.run("دكرنس، الدقهلية، مصر", "shop.addressAr", "خان الخليلي، الجمالية، القاهرة");
}

function seedDefaults(db: DatabaseSync) {
  const insertCategory = db.prepare(
    "INSERT OR IGNORE INTO categories (slug, label_en, label_ar, sort_order, active) VALUES (?, ?, ?, ?, 1)",
  );
  SEED_CATEGORIES.forEach((category, index) => {
    insertCategory.run(category.slug, category.labelEn, category.labelAr, index);
  });

  const insertRange = db.prepare(
    "INSERT OR IGNORE INTO price_ranges (key, label_en, label_ar, min_value, max_value, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
  );
  SEED_PRICE_RANGES.forEach((range, index) => {
    insertRange.run(
      range.key,
      range.labelEn,
      range.labelAr,
      range.min,
      range.max >= 0 ? range.max : null,
      index,
    );
  });

  const insertSetting = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) insertSetting.run(key, value);
}

let instance: DatabaseSync | undefined;
const registry = globalThis as unknown as { __safaDb?: DatabaseSync };

export function getDb(): DatabaseSync {
  if (registry.__safaDb) return registry.__safaDb;
  if (instance) return instance;

  ensureDirs();
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  migrate(db);
  seedDefaults(db);
  registry.__safaDb = db;
  instance = db;
  return db;
}
