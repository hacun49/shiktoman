# SHIK TOMAN — expanded starter

## وضعیت واقعی پروژه
این مخزن یک پروژه آماده پیکربندی و انتشار است، نه یک وب‌سایت آنلاین فعال. تا زمانی که سرویس‌ها و اطلاعات محیطی واقعی تنظیم نشوند، ورود پیامکی/گوگل، نرخ زنده و درخواست‌های عملیاتی فعال نخواهند شد.

## Implemented in this package
- Responsive Persian-first exchange-rate website with supplied logo and teal/silver/white theme.
- Public rates in toman; visitors can view prices without signing in.
- Supabase authentication: Google OAuth and phone OTP.
- Calculator and request submission are protected by authentication middleware.
- Multi-currency calculator using each currency's toman buy/sell rate.
- Customer request workflow: WhatsApp handoff or staff callback request.
- Customer account page with request history and sign-out.
- Admin dashboard: create/update/activate/deactivate/delete currencies and update request statuses.
- Supabase Row Level Security policies and profile roles.
- Persian, Arabic and English language selector with translated interface labels and automatic RTL/LTR direction.
- Docker production image configuration for self-hosted deployment.

## Required setup
1. Install Node.js 20+.
2. Create a Supabase project and copy `.env.example` to `.env.local`.
3. Run `supabase/schema.sql` in Supabase SQL Editor.
4. Enable Google and Phone providers under Supabase Authentication. Configure Google OAuth credentials, SMS provider, and allowed redirect URLs (`https://YOUR_DOMAIN/auth/callback`).
5. Add your own auth user to `public.profiles` with `role='admin'` after signup:
   `update public.profiles set role='admin' where id=(select id from auth.users where email='YOUR_EMAIL');`
6. Put the supplied logo at `public/logo.webp` (already included in this archive).
7. Add `NEXT_PUBLIC_WHATSAPP_NUMBER=98912XXXXXXX` to `.env.local` (international digits only).
8. Run `npm install` then `npm run dev`.

## اصلاح ایمنی مهم
- ارزهای نمونه در SQL اکنون غیرفعال هستند و با قیمت صفر در سایت عمومی نمایش داده نمی‌شوند.
- فعال‌کردن هر ارز بدون قیمت خرید و فروش مثبت در دیتابیس و پنل مدیریت رد می‌شود.
- هدرهای پایه امنیتی به پاسخ‌های سایت اضافه شده‌اند.

## Still needs real service credentials / decisions
- Iranian free-market rate sync is implemented in `src/app/api/rates/sync/route.ts` using the public Iran Market Data JSON feed. It still requires Supabase server credentials and a sync secret, and must be tested from the deployed server.
- Google OAuth and SMS OTP will not work until providers are configured in Supabase.
- Arabic/English translations are implemented for the main interface labels and forms. Review the whole site with native speakers before launch; newly added admin messages or database-provided currency names may still need translation. The current language layer translates rendered Persian text in the browser rather than using locale-prefixed URLs.
- Production deployment and cross-border access tests still require your domain, server/hosting account, Supabase credentials and DNS access. No live deployment or real Iran-vs-abroad network test has been performed from this source archive. Access cannot be guaranteed by code alone.

## Production deployment (Docker)
1. Set `output: "standalone"` (already configured) and create a production `.env` file with real Supabase URL/key, WhatsApp number and site URL. Never commit secrets.
2. Build and run: `docker build -t shik-toman .` then `docker run --env-file .env -p 3000:3000 --restart unless-stopped shik-toman`.
3. Put a reverse proxy (Caddy or Nginx) in front of port 3000, enable HTTPS, point your domain DNS to the server, and set the Supabase Auth redirect URL to `https://YOUR_DOMAIN/auth/callback`.
4. For Iran and international reach, choose a host/network route that your intended users can reach, and test the final domain independently using mobile data and fixed broadband inside Iran and from at least one overseas network. A CDN/proxy may improve reach but can also be blocked or degraded; keep a tested alternate route and monitor uptime.
5. Run `npm run build` before deployment and verify `/`, `/login`, `/calculator`, `/requests`, `/account`, `/admin` in all three languages. Calculator/request routes require a configured Supabase session.
- Review local financial, privacy and consumer rules before operating. This app records requests; it does not execute or settle currency trades.
- Add monitoring, backups, rate-change audit trail, anti-abuse limits and production security review before launch.

