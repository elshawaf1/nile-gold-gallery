import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Eye, MessageCircle } from "lucide-react";

import { QuickView } from "@/components/store/QuickView";
import { Stars } from "@/components/store/Stars";
import { WishlistButton } from "@/components/store/WishlistButton";
import { useShop } from "@/lib/catalog";
import { useGoldRates } from "@/lib/gold-rates";
import { useI18n } from "@/lib/i18n";
import { categoryLabel, goldPriceOf, type Product } from "@/lib/products";
import { formatEGP, karatLabel, whatsappLink } from "@/lib/shop";
import { trackEnquiry } from "@/server/enquiries";
import { STATIC_DEMO } from "@/lib/static-demo";

export function ProductCard({ product }: { product: Product }) {
  const { rates, available } = useGoldRates();
  const { lang, t } = useI18n();
  const shop = useShop();
  const [quickOpen, setQuickOpen] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const title = lang === "ar" ? product.titleAr : product.title;
  const price = available ? goldPriceOf(product, rates) : null;
  const orderText =
    lang === "ar"
      ? `مرحبًا، مهتم بـ ${product.titleAr} (${karatLabel(product.karat, lang)}، ${product.weight} جم). هل متوفر؟`
      : `Hello, I'm interested in ${product.title} (${karatLabel(product.karat, lang)}, ${product.weight}g). Is it available?`;

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative overflow-hidden rounded-xl bg-image-surface">
        <Link to="/product/$id" params={{ id: product.id }} className="block">
          <img
            ref={imgRef}
            src={product.image}
            alt={title}
            loading="lazy"
            width={1024}
            height={1024}
            className="aspect-square w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        </Link>
        <span className="pointer-events-none absolute start-2.5 top-2.5 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-medium tracking-[0.12em] text-gold-strong backdrop-blur">
          {karatLabel(product.karat, lang)}
        </span>
        <WishlistButton id={product.id} title={title} className="absolute end-2.5 top-2.5" />
        <button
          type="button"
          onClick={() => setQuickOpen(true)}
          aria-label={`${t("card.quickView")} ${title}`}
          className="absolute end-2.5 top-12 grid size-9 place-items-center rounded-full border border-border/50 bg-background/80 text-foreground shadow-sm backdrop-blur transition-all hover:border-gold hover:text-gold-strong lg:inset-x-2.5 lg:top-auto lg:bottom-2.5 lg:flex lg:size-auto lg:translate-y-2 lg:justify-center lg:gap-1.5 lg:rounded-full lg:border-transparent lg:bg-background/80 lg:py-2 lg:text-xs lg:font-medium lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
        >
          <Eye className="size-[18px] lg:size-3.5" />
          <span className="hidden lg:inline">{t("card.quickView")}</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1 pt-3">
        <Link
          to="/product/$id"
          params={{ id: product.id }}
          className="line-clamp-2 text-sm font-medium leading-snug transition-colors hover:text-gold-strong"
        >
          {title}
        </Link>
        <p className="text-[11px] text-muted-foreground">
          {product.weight} {t("unit.g")} · {categoryLabel(product.category, lang)}
        </p>
        <Stars rating={product.rating} reviews={product.reviews} className="mt-0.5" />
        {price !== null && (
          <>
            <p className="mt-auto pt-2 text-[15px] font-semibold tracking-tight text-foreground tabular-nums">
              {formatEGP(price, lang)}
            </p>
            <p className="text-[10px] leading-tight text-muted-foreground">
              {t("price.excludesMaking")}
            </p>
          </>
        )}
        <a
          href={whatsappLink(orderText, shop.whatsapp)}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            if (!STATIC_DEMO) {
              void trackEnquiry({
                data: {
                  productId: product.id,
                  productTitle: title,
                  karat: product.karat,
                  weight: product.weight,
                  price: price ?? 0,
                  source: "product_card",
                },
              });
            }
          }}
          className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-border text-xs font-medium text-foreground transition-colors hover:border-gold/60 hover:text-gold-strong"
        >
          <MessageCircle className="size-3.5" />
          {t("product.order")}
        </a>
      </div>
      <QuickView product={product} open={quickOpen} onOpenChange={setQuickOpen} />
    </article>
  );
}
