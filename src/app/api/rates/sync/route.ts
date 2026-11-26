import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Iranian free-market feed. The provider publishes prices in toman (IRT),
// refreshed roughly every 30 minutes. No API key is required.
const MARKET_FEED_URL =
  "https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/latest-toman.json";

const aliases: Record<string, string[]> = {
  USD: ["usd_irr_free", "دلار آمریکا", "us dollar", "دلار آزاد"],
  EUR: ["eur_irr_free", "یورو", "euro"],
  GBP: ["gbp_irr_free", "پوند انگلیس", "british pound", "pound sterling"],
  AED: ["aed_irr_free", "درهم امارات", "uae dirham", "emirati dirham"],
  IQD: ["iqd_irr_free", "دینار عراق", "iraqi dinar"],
  KWD: ["kwd_irr_free", "دینار کویت", "kuwaiti dinar"],
  OMR: ["omr_irr_free", "ریال عمان", "عمان rial", "omani rial"],
};

type MarketItem = {
  symbol?: string;
  name_fa?: string | null;
  name_en?: string | null;
  category?: string;
  currency?: string;
  price?: number | null;
  timestamp_tehran?: string;
  checked_at?: string;
  stale?: boolean;
  source?: string;
};

function findMarketItem(items: MarketItem[], code: string) {
  const keys = aliases[code] ?? [];
  return items.find((item) => {
    if (item.category && !/currency|ارز/i.test(item.category)) return false;
    const haystack = `${item.symbol ?? ""} ${item.name_fa ?? ""} ${item.name_en ?? ""}`.toLocaleLowerCase();
    return keys.some((key) => haystack.includes(key.toLocaleLowerCase()));
  });
}

export async function GET(request: NextRequest) {
  return syncRates(request);
}
export async function POST(request: NextRequest) {
  return syncRates(request);
}

async function syncRates(request: NextRequest) {
  const allowedSecrets = [process.env.RATES_SYNC_SECRET, process.env.CRON_SECRET].filter(Boolean);
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!supplied || !allowedSecrets.some((secret) => supplied === secret)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const buyMargin = Number(process.env.BUY_MARGIN_PERCENT ?? 1);
  const sellMargin = Number(process.env.SELL_MARGIN_PERCENT ?? 1);
  if (![buyMargin, sellMargin].every((n) => Number.isFinite(n) && n >= 0 && n < 50)) {
    return NextResponse.json({ ok: false, error: "Margins must be between 0 and 50 percent." }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ ok: false, error: "Supabase server credentials are missing." }, { status: 500 });
  }

  try {
    const response = await fetch(MARKET_FEED_URL, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`Iran Market API returned HTTP ${response.status}`);
    const payload = (await response.json()) as { meta?: { published_at?: string; source?: string }; data?: MarketItem[] };
    if (!Array.isArray(payload.data)) throw new Error("Iran Market API returned an unexpected JSON format.");

    const db = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: currencies, error: readError } = await db.from("rates").select("code, active");
    if (readError) throw readError;

    const updated: Array<{ code: string; priceToman: number; source: string | null; marketTime: string | null }> = [];
    const skipped: Array<{ code: string; reason: string }> = [];
    const syncedAt = new Date().toISOString();

    for (const currency of currencies ?? []) {
      const code = String(currency.code).toUpperCase();
      const item = findMarketItem(payload.data, code);
      if (!item) {
        skipped.push({ code, reason: "No exact matching Iran free-market quote was found; existing rate was left unchanged." });
        continue;
      }
      const price = Number(item.price);
      if (!Number.isFinite(price) || price <= 0 || item.stale === true) {
        skipped.push({ code, reason: item.stale ? "Provider marked this quote stale." : "Provider price is missing or invalid." });
        continue;
      }
      if (item.currency && !["IRT", "TOMAN"].includes(item.currency.toUpperCase())) {
        skipped.push({ code, reason: `Unexpected price unit: ${item.currency}` });
        continue;
      }

      const buyToman = Number((price * (1 - buyMargin / 100)).toFixed(4));
      const sellToman = Number((price * (1 + sellMargin / 100)).toFixed(4));
      const { error: updateError } = await db.from("rates").update({
        buy_toman: buyToman,
        sell_toman: sellToman,
        updated_at: syncedAt,
      }).eq("code", code);
      if (updateError) throw updateError;
      updated.push({ code, priceToman: price, source: item.source ?? null, marketTime: item.timestamp_tehran ?? item.checked_at ?? null });
    }

    return NextResponse.json({
      ok: true,
      provider: "Iran Market Data (aggregated Iranian free market)",
      providerPublishedAt: payload.meta?.published_at ?? null,
      syncedAt,
      refreshInterval: "approximately 30 minutes",
      margins: { buyPercent: buyMargin, sellPercent: sellMargin },
      updated,
      skipped,
      note: "Prices are in toman. The feed is a periodic snapshot, not tick-by-tick. Missing or stale currencies are not overwritten. Verify source licensing and quotes before using for live customer orders.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown sync error";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
