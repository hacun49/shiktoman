import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import Image from "next/image";
import RatesLive from "./rates-live";
export const dynamic = "force-dynamic";
export default async function Home() {
 const supabase = await createClient();
 const {data: rates} = await supabase.from("rates").select("*").eq("active",true).order("sort_order");
 return <>
  <header className="top"><div className="container nav">
   <Link className="brand" href="/"><Image src="/logo.webp" alt="SHIK TOMAN" width={48} height={48}/><span>SHIK TOMAN</span></Link>
   <nav className="links"><Link href="/">خانه</Link><Link href="/calculator">ماشین‌حساب</Link><Link href="/requests">ثبت درخواست</Link><Link href="/account">حساب من</Link><Link href="/admin">مدیریت</Link><Link href="/login" className="btn">ورود / ثبت‌نام</Link></nav>
  </div></header>
  <section className="hero"><div className="container"><span className="tag">نرخ‌های صرافی</span><h1>نرخ روز ارزها با شیک تومان</h1><p className="muted">قیمت‌های اصلی به تومان نمایش داده می‌شوند؛ مشاهده قیمت‌ها آزاد است.</p></div></section>
  <main className="container section"><h2>قیمت ارزها</h2><p className="muted">قیمت‌ها نمونه نیستند؛ فقط نرخ‌هایی که مدیر در پنل ثبت کند نمایش داده می‌شوند.</p>
   <RatesLive initialRates={rates ?? []} />
   <div className="grid"><div className="card"><h3>ماشین‌حساب چندارزی</h3><p className="muted">برای استفاده، ابتدا وارد حساب کاربری شوید.</p><Link className="btn" href="/calculator">ورود به ماشین‌حساب</Link></div><div className="card"><h3>درخواست خرید یا فروش</h3><p className="muted">ثبت درخواست و انتخاب ارتباط با واتساپ یا تماس پرسنل.</p><Link className="btn" href="/requests">ثبت درخواست</Link></div></div>
  </main><footer className="footer">SHIK TOMAN · نرخ‌ها به تومان</footer>
 </>;
}