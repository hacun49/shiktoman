import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Public read-only endpoint used by the live rates board.
export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rates")
    .select("code,name_fa,name_en,buy_toman,sell_toman,updated_at,active,sort_order")
    .eq("active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json({ ok: false, error: "Could not load rates." }, { status: 503 });
  }
  return NextResponse.json(
    { ok: true, rates: data ?? [], servedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } },
  );
}
