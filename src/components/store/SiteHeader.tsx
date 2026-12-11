import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, Languages, MessageCircle } from "lucide-react";

import { SearchBox } from "@/components/store/SearchBox";
import { ThemeToggle } from "@/components/store/ThemeToggle";
import { useGoldRates } from "@/lib/gold-rates";
import { useI18n } from "@/lib/i18n";
import { useCatalog, labelForCategory } from "@/lib/catalog";
import { formatEGP, karatLabel, whatsappLink, type Karat } from "@/lib/shop";

const KARAT_ORDER: Karat[] = ["18K", "21K", "24K"];
import { cn } from "@/lib/utils";
import { useWishlist } from "@/lib/wishlist";

export function SiteHeader() {
  const { count: saved } = useWishlist();
  const { rates, buyRates, available, live, source } = useGoldRates();
  const { lang, t, toggle } = useI18n();
  const liveSourceLabel = source === "daleelak.com" ? t("gold.source.daleelak") : t("gold.live");
  const { categories, settings: shop } = useCatalog();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border/60 bg-background/85 text-foreground backdrop-blur-xl transition-shadow duration-300",
        scrolled && "shadow-[var(--shadow-card)]",
      )}
    >
      {/* Live gold price ticker */}
      <div className="border-b border-border/40 bg-surface/50">
        <div className="container-page flex items-center gap-3 py-2 text-[11px] sm:text-xs">
          <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-gold opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-gold" />
            </span>
            <span className="hidden font-medium tracking-wide sm:inline">{t("gold.today")}</span>
            <span
              className={cn(
                "text-[10px] uppercase tracking-[0.14em]",
                live ? "text-gold-strong" : "text-muted-foreground",
              )}
            >
              {source === "static-demo"
                ? t("gold.snapshot")
                : source === "manual"
                  ? t("gold.manual")
                  : !available
                    ? t("gold.unavailable")
                    : live
                      ? liveSourceLabel
                      : t("gold.offline")}
            </span>
          </span>
          <div
            dir="ltr"
            className={cn("relative min-w-0 flex-1", available && "ticker overflow-hidden")}
          >
            {available ? (
              <div className="ticker-track flex w-max items-center">
                {[0, 1, 2, 3, 4, 5].map((copy) => (
                  <div key={copy} className="flex items-center" aria-hidden={copy > 0}>
                    {KARAT_ORDER.map((k) => (
                      <span
                        key={k}
                        dir={lang === "ar" ? "rtl" : "ltr"}
                        className="mx-1 inline-flex items-center gap-3 rounded-full border border-border/60 bg-background/70 px-3 py-1.5"
                      >
                        <span className="font-display text-[12px] font-semibold tracking-wide text-gold-strong">
                          {karatLabel(k, lang)}
                        </span>
                        <span aria-hidden className="h-7 w-px bg-border/70" />
                        <span className="flex items-center gap-4">
                          <span className="flex flex-col items-center leading-none">
                            <span className="text-[9px] tracking-[0.08em] text-muted-foreground">
                              {t("gold.sell")}
                            </span>
                            <span className="mt-1 text-[12px] font-semibold tabular-nums text-foreground">
                              {formatEGP(rates[k], lang)}
                            </span>
                          </span>
                          <span className="flex flex-col items-center leading-none">
                            <span className="text-[9px] tracking-[0.08em] text-muted-foreground">
                              {t("gold.buy")}
                            </span>
                            <span className="mt-1 text-[12px] font-semibold tabular-nums text-gold-strong">
                              {formatEGP(buyRates[k] ?? rates[k], lang)}
                            </span>
                          </span>
                        </span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <p dir="auto" className="truncate px-3 text-muted-foreground">
                {t("gold.unavailable")}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="container-page flex flex-wrap items-center gap-x-5 gap-y-3 py-3.5">
        <Link to="/" className="group flex shrink-0 items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-full border border-gold/40 transition-colors group-hover:border-gold">
            <span className="size-2 rotate-45 bg-gold transition-transform duration-500 group-hover:rotate-[135deg]" />
          </span>
          <span className="leading-none">
            <span className="block font-display text-xl tracking-tight text-foreground">
              {shop.nameAr}
            </span>
            <span className="mt-1 block text-[9px] uppercase tracking-[0.26em] text-muted-foreground">
              {shop.name}
            </span>
          </span>
        </Link>

        <div className="order-last w-full basis-full md:order-none md:mx-auto md:w-auto md:max-w-md md:basis-auto md:flex-1">
          <SearchBox />
        </div>

        <div className="ms-auto flex items-center gap-0.5 md:ms-0">
          <ThemeToggle />
          <button
            type="button"
            onClick={toggle}
            aria-label={t("lang.aria")}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <Languages className="size-5" />
            <span className="hidden sm:inline">{t("lang.switch")}</span>
          </button>
          <a
            href={whatsappLink(t("whatsapp.greeting"), shop.whatsapp)}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-full px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground lg:inline-flex"
          >
            <MessageCircle className="size-5" />
            <span>{t("action.whatsapp")}</span>
          </a>
          <Link
            to="/wishlist"
            aria-label={t("wishlist.open", { n: saved })}
            className="relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground [&.active]:text-gold-strong"
          >
            <span className="relative">
              <Heart className="size-5" />
              {saved > 0 && (
                <span
                  key={saved}
                  className="animate-pop absolute -end-2 -top-2 grid min-w-[1.125rem] place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-gold-foreground"
                >
                  {saved}
                </span>
              )}
            </span>
            <span className="hidden sm:inline">{t("action.saved")}</span>
          </Link>
        </div>
      </div>

      <nav className="border-t border-border/40">
        <div className="container-page flex gap-6 overflow-x-auto text-sm">
          <Link
            to="/"
            activeOptions={{ exact: true, includeSearch: true }}
            className="shrink-0 border-b-2 border-transparent py-3 text-muted-foreground transition-colors hover:text-foreground [&.active]:border-gold [&.active]:text-foreground"
          >
            {t("nav.all")}
          </Link>
          {categories.map((c) => (
            <Link
              key={c.slug}
              to="/"
              search={{ category: c.slug }}
              activeOptions={{ includeSearch: true }}
              className="shrink-0 border-b-2 border-transparent py-3 text-muted-foreground transition-colors hover:text-foreground [&.active]:border-gold [&.active]:text-foreground"
            >
              {labelForCategory(categories, c.slug, lang)}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
