import { describe, expect, it } from "vitest";

import type { Product } from "@/lib/products";
import { matchingCategories, searchProducts } from "@/lib/search";

const FIXTURES: Product[] = [
  {
    id: "gold-pound",
    title: "Gold Pound — Geneh Dahab",
    titleAr: "جنيه ذهب",
    category: "Gold Coins",
    karat: "21K",
    weight: 8,
    making: 100,
    rating: 4.9,
    reviews: 10,
    description: "The classic Egyptian gold pound.",
    descriptionAr: "جنيه الذهب المصري الكلاسيكي.",
    image: "",
  },
  {
    id: "signet-ring",
    title: "Signet Ring",
    titleAr: "خاتم",
    category: "Rings",
    karat: "21K",
    weight: 5,
    making: 200,
    rating: 4.8,
    reviews: 10,
    description: "A hand-finished signet ring.",
    descriptionAr: "خاتم مصنوع يدويًا.",
    image: "",
  },
  {
    id: "fine-gold-bar-10g",
    title: "Fine Gold Bar 10g",
    titleAr: "سبيكة ١٠ جرام",
    category: "Gold Bars",
    karat: "24K",
    weight: 10,
    making: 60,
    rating: 5,
    reviews: 10,
    description: "999.9 fine gold bar.",
    descriptionAr: "سبيكة ذهب نقاء ٩٩٩.٩.",
    image: "",
  },
  {
    id: "lotus-necklace",
    title: "Lotus Necklace",
    titleAr: "عقد اللوتس",
    category: "Necklaces",
    karat: "18K",
    weight: 9,
    making: 250,
    rating: 4.7,
    reviews: 10,
    description: "An openwork 18K necklace.",
    descriptionAr: "عقد مخرم عيار ١٨.",
    image: "",
  },
];

const ids = (q: string) => searchProducts(FIXTURES, q).map((p) => p.id);

describe("search", () => {
  it("finds the gold pound by the English word 'pound'", () => {
    expect(ids("pound")).toContain("gold-pound");
  });

  it("finds rings when searching in Arabic (خاتم)", () => {
    const found = searchProducts(FIXTURES, "خاتم");
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((p) => p.category === "Rings")).toBe(true);
  });

  it("finds gold bars by the Arabic word سبيكة", () => {
    expect(ids("سبيكة")).toContain("fine-gold-bar-10g");
  });

  it("requires every word to match: '18 necklace' returns only 18K necklaces", () => {
    const found = searchProducts(FIXTURES, "18 necklace");
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((p) => p.karat === "18K" && p.category === "Necklaces")).toBe(true);
  });

  it("suggests the Bracelets category for 'bangle'", () => {
    expect(matchingCategories(["Rings", "Bracelets"], "bangle")).toEqual(["Bracelets"]);
  });
});
