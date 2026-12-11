import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, MessageCircle, Pause, Play, Sparkles } from "lucide-react";

import { useShop } from "@/lib/catalog";
import type { GoldRates } from "@/lib/gold-rates";
import { useI18n } from "@/lib/i18n";
import { categoryLabel, goldPriceOf, type Product } from "@/lib/products";
import { formatEGP, karatLabel, whatsappLink } from "@/lib/shop";
import { cn } from "@/lib/utils";

const ROTATE_MS = 6000;

export function Hero({
  slides,
  rates,
  available,
}: {
  slides: Product[];
  rates: GoldRates;
  available: boolean;
}) {
  const { lang, dir, t } = useI18n();
  const shop = useShop();
  const [active, setActive] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(false);
  const pointerX = useRef<number | null>(null);
  const dragged = useRef(false);

  const count = slides.length;
  const safeActive = count ? ((active % count) + count) % count : 0;
  const slide = slides[safeActive];
  const playing = autoplay && !paused && !hidden && !reduced && count > 1;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % count);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [playing, count, active]);

  useEffect(() => {
    setActive((current) => (count ? current % count : 0));
  }, [count]);

  function goTo(index: number) {
    if (!count) return;
    setActive(((index % count) + count) % count);
  }

  function next() {
    goTo(safeActive + 1);
  }

  function previous() {
    goTo(safeActive - 1);
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    pointerX.current = event.clientX;
    dragged.current = false;
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (pointerX.current !== null && Math.abs(event.clientX - pointerX.current) > 12) {
      dragged.current = true;
    }
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (pointerX.current === null) return;
    const dx = event.clientX - pointerX.current;
    pointerX.current = null;
    if (Math.abs(dx) < 40) return;
    const forward = dir === "rtl" ? dx > 0 : dx < 0;
    if (forward) next();
    else previous();
  }

  const title = slide ? (lang === "ar" ? slide.titleAr : slide.title) : t("hero.title");
  const description = slide
    ? lang === "ar"
      ? slide.descriptionAr
      : slide.description
    : t("hero.subtitle");
  const price = slide && available ? goldPriceOf(slide, rates) : 0;

  return (
    <section
      aria-label={t("hero.eyebrow")}
      aria-roledescription="carousel"
      className="hero-surface relative isolate overflow-hidden border-b border-border/60"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-80" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 end-[-8%] -z-10 size-[34rem] rounded-full bg-gold/10 blur-3xl"
      />
      <HeroShapes />

      <div
        className={cn(
          "container-page relative grid items-center gap-12 py-12 lg:py-20",
          count > 0 ? "lg:grid-cols-[1.05fr_0.95fr] lg:gap-10" : "justify-items-center text-center",
        )}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div
          className={cn(
            "relative z-10 max-w-xl animate-fade-up",
            count === 0 && "flex flex-col items-center",
          )}
        >
          <p className="eyebrow inline-flex items-center gap-2 text-gold-strong">
            <Sparkles className="size-3.5" />
            {t("hero.eyebrow")}
          </p>

          <div
            key={slide?.id ?? "empty"}
            aria-live={playing ? "off" : "polite"}
            aria-atomic="true"
            className="min-h-[15rem] animate-fade-up sm:min-h-[16rem]"
          >
            {slide ? (
              <>
                <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-gold-strong">
                  {categoryLabel(slide.category, lang)}
                </p>
                <h1 className="mt-2 line-clamp-2 text-balance font-display text-4xl leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                  {title}
                </h1>
                <p className="mt-4 line-clamp-2 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {description}
                </p>

                {available && (
                  <div className="mt-5">
                    <span className="text-2xl font-semibold tabular-nums text-foreground sm:text-[1.75rem]">
                      {formatEGP(price, lang)}
                    </span>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {t("price.excludesMaking")}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    to="/product/$id"
                    params={{ id: slide.id }}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-gold-foreground transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                  >
                    {t("hero.viewPiece")}
                    <ArrowRight className="size-4 rtl:rotate-180" />
                  </Link>
                  <a
                    href={whatsappLink(t("whatsapp.greeting"), shop.whatsapp)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-background/60 px-6 py-2.5 text-sm font-medium text-foreground backdrop-blur transition hover:border-gold/60 hover:text-gold-strong"
                  >
                    <MessageCircle className="size-4" />
                    {t("hero.ctaWhatsapp")}
                  </a>
                </div>
              </>
            ) : (
              <>
                <h1 className="mt-2 text-balance font-display text-5xl leading-[1.05] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
                  {t("hero.title")}
                </h1>
                <p className="mt-5 max-w-md text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
                  {t("hero.subtitle")}
                </p>
                <a
                  href="#collection"
                  className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-gold-foreground transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  {t("hero.cta")}
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </a>
              </>
            )}
          </div>

          <ul
            className={cn(
              "mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground",
              count === 0 && "justify-center",
            )}
          >
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-gold" />
              {t("hero.trust.karats")}
            </li>
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-gold/60" />
              {t("hero.trust.rates")}
            </li>
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-gold/30" />
              {t("hero.trust.place")}
            </li>
          </ul>

          {count > 1 && (
            <div className="mt-7 flex items-center gap-2">
              <button
                type="button"
                onClick={previous}
                aria-label={t("hero.previous")}
                className="grid size-9 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-gold/60 hover:text-gold-strong"
              >
                <ArrowLeft className="size-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label={t("hero.next")}
                className="grid size-9 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-gold/60 hover:text-gold-strong"
              >
                <ArrowRight className="size-4 rtl:rotate-180" />
              </button>
              <div className="ms-2 flex items-center gap-1.5">
                {slides.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={t("hero.goTo", { n: index + 1 })}
                    aria-current={index === safeActive ? "true" : undefined}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      index === safeActive ? "w-6 bg-gold" : "w-1.5 bg-border hover:bg-gold/60",
                    )}
                  />
                ))}
              </div>
              <span className="ms-1 text-[11px] tabular-nums text-muted-foreground">
                {t("hero.slideOf", { n: safeActive + 1, total: count })}
              </span>
              {!reduced && (
                <button
                  type="button"
                  onClick={() => setAutoplay((value) => !value)}
                  aria-label={autoplay ? t("hero.pause") : t("hero.play")}
                  className="ms-auto grid size-9 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-gold/60 hover:text-gold-strong"
                >
                  {autoplay ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                </button>
              )}
            </div>
          )}
        </div>

        {count > 0 && (
          <div className="relative z-10 mx-auto w-full max-w-sm lg:max-w-md">
            <div className="relative animate-fade-up [animation-delay:120ms]">
              <div
                aria-hidden
                className="absolute -inset-3 rounded-t-[999px] rounded-b-3xl border border-gold/25"
              />
              <div
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                  pointerX.current = null;
                }}
                className="relative aspect-[3/4] touch-pan-y overflow-hidden rounded-t-[999px] rounded-b-2xl border border-gold/30 bg-image-surface shadow-[var(--shadow-hero)]"
              >
                {slides.map((item, index) => {
                  const itemTitle = lang === "ar" ? item.titleAr : item.title;
                  const isActive = index === safeActive;
                  return (
                    <Link
                      key={item.id}
                      to="/product/$id"
                      params={{ id: item.id }}
                      aria-label={`${t("hero.viewPiece")} ${itemTitle}`}
                      aria-hidden={!isActive}
                      tabIndex={isActive ? 0 : -1}
                      onClick={(event) => {
                        if (dragged.current) {
                          event.preventDefault();
                          event.stopPropagation();
                          dragged.current = false;
                        }
                      }}
                      className={cn(
                        "absolute inset-0 block transition-opacity duration-700 ease-out motion-reduce:transition-none",
                        isActive ? "opacity-100" : "pointer-events-none opacity-0",
                      )}
                    >
                      <img
                        src={item.image}
                        alt={itemTitle}
                        width={1024}
                        height={1024}
                        loading={index === 0 ? "eager" : "lazy"}
                        fetchPriority={index === 0 ? "high" : undefined}
                        className="size-full object-cover"
                      />
                    </Link>
                  );
                })}
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/60 via-ink/5 to-transparent" />
                {slide && (
                  <span className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-ink/45 px-4 py-3 text-ink-foreground backdrop-blur-md">
                    <span className="min-w-0">
                      <span className="block text-[10px] uppercase tracking-[0.22em] text-ink-foreground/60">
                        {t("hero.featured")}
                      </span>
                      <span className="mt-0.5 block truncate text-sm font-medium">{title}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-ink-foreground/70">
                      {karatLabel(slide.karat, lang)} · {slide.weight} {t("unit.g")}
                    </span>
                  </span>
                )}
              </div>

              {available && (
                <div className="animate-drift-x absolute -end-3 top-10 hidden rounded-full border border-border bg-card px-4 py-2 text-[11px] shadow-[var(--shadow-card)] sm:block">
                  <span className="text-muted-foreground">{t("hero.priceLabel")}</span>
                  <span className="ms-2 font-semibold tabular-nums text-gold-strong">
                    {formatEGP(rates["24K"], lang)}
                  </span>
                </div>
              )}

              <div
                aria-hidden
                className="animate-drift absolute -start-5 bottom-12 size-16 rounded-full border border-gold/30 bg-gold/10"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function HeroShapes() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <svg
        className="animate-spin-slow absolute -end-28 -top-32 size-[30rem] text-gold/20 sm:size-[36rem]"
        viewBox="0 0 200 200"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
      >
        <circle cx="100" cy="100" r="92" />
        <circle cx="100" cy="100" r="70" />
        <circle cx="100" cy="100" r="48" />
      </svg>
      <svg
        className="absolute -start-20 bottom-[-6rem] size-[22rem] text-gold/15"
        viewBox="0 0 200 200"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeDasharray="2 6"
      >
        <circle cx="100" cy="100" r="90" />
      </svg>
      <span className="absolute start-[46%] top-10 hidden size-2 rounded-full bg-gold/40 lg:block" />
      <span className="absolute end-[38%] bottom-16 hidden h-px w-16 bg-gold/30 lg:block" />
      <span className="absolute end-[8%] top-[42%] hidden text-gold/30 lg:block">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor">
          <path d="M9 0v18M0 9h18" strokeWidth="0.75" />
        </svg>
      </span>
    </div>
  );
}
