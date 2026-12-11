import { readFile, writeFile } from "node:fs/promises";

const FEED_URL = "https://getdaleelak.com/api/v1/feed.json?category=metals";
const OUTPUT = new URL("../src/lib/static-demo-rates.json", import.meta.url);
const ASSETS = {
  "24K": "GOLD24K-EGP",
  "21K": "GOLD21K-EGP",
  "18K": "GOLD18K-EGP",
};

const contact = process.env.DALEELAK_CONTACT ?? "https://github.com/elshawaf1/nile-gold-gallery";

try {
  const response = await fetch(FEED_URL, {
    headers: {
      accept: "application/json",
      "user-agent": "AlSafaAlMarwa/1.0 (+https://github.com/elshawaf1/nile-gold-gallery)",
      "x-contact": contact,
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Daleelak responded ${response.status}`);
  }

  const feed = await response.json();
  const assets = Array.isArray(feed?.assets) ? feed.assets : [];
  const rates = {};
  const buyRates = {};

  function positive(value) {
    const parsed = typeof value === "string" ? Number(value.replace(/[,\s]/g, "")) : value;
    return typeof parsed === "number" && Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  for (const [karat, id] of Object.entries(ASSETS)) {
    const asset = assets.find((candidate) => String(candidate?.id ?? "").toUpperCase() === id);
    const rate =
      positive(asset?.directions?.sell?.best?.value) ??
      positive(asset?.global?.value) ??
      positive(asset?.benchmark?.sell);
    const buyRate =
      positive(asset?.directions?.buy?.best?.value) ?? positive(asset?.benchmark?.buy);

    if (rate === null) {
      throw new Error(`Daleelak feed did not contain a valid ${karat} gold price`);
    }
    rates[karat] = rate;
    if (buyRate !== null) buyRates[karat] = buyRate;
  }

  await writeFile(
    OUTPUT,
    `${JSON.stringify({ updatedAt: feed.generatedAt ?? new Date().toISOString(), rates, buyRates }, null, 2)}\n`,
  );

  console.log("Fetched Daleelak static demo rates:", rates, "buy:", buyRates);
} catch (error) {
  await readFile(OUTPUT, "utf8");
  console.warn(
    `Could not refresh Daleelak static rates (${error?.message ?? error}); keeping the last committed snapshot.`,
  );
}
