import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import { getGoldRates, type GoldRatePayload } from "@/lib/gold-api";
import type { Karat } from "@/lib/shop";
import { STATIC_DEMO, STATIC_DEMO_RATES } from "@/lib/static-demo";

export type GoldRates = Record<Karat, number>;

type GoldRatesValue = {
  rates: GoldRates;
  buyRates: Partial<Record<Karat, number>>;
  available: boolean;
  live: boolean;
  updatedAt?: string | undefined;
  source?: string | undefined;
  isLoading: boolean;
  refetch: () => void;
};

const GoldRatesContext = createContext<GoldRatesValue | null>(null);

export function GoldRatesProvider({
  children,
  initialRates,
}: {
  children: ReactNode;
  initialRates?: GoldRatePayload;
}) {
  const query = useQuery({
    queryKey: ["gold-rates"],
    queryFn: () => (STATIC_DEMO ? Promise.resolve(STATIC_DEMO_RATES) : getGoldRates()),
    initialData: initialRates,
    staleTime: STATIC_DEMO ? Infinity : 60 * 1000,
    refetchInterval: STATIC_DEMO ? false : 60 * 1000,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  const value = useMemo<GoldRatesValue>(
    () => ({
      rates: query.data?.rates ?? ({} as GoldRates),
      buyRates: query.data?.buyRates ?? {},
      available: query.data?.available ?? false,
      live: query.data?.live ?? false,
      updatedAt: query.data?.updatedAt,
      source: query.data?.source,
      isLoading: query.isLoading,
      refetch: () => {
        void query.refetch();
      },
    }),
    [query.data, query.isLoading, query.refetch],
  );

  return <GoldRatesContext.Provider value={value}>{children}</GoldRatesContext.Provider>;
}

export function useGoldRates() {
  const ctx = useContext(GoldRatesContext);
  if (!ctx) throw new Error("useGoldRates must be used inside GoldRatesProvider");
  return ctx;
}
