import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";

import { Hero } from "@/components/store/Hero";
import { ProductCard } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";
import { featuredProducts } from "@/lib/featured-products";
import { useGoldRates } from "@/lib/gold-rates";
import { useI18n, type MsgKey } from "@/lib/i18n";
import { KARATS, goldPriceOf } from "@/lib/products";
import { labelForCategory, labelForRange, useCatalog } from "@/lib/catalog";
import { searchProducts } from "@/lib/search";
import { formatEGP, karatLabel, type Karat } from "@/lib/shop";
import { cn } from "@/lib/utils";

const SORTS: Record<string, MsgKey> = {
  featured: "sort.featured",
  "price-asc": "sort.priceAsc",
  "price-desc": "sort.priceDesc",
  rating: "sort.rating",
};
type SortKey = keyof typeof SORTS;

type StoreSearch = {
  q?: string | undefined;
  category?: string | undefined;
  karat?: Karat | undefined;
  sort?: SortKey | undefined;
  price?: string | undefined;
};

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): StoreSearch => {
    const q = s["q"];
    const category = s["category"];
    const karat = s["karat"];
    const sort = s["sort"];
    const price = s["price"];
    return {
      price: typeof price === "string" && price ? price : undefined,
      q: typeof q === "string" && q ? q : undefined,
      category: typeof category === "string" && category ? category : undefined,
      karat:
        typeof karat === "string" && (KARATS as string[]).includes(karat)
          ? (karat as Karat)
          : undefined,
      sort: typeof sort === "string" && sort in SORTS ? (sort as SortKey) : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "الصفا المروة — ذهب عيار ١٨ و٢١ و٢٤ في دكرنس، الدقهلية" },
      {
        name: "description",
        content: "تسوق عقود وخواتم وغوايش وجنيهات وسبائك الذهب بسعر اليوم. تواصل معنا على واتساب.",
      },
      { property: "og:title", content: "الصفا المروة — Al-Safa Al-Marwa" },
      {
        property: "og:description",
        content: "Gold necklaces, rings, bangles, coins and bars in Dekernes, Dakahlia, Egypt.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Store,
});