## Run
`npm install`
`npm run dev`


## اتصال API نرخ ارز بازار ایران

مسیر امن سمت سرور `POST /api/rates/sync` (یا GET) به فید عمومی Iran Market Data متصل است:

`https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/latest-toman.json`

این منبع داده‌های تجمیع‌شده بازار آزاد ایران را به تومان منتشر می‌کند و طبق مستنداتش تقریباً هر ۳۰ دقیقه به‌روزرسانی می‌شود. برای این فید کلید API لازم نیست. این داده tick-by-tick نیست و SLA تجاری ندارد؛ برای نرخ‌های حساس و سفارش واقعی باید با منبع و قیمت صرافی خودتان تطبیق داده شود.

تنظیمات لازم در `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`: آدرس پروژه Supabase
- `SUPABASE_SERVICE_ROLE_KEY`: کلید محرمانه سمت سرور؛ هرگز با پیشوند NEXT_PUBLIC منتشر نشود.
- `RATES_SYNC_SECRET`: رمز تصادفی طولانی برای محافظت از endpoint
- `BUY_MARGIN_PERCENT` و `SELL_MARGIN_PERCENT`: حاشیه محاسبه قیمت خرید و فروش

دیگر نیازی به `CURRENCY_API_KEY` یا `USD_TOMAN` نیست؛ قیمت هر ارز مستقیماً از فید بازار ایران و به تومان خوانده می‌شود. endpoint فقط ارزهایی را به‌روزرسانی می‌کند که تطبیق و قیمت معتبر و غیرکهنه برایشان پیدا کند. اگر ارز در فید نباشد، قیمت قبلی دست‌نخورده می‌ماند و در `skipped` گزارش می‌شود؛ هیچ نرخ ساختگی یا صفر تولید نمی‌شود.

اجرای دستی پس از تنظیم متغیرها:

```bash
curl -X POST 'https://YOUR_DOMAIN/api/rates/sync' \
  -H 'Authorization: Bearer YOUR_RATES_SYNC_SECRET'
```

برای به‌روزرسانی خودکار، همین endpoint را با Cron Job سرور در فاصله‌ای متناسب با تازگی منبع (مثلاً هر ۳۰ دقیقه) فراخوانی کنید. پیش از فعال‌کردن نرخ‌ها برای مشتری، خروجی `updated` و `skipped` و منبع هر قیمت را بررسی کنید.

مستندات منبع: https://iran-market.github.io/ . داده‌ها عمومی‌اند، اما صحت، تازگی یا دسترس‌پذیری دائمی تضمین نشده و مجوز منابع اولیه باید جداگانه بررسی شود.


## بروزرسانی آنلاین نرخ‌ها

- صفحه اصلی نرخ‌ها را بدون بارگذاری مجدد صفحه، هر ۶۰ ثانیه از مسیر عمومی `GET /api/rates` دوباره می‌خواند. این کار فقط داده‌های ذخیره‌شده در Supabase را تازه می‌کند.
- در استقرار روی Vercel، فایل `vercel.json` مسیر `GET /api/rates/sync` را هر ۳۰ دقیقه اجرا می‌کند. برای فعال شدن Cron، متغیرهای `RATES_SYNC_SECRET` و `CRON_SECRET` را در تنظیمات پروژه Vercel قرار دهید و مقدار هر دو را یکسان و طولانی انتخاب کنید.
- Cron باید روی پلنی اجرا شود که زمان‌بندی ۳۰ دقیقه‌ای را پشتیبانی کند؛ در هاست دیگر، Cron Job معادل را تنظیم کنید تا همین مسیر را با هدر `Authorization: Bearer <RATES_SYNC_SECRET>` فراخوانی کند.
- خود فید بازار ایران تقریباً هر ۳۰ دقیقه تازه می‌شود؛ بنابراین «آنلاین» به معنی نمایش خودکار آخرین داده ذخیره‌شده است، نه قیمت لحظه‌ای تیک‌به‌تیک. اگر منبع داده به‌روز نشود یا ارز را نداشته باشد، نرخ قبلی حفظ می‌شود و وضعیت/زمان آخرین بروزرسانی روی کارت‌ها قابل مشاهده است.
- قبل از استفاده تجاری، صحت نمادها، واحد تومان و مجوز استفاده از فید را بررسی کنید.
