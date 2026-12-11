import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";

import { useCatalog } from "@/lib/catalog";
import { useI18n } from "@/lib/i18n";
import { whatsappLink } from "@/lib/shop";

export function SiteFooter() {
  const { lang, t } = useI18n();
  const { settings: shop } = useCatalog();
  const address = lang === "ar" ? shop.addressAr : shop.address;
  const hours = lang === "ar" ? shop.hoursAr : shop.hours;

  return (
    <footer className="mt-20 border-t border-border/60 bg-ink text-ink-foreground">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl tracking-tight">
            <span className="text-ink-foreground">{shop.nameAr}</span>
            <span className="mx-2 text-gold/60">·</span>
            <span className="text-lg text-ink-foreground/70">{shop.name}</span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-foreground/55">
            {lang === "ar" ? shop.taglineAr : shop.tagline}
          </p>
          <a
            href={whatsappLink(t("whatsapp.hello"), shop.whatsapp)}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-ink-foreground/15 px-4 py-2 text-xs font-medium text-ink-foreground/85 transition-colors hover:border-gold/60 hover:text-gold"
          >
            <MessageCircle className="size-4" />
            {t("footer.whatsapp")}
          </a>
        </div>

        <FooterItem icon={<MapPin />} label={t("footer.visit")} value={address} />
        <FooterItem icon={<Clock />} label={t("footer.hours")} value={hours} />
      </div>

      <div className="border-t border-ink-foreground/10">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-ink-foreground/45 sm:flex-row sm:items-center sm:justify-between">
          <p className="leading-relaxed">
            © {new Date().getFullYear()} {lang === "ar" ? shop.nameAr : shop.name}.{" "}
            {t("footer.rights")}
          </p>
          <a
            href={`tel:${shop.phone.replace(/\s/g, "")}`}
            className="inline-flex shrink-0 items-center gap-1.5 transition-colors hover:text-gold"
          >
            <Phone className="size-3.5" /> {shop.phone}
          </a>
        </div>
      </div>
    </footer>
  );
}

function FooterItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="text-sm">
      <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-ink-foreground/40">
        <span className="text-gold [&_svg]:size-3.5">{icon}</span>
        {label}
      </p>
      <p className="mt-2 leading-relaxed text-ink-foreground/85">{value}</p>
    </div>
  );
}