function Store() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const { rates, available } = useGoldRates();
  const { lang, t } = useI18n();
  const { products, categories, priceRanges } = useCatalog();
  const [featuredSeed, setFeaturedSeed] = useState(0);
  const { q, category, karat, price, sort = "featured" } = search;

  useEffect(() => {
    setFeaturedSeed(Math.floor(Math.random() * 2 ** 32));
  }, []);

  const bannerSlides = useMemo(() => products.slice(0, 4), [products]);

  const results = useMemo(() => {
    const range = price ? priceRanges.find((item) => item.key === price) : undefined;
    let list = searchProducts(products, q ?? "").filter((p) => {
      const pp = goldPriceOf(p, rates);
      return (
        (!category || p.category === category) &&
        (!karat || p.karat === karat) &&
        (!range || !available || (pp >= range.min && pp < range.max))
      );
    });
    if (available && sort === "price-asc")
      list = [...list].sort((a, b) => goldPriceOf(a, rates) - goldPriceOf(b, rates));
    if (available && sort === "price-desc")
      list = [...list].sort((a, b) => goldPriceOf(b, rates) - goldPriceOf(a, rates));
    if (sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    if (sort === "featured" && !q && !category && !karat && !price) {
      list = featuredProducts(list, featuredSeed);
    }
    return list;
  }, [q, category, karat, price, sort, rates, available, products, priceRanges, featuredSeed]);

  const setKarat = (k?: Karat) => navigate({ search: (prev) => ({ ...prev, karat: k }) });
  const setPrice = (r?: string) => navigate({ search: (prev) => ({ ...prev, price: r }) });

  const heading = q
    ? t("results.for", { q })
    : category
      ? labelForCategory(categories, category, lang)
      : t("results.all");

  const showHero = !q && !category && !karat && !price;
  const hasFilters = Boolean(q || category || karat || price);

  return (
    <div>
      {showHero && <Hero slides={bannerSlides} rates={rates} available={available} />}

      <div id="collection" className="container-page scroll-mt-36 pb-20 pt-10 lg:pt-16">
        <div className="flex flex-col gap-6 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">{t("section.collection")}</p>
            <h2 className="mt-2 truncate text-3xl font-semibold tracking-tight sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {t("results.items", { n: results.length })}
              <span className="mx-2 text-border">·</span>
              {t("section.collectionHint")}
            </p>
          </div>
          <label className="flex shrink-0 items-center gap-2 text-sm">
            <span className="text-muted-foreground">{t("sort.label")}</span>
            <select
              value={sort}
              onChange={(e) =>
                navigate({
                  search: (prev) => ({
                    ...prev,
                    sort: e.target.value === "featured" ? undefined : (e.target.value as SortKey),
                  }),
                })
              }
              className="h-10 rounded-full border border-border bg-transparent px-4 text-sm transition-colors hover:border-gold/50 focus-visible:border-gold focus-visible:outline-none"
            >
              {Object.entries(SORTS).map(([k, labelKey]) => {
                if (!available && (k === "price-asc" || k === "price-desc")) return null;
                return (
                  <option key={k} value={k}>
                    {t(labelKey)}
                  </option>
                );
              })}
            </select>
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <FacetGroup label={t("filter.karat")}>
            <Facet active={!karat} onClick={() => setKarat(undefined)}>
              {t("filter.anyKarat")}
            </Facet>
            {KARATS.map((k) => (
              <Facet key={k} active={karat === k} onClick={() => setKarat(k)}>
                {karatLabel(k, lang)}
                {available && (
                  <span className="ms-1.5 text-[11px] text-muted-foreground">
                    {formatEGP(rates[k], lang)}
                  </span>
                )}
              </Facet>
            ))}
          </FacetGroup>
          {available && (
            <FacetGroup label={t("filter.price")}>
              <Facet active={!price} onClick={() => setPrice(undefined)}>
                {t("filter.anyPrice")}
              </Facet>
              {priceRanges.map((range) => (
                <Facet
                  key={range.key}
                  active={price === range.key}
                  onClick={() => setPrice(range.key)}
                >
                  {labelForRange(range, lang)}
                </Facet>
              ))}
            </FacetGroup>
          )}
        </div>

        {hasFilters && (
          <div className="mt-4 flex flex-wrap gap-2">
            {q && (
              <Chip
                label={`«${q}»`}
                onClear={() => navigate({ search: (p) => ({ ...p, q: undefined }) })}
              />
            )}
            {category && (
              <Chip
                label={labelForCategory(categories, category, lang)}
                onClear={() => navigate({ search: (p) => ({ ...p, category: undefined }) })}
              />
            )}
            {karat && <Chip label={karatLabel(karat, lang)} onClear={() => setKarat(undefined)} />}
            {price && priceRanges.some((r) => r.key === price) && (
              <Chip
                label={labelForRange(
                  priceRanges.find((r) => r.key === price)!,
                  lang,
                )}
                onClear={() => setPrice(undefined)}
              />
            )}
          </div>
        )}

        {available ? (
          <p className="mt-4 max-w-2xl text-xs leading-relaxed text-muted-foreground/80">
            <span className="font-medium text-muted-foreground">{t("pricing.title")}</span>{" "}
            {t("pricing.desc")}
          </p>
        ) : (
          <p className="mt-4 text-xs text-muted-foreground">{t("gold.unavailable")}</p>
        )}

        {results.length === 0 ? (
          <div className="py-24 text-center">
            {hasFilters ? (
              <>
                <p className="text-lg font-medium">{t("results.none")}</p>
                <Link to="/" className="mt-3 inline-block text-sm text-gold-strong underline">
                  {t("results.seeAll")}
                </Link>
              </>
            ) : (
              <>
                <p className="text-lg font-medium">{t("results.emptyTitle")}</p>
                <p className="mt-1.5 text-sm text-muted-foreground">{t("results.emptyHint")}</p>
              </>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
            {results.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 60} className="h-full">
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FacetGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="eyebrow me-1 shrink-0">{label}</span>
      {children}
    </div>
  );
}

function Facet({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs transition-colors",
        active
          ? "border-gold/50 bg-gold-soft text-gold-strong"
          : "border-border text-muted-foreground hover:border-gold/40 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Chip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button
      onClick={onClear}
      className="flex items-center gap-1.5 rounded-full border border-border bg-transparent px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-gold/50 hover:text-foreground"
    >
      {label} <X className="size-3" />
    </button>
  );
}
