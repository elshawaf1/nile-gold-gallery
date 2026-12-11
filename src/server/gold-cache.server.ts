import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { GoldRatePayload } from "@/lib/gold-api";

const DATA_DIR = process.env["DATA_DIR"] ?? join(process.cwd(), "data");
const CACHE_FILE = join(DATA_DIR, "gold-rates-cache.json");

export type StoredGoldCache = {
  etag?: string;
  savedAt: number;
  data: GoldRatePayload;
};

/** Last successful Daleelak payload, persisted so a restart or outage still has prices. */
export function readGoldCache(): StoredGoldCache | null {
  try {
    const parsed = JSON.parse(readFileSync(CACHE_FILE, "utf8")) as StoredGoldCache;
    if (!parsed?.data?.rates || typeof parsed.savedAt !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeGoldCache(etag: string | null, data: GoldRatePayload) {
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    const stored: StoredGoldCache = {
      ...(etag ? { etag } : {}),
      savedAt: Date.now(),
      data,
    };
    const temporary = `${CACHE_FILE}.tmp`;
    writeFileSync(temporary, JSON.stringify(stored), "utf8");
    renameSync(temporary, CACHE_FILE);
  } catch (error) {
    console.error("[gold-rates] Could not persist the last Daleelak snapshot:", error);
  }
}
