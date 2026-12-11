import { createServerFn } from "@tanstack/react-start";

import { DALEELAK_FEED_URL, parseDaleelakRates } from "@/lib/daleelak";
import type { Karat } from "@/lib/shop";

export type GoldRatePayload = {
  /** What a buyer pays — Daleelak's licensed-seller price per gram. */
  rates: Record<Karat, number>;
  /** What a seller receives (Daleelak's buy side); display-only. */
  buyRates?: Partial<Record<Karat, number>>;
  /** False only when no Daleelak price has ever been fetched. */
  available: boolean;
  /** True when the payload came from a live Daleelak request, false when cached. */
  live: boolean;
  updatedAt: string;
  source: string;
  sellers?: Partial<Record<Karat, string>>;
};

// Daleelak refreshes at most about once an hour and asks clients to cache; five
// minutes keeps the shop fresh while staying well inside the free-tier limits.
const CACHE_MS = 5 * 60 * 1000;
const RETRY_DELAY_MS = 350;
const DALEELAK_CONTACT =
  process.env["DALEELAK_CONTACT"] ?? "https://github.com/elshawaf1/nile-gold-gallery";

let cache: { at: number; data: GoldRatePayload } | null = null;
let lastKnown: { etag: string; data: GoldRatePayload } | null = null;
let hydration: Promise<void> | null = null;
let retryAfter = 0;

/**
 * Load the persisted Daleelak snapshot once per process. It is used for
 * conditional requests and as the last-known-good fallback, so the storefront
 * keeps showing Daleelak prices across restarts and transient outages.
 */
function hydrate() {
  if (!hydration) {
    hydration = (async () => {
      try {
        const { readGoldCache } = await import("@/server/gold-cache.server");
        const stored = readGoldCache();
        if (!stored) return;
        lastKnown = {
          etag: stored.etag ?? "",
          data: { ...stored.data, available: true, live: false },
        };
      } catch (error) {
        console.error("[gold-rates] Could not read the persisted snapshot:", error);
      }
    })();
  }
  return hydration;
}

async function requestDaleelak(): Promise<GoldRatePayload> {
  const headers: Record<string, string> = {
    accept: "application/json",
    "user-agent": "AlSafaAlMarwa/1.0 (+https://github.com/elshawaf1/nile-gold-gallery)",
    "x-contact": DALEELAK_CONTACT,
  };
  if (lastKnown?.etag) headers["if-none-match"] = lastKnown.etag;

  const response = await fetch(DALEELAK_FEED_URL, {
    headers,
    signal: AbortSignal.timeout(9000),
  });

  if (response.status === 304 && lastKnown) {
    const data: GoldRatePayload = { ...lastKnown.data, available: true, live: true };
    lastKnown = { etag: lastKnown.etag, data };
    return data;
  }
  if (!response.ok) throw new Error(`Daleelak responded ${response.status}`);

  const parsed = parseDaleelakRates(await response.json());
  if (!parsed) throw new Error("Daleelak feed missing gold assets");

  const etag = response.headers.get("etag") ?? "";
  const data: GoldRatePayload = {
    rates: parsed.rates,
    buyRates: parsed.buyRates,
    available: true,
    live: true,
    updatedAt: parsed.updatedAt,
    source: "daleelak.com",
    sellers: parsed.sellers,
  };
  lastKnown = { etag, data };
  return data;
}

async function fetchDaleelak(): Promise<GoldRatePayload> {
  try {
    return await requestDaleelak();
  } catch (first) {
    console.error("[gold-rates] Daleelak attempt failed, retrying once:", first);
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return requestDaleelak();
  }
}

/**
 * Gold price per gram in EGP for 18K/21K/24K.
 *
 * Priority: admin manual override → Daleelak. There is deliberately no
 * automatic fallback to another provider. If Daleelak cannot be reached, the
 * last successful Daleelak payload is served (`live: false`) so prices stay
 * available 24/7; only a first-ever failure reports `available: false`, which
 * makes the storefront hide prices.
 */
export const getGoldRates = createServerFn({ method: "GET" }).handler(
  async (): Promise<GoldRatePayload> => {
    try {
      const { readRateOverride } = await import("@/server/catalog.server");
      const override = readRateOverride();
      if (override.enabled) {
        return {
          rates: override.rates,
          available: true,
          live: false,
          updatedAt: new Date().toISOString(),
          source: "manual",
        };
      }
    } catch {
      /* fall through to Daleelak */
    }

    if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;

    await hydrate();

    if (retryAfter > Date.now() && lastKnown) {
      return { ...lastKnown.data, available: true, live: false };
    }

    try {
      const data = await fetchDaleelak();
      cache = { at: Date.now(), data };
      retryAfter = 0;
      try {
        const { writeGoldCache } = await import("@/server/gold-cache.server");
        writeGoldCache(lastKnown?.etag || null, data);
      } catch (error) {
        console.error("[gold-rates] Could not persist the Daleelak snapshot:", error);
      }
      return data;
    } catch (error) {
      console.error("[gold-rates] Daleelak unavailable:", error);
    }

    if (lastKnown) {
      retryAfter = Date.now() + 30_000;
      return { ...lastKnown.data, available: true, live: false };
    }

    return {
      rates: {} as Record<Karat, number>,
      available: false,
      live: false,
      updatedAt: new Date().toISOString(),
      source: "unavailable",
    };
  },
);
