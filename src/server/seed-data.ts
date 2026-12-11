export type SeedCategory = { slug: string; labelEn: string; labelAr: string };

export const SEED_CATEGORIES: SeedCategory[] = [
  { slug: "Necklaces", labelEn: "Necklaces", labelAr: "عقود" },
  { slug: "Rings", labelEn: "Rings", labelAr: "خواتم" },
  { slug: "Bracelets", labelEn: "Bracelets", labelAr: "غوايش" },
  { slug: "Earrings", labelEn: "Earrings", labelAr: "حلق" },
  { slug: "Anklets", labelEn: "Anklets", labelAr: "خلاخيل" },
  { slug: "Bridal Sets", labelEn: "Bridal Sets", labelAr: "أطقم شبكة" },
  { slug: "Gold Coins", labelEn: "Gold Coins", labelAr: "جنيهات ذهب" },
  { slug: "Gold Bars", labelEn: "Gold Bars", labelAr: "سبائك" },
];

export const SEED_PRICE_RANGES = [
  {
    key: "under-25k",
    labelEn: "Under EGP 25,000",
    labelAr: "أقل من ٢٥٬٠٠٠ ج.م",
    min: 0,
    max: 25_000,
  },
  {
    key: "25k-75k",
    labelEn: "EGP 25,000 – 75,000",
    labelAr: "٢٥٬٠٠٠ – ٧٥٬٠٠٠ ج.م",
    min: 25_000,
    max: 75_000,
  },
  {
    key: "75k-150k",
    labelEn: "EGP 75,000 – 150,000",
    labelAr: "٧٥٬٠٠٠ – ١٥٠٬٠٠٠ ج.م",
    min: 75_000,
    max: 150_000,
  },
  {
    key: "over-150k",
    labelEn: "Over EGP 150,000",
    labelAr: "أكثر من ١٥٠٬٠٠٠ ج.م",
    min: 150_000,
    max: -1,
  },
];

export const DEFAULT_SETTINGS: Record<string, string> = {
  "shop.name": "Al-Safa Al-Marwa",
  "shop.nameAr": "الصفا المروة",
  "shop.tagline": "Fine gold jewelry in Dekernes, Dakahlia",
  "shop.taglineAr": "مجوهرات ذهب فاخرة في دكرنس، الدقهلية",
  "shop.phone": "+20 100 000 0000",
  "shop.whatsapp": "201000000000",
  "shop.address": "Dekernes, Dakahlia, Egypt",
  "shop.addressAr": "دكرنس، الدقهلية، مصر",
  "shop.hours": "Daily 11:00 – 22:00",
  "shop.hoursAr": "يوميًا ١١:٠٠ – ٢٢:٠٠",
  "rate.override": "0",
  "rate.24K": "6400",
  "rate.21K": "5600",
  "rate.18K": "4800",
};
