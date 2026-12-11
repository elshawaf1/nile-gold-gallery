import type { Karat } from "@/lib/shop";

export { goldPriceOf, priceBreakdown, priceOf } from "@/lib/pricing";
export type { PriceBreakdown, PricedProduct } from "@/lib/pricing";

export const CATEGORIES = [
  "Necklaces",
  "Rings",
  "Bracelets",
  "Earrings",
  "Anklets",
  "Bridal Sets",
  "Gold Coins",
  "Gold Bars",
] as const;
export type ProductCategory = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<string, { ar: string; en: string }> = {
  Necklaces: { ar: "عقود", en: "Necklaces" },
  Rings: { ar: "خواتم", en: "Rings" },
  Bracelets: { ar: "غوايش", en: "Bracelets" },
  Earrings: { ar: "حلق", en: "Earrings" },
  Anklets: { ar: "خلاخيل", en: "Anklets" },
  "Bridal Sets": { ar: "أطقم شبكة", en: "Bridal Sets" },
  "Gold Coins": { ar: "جنيهات ذهب", en: "Gold Coins" },
  "Gold Bars": { ar: "سبائك", en: "Gold Bars" },
};

export function categoryLabel(category: string, lang: "ar" | "en") {
  return CATEGORY_LABELS[category]?.[lang] ?? category;
}

export const KARATS: Karat[] = ["24K", "21K", "18K"];

export type Product = {
  id: string;
  title: string;
  titleAr: string;
  category: string;
  karat: Karat;
  /** Weight in grams */
  weight: number;
  /** Workmanship charge per gram in EGP */
  making: number;
  rating: number;
  reviews: number;
  description: string;
  descriptionAr: string;
  image: string;
};

export const PRODUCTS: Product[] = [];

/** Price = weight × (today's gram rate for the karat + workmanship per gram). */
export function getProduct(id: string) {
  return PRODUCTS.find((p) => p.id === id);
}
