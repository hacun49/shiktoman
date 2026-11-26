"use client";

import { useEffect, useState } from "react";

type Rate = {
  code: string;
  name_fa: string;
  name_en?: string | null;
  buy_toman: number;
  sell_toman: number;
  updated_at: string;
};

const REFRESH_MS = 60_000;
const number = (value: number) => Number(value).toLocaleString("fa-IR", { maximumFractionDigits: 2 });
const date = (value: string) => new Date(value).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" });

export default function RatesLive({ initialRates }: { initialRates: Rate[] }) {
  const [rates, setRates] = useState(initialRates);
  const [lastChecked, setLastChecked] = useState(new Date().toISOString());
  const [connection, setConnection] = useState<"online" | "error">("online");

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const response = await fetch(`/api/rates?t=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Rates request failed");
        const payload = await response.json();
        if (!payload.ok || !Array.isArray(payload.rates)) throw new Error("Invalid rates payload");
        if (alive) {
          setRates(payload.rates);
          setLastChecked(new Date().toISOString());
          setConnection("online");
        }
      } catch {
        if (alive) setConnection("error");
      }
    };
    const timer = window.setInterval(refresh, REFRESH_MS);
    refresh();
    return () => { alive = false; window.clearInterval(timer); };
  }, []);

  return <>
    <div className="rates-status" aria-live="polite">
      <span className={`status-dot ${connection === "online" ? "is-online" : "is-error"}`} />
      {connection === "online" ? "اتصال آنلاین · بررسی نرخ‌ها هر ۶۰ ثانیه" : "ارتباط موقتاً برقرار نیست؛ آخرین نرخ‌های دریافت‌شده نمایش داده می‌شوند."}
      <span className="muted"> · آخرین بررسی: {date(lastChecked)}</span>
    </div>
    <div className="grid">
      {rates.map((r) => <article className="card" key={r.code}>
        <span className="tag">{r.code}</span><h3>{r.name_fa}</h3>
        <div className="muted">خرید</div><div className="price">{number(r.buy_toman)} تومان</div>
        <div className="muted">فروش</div><div className="price">{number(r.sell_toman)} تومان</div>
        <small className="muted">آخرین بروزرسانی نرخ: {date(r.updated_at)}</small>
      </article>)}
      {!rates.length && <div className="card">هنوز نرخ معتبر و فعالی ثبت نشده است.</div>}
    </div>
  </>;
}
